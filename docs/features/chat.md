# Chat

## Overview

Real-time messaging between **students and alumni**. Students initiate conversations; alumni respond. Both parties exchange text messages and file attachments.

The system has two layers:
- **REST API** — create/retrieve conversations and message history (persistent, works offline)
- **Socket.io `/chat` namespace** — real-time message delivery and typing indicators (live only)

One conversation per `(alumni_id, student_id)` pair — enforced by a unique index. Calling `POST /api/chat/conversations` twice with the same alumni returns the existing conversation (idempotent).

---

## End-to-End Flows

### Start a Conversation

```text
1. Student clicks "Start Chat" on an alumni profile page
   POST /api/chat/conversations  { alumniId }
2. Backend:
   - Checks alumniId is a valid user with is_alumni = true
   - If conversation exists → return 200 + existing conversation
   - Otherwise → INSERT conversations row → return 201
3. Frontend navigates to /chat/$conversationId
4. Client emits chat:join { conversationId } to Socket.io
```

### Send a Text Message

```text
1. Client emits chat:message { conversationId, content }
2. Server:
   a. Validates session (sender must be a party in this conversation)
   b. Inserts message row in DB
   c. Emits chat:message to all sockets in conversation room
```

### Send a File

```text
1. Client uploads file via REST:
   POST /api/chat/conversations/:id/files  (multipart/form-data)
2. Backend uploads to Cloudinary scholarship-hunt/chat/
   Returns { fileUrl, fileName, fileType }
3. Client emits chat:message { conversationId, fileUrl, fileName, fileType, content? }
4. Server inserts message row and broadcasts to the room
```

---

## API (Backend)

### Data Model

```text
conversations
  id, alumni_id, student_id, created_at, updated_at, deleted_at

messages
  id, conversation_id, sender_id, content (nullable), file_url (nullable),
  file_name (nullable), file_type (nullable), created_at, deleted_at
```

A message is text (`content` set, no file), a file (`file_url` set, `content` optional as caption), or both.

### `POST /api/chat/conversations`

Start or retrieve a conversation with an alumni.

**Auth:** `requireAuth` + `requireOnboarding`

**Request body:** `{ "alumniId": "clz..." }`

**Business rules:** `alumniId` must have `is_alumni = true` (`404` otherwise). Cannot start a conversation with yourself (`400`). Idempotent — returns `200` for existing, `201` for new.

**Response:**

```json
{
  "data": {
    "id": "clz...",
    "alumniId": "clz...",
    "studentId": "clz...",
    "alumni": { "id": "clz...", "name": "Jane Doe", "avatarUrl": "https://..." },
    "createdAt": "2025-06-01T10:00:00Z"
  },
  "message": "Conversation ready"
}
```

---

### `GET /api/chat/conversations`

List conversations for the current user (students and alumni both).

**Auth:** `requireAuth`

**Response `200`:** each item includes `otherParty: { id, name, avatarUrl, isOnline }` (isOnline from Redis) and `lastMessage: { content, createdAt, senderId }`.

---

### `GET /api/chat/conversations/:id/messages`

Fetch paginated message history. Cursor-based pagination — avoids duplicate messages when new messages arrive during scrollback.

**Auth:** `requireAuth`

**Query params:**

| Param    | Notes                                                            |
| -------- | ---------------------------------------------------------------- |
| `before` | ISO datetime cursor. Returns messages created before this time   |
| `limit`  | Default `30`, max `100`                                          |

**Business rules:** Current user must be `alumni_id` or `student_id` (`403` otherwise). Returns messages ordered by `created_at DESC`. Frontend reverses to display oldest-first. Soft-deleted messages excluded.

**Response `200`:** `{ data: Message[], meta: { hasMore: boolean, nextCursor: string | null } }`

`nextCursor` is the `createdAt` of the oldest message in this batch. Pass as `before` to fetch the next page.

---

### `POST /api/chat/conversations/:id/files`

Upload a file before sending a message via Socket.io.

**Auth:** `requireAuth`

**Content-Type:** `multipart/form-data`

**Request fields:** `file` (required) — uploaded to `scholarship-hunt/chat/` on Cloudinary.

**Business rules:** Current user must be a party in the conversation. File size and type limits enforced by Multer config.

**Response `201`:** `{ data: { fileUrl, fileName, fileType }, message: "File uploaded" }`

After this response, the client emits `chat:message` with the returned file fields.

**Errors:** `403` (not a party), `404` (conversation not found), `413` (file too large).

---

### Socket.io — `/chat` Namespace

#### Connection & Auth

```ts
chatNamespace.use(async (socket, next) => {
  const session = await auth.api.getSession({ headers: socket.request.headers })
  if (!session) return next(new Error('Unauthorized'))
  socket.data.user = session.user
  next()
})
```

#### Presence

```ts
socket.on('connect', async () => {
  await redis.set(`alumni:presence:${socket.data.user.id}`, '1')
})
socket.on('disconnect', async () => {
  await redis.del(`alumni:presence:${socket.data.user.id}`)
})
```

This is the same Redis key read by `GET /api/alumni` to populate `isOnline`. See [alumni.md](./alumni.md#presence-tracking).

#### Rooms

Each conversation is a Socket.io room keyed by `conversation:{conversationId}`. Clients join when they open a conversation view.

#### Events Reference

**Client → Server:**

| Event              | Payload                                                          | Description                    |
| ------------------ | ---------------------------------------------------------------- | ------------------------------ |
| `chat:join`        | `{ conversationId }`                                             | Join the conversation room     |
| `chat:leave`       | `{ conversationId }`                                             | Leave the conversation room    |
| `chat:message`     | `{ conversationId, content?, fileUrl?, fileName?, fileType? }`   | Send a message (text or file)  |
| `chat:typing`      | `{ conversationId }`                                             | Notify other party of typing   |
| `chat:stop_typing` | `{ conversationId }`                                             | Cancel typing indicator        |

`chat:message` validation: at least one of `content` or `fileUrl` must be present. Sender must be `alumni_id` or `student_id`.

**Server → Client:**

| Event              | Payload                                                          | Description                    |
| ------------------ | ---------------------------------------------------------------- | ------------------------------ |
| `chat:message`     | full message object (see below)                                  | New message in a joined room   |
| `chat:typing`      | `{ userId, conversationId }`                                     | Other party started typing     |
| `chat:stop_typing` | `{ userId, conversationId }`                                     | Other party stopped typing     |
| `chat:error`       | `{ message }`                                                    | Server validation failure      |

**Message object shape:**

```json
{
  "id": "clz...",
  "conversationId": "clz...",
  "senderId": "clz...",
  "senderName": "Jane Doe",
  "senderAvatarUrl": "https://...",
  "content": "Hey, which documents did you submit for step 2?",
  "fileUrl": null,
  "fileName": null,
  "fileType": null,
  "createdAt": "2025-06-01T10:00:00Z"
}
```

### Module Location

```text
src/app/chat/
├── chat.route.ts
├── chat.controller.ts
├── chat.service.ts
└── chat.schema.ts

src/sockets/
├── chat.namespace.ts     ← Socket.io /chat namespace + event handlers
└── socket.ts             ← Server init, Redis adapter, namespace registration
```

---

## Web (Frontend)

### TypeScript Types

```ts
interface ChatParticipant {
  id: string
  name: string | null
  avatarUrl: string | null
  isOnline: boolean
}

interface LastMessage {
  content: string | null
  senderId: string
  createdAt: string
}

interface ConversationSummary {
  id: string
  otherParty: ChatParticipant
  lastMessage: LastMessage | null
  createdAt: string
}

interface Message {
  id: string
  conversationId: string
  senderId: string
  senderName: string | null
  senderAvatarUrl: string | null
  content: string | null
  fileUrl: string | null
  fileName: string | null
  fileType: string | null
  createdAt: string
}

interface SendMessagePayload {
  conversationId: string
  content?: string
  fileUrl?: string
  fileName?: string
  fileType?: string
}

interface PaginatedMessages {
  data: Message[]
  meta: { nextCursor: string | null; hasMore: boolean }
}
```

### `queries/chat.ts`

```ts
import axios from "axios"
import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query"
import { env } from "#/env"

const base = env.VITE_APP_BASE_URL

export const chatKeys = {
  all: ["chat"] as const,
  conversations: () => [...chatKeys.all, "conversations"] as const,
  messages: (conversationId: string) => [...chatKeys.all, "messages", conversationId] as const,
}

export const chatApi = {
  getConversations: (): Promise<ConversationSummary[]> =>
    axios.get(`${base}/api/chat/conversations`, { withCredentials: true }).then(r => r.data),

  getOrCreate: (alumniId: string) =>
    axios.post(`${base}/api/chat/conversations`, { alumniId }, { withCredentials: true })
      .then(r => r.data),

  getMessages: (conversationId: string, params?: { before?: string; limit?: number }) =>
    axios.get(`${base}/api/chat/conversations/${conversationId}/messages`, {
      params, withCredentials: true,
    }).then(r => r.data as PaginatedMessages),

  uploadFile: (conversationId: string, file: File) => {
    const form = new FormData()
    form.append("file", file)
    return axios.post(`${base}/api/chat/conversations/${conversationId}/files`, form, {
      withCredentials: true,
      headers: { "Content-Type": "multipart/form-data" },
    }).then(r => r.data as { fileUrl: string; fileName: string; fileType: string })
  },
}

export const chatQueries = {
  conversations: () =>
    queryOptions({
      queryKey: chatKeys.conversations(),
      queryFn: () => chatApi.getConversations(),
      staleTime: 10_000,
    }),

  messages: (conversationId: string) =>
    infiniteQueryOptions({
      queryKey: chatKeys.messages(conversationId),
      queryFn: ({ pageParam }) =>
        chatApi.getMessages(conversationId, { before: pageParam as string | undefined, limit: 30 }),
      initialPageParam: undefined as string | undefined,
      // nextCursor = createdAt of oldest message in batch — load older messages on scroll-up
      getNextPageParam: (lastPage) => lastPage.meta.nextCursor ?? undefined,
    }),
}
```

### Route Structure

| File | URL | Component |
| ---- | --- | --------- |
| `src/routes/_protected/chat.tsx` | `/chat` (layout) | `ChatLayout` |
| `src/routes/_protected/chat/index.tsx` | `/chat` (index) | `ChatIndexPage` |
| `src/routes/_protected/chat/$conversationId.tsx` | `/chat/:id` | `ConversationPage` |

`chat.tsx` is a **layout route** — it renders the sidebar plus `<Outlet />`. Accessible to any authenticated, verified user.

### Chat Layout (`chat.tsx`)

```ts
export const Route = createFileRoute("/_protected/chat")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(chatQueries.conversations()),
  component: ChatLayout,
})
```

**Layout:**

```text
┌────────────────────┐  ┌────────────────────────────────────────┐
│ [Search input]     │  │  <Outlet />                            │
│ ─────────────────  │  │  (index or $conversationId)            │
│ [Avatar] Name      │  │                                        │
│         Last msg   │  │                                        │
│ [Avatar] Name      │  │                                        │
└────────────────────┘  └────────────────────────────────────────┘
```

On **mobile** (< `md`): the sidebar is the full-width `/chat` view. The outlet is hidden unless navigated into. A "← Back" link navigates back to `/chat`.

**Conversation list item shows:** avatar, name, role chip, last message preview (40 chars, "📎 File" when file only), relative timestamp, active indicator.

**Sidebar search:** local client-side filter on `otherParty.name` — no server request.

**Empty sidebar:** "No conversations yet. Browse alumni profiles to start a conversation." + Browse Alumni link.

**Unread message count:** sidebar reads from messages query cache directly (see `queries/chat.ts`). If not cached yet, badge is hidden.

### Conversation Page (`chat/$conversationId.tsx`)

```ts
export const Route = createFileRoute("/_protected/chat/$conversationId")({
  loader: ({ context, params }) =>
    Promise.all([
      context.queryClient.ensureQueryData(chatQueries.conversation(params.conversationId)),
      context.queryClient.prefetchInfiniteQuery(chatQueries.messages(params.conversationId)),
    ]),
  component: ConversationPage,
})
```

**Layout:**

```text
┌────────────────────────────────────────────────────────────────┐
│  [Avatar] Name · Role chip                  [mobile: ← Back]  │
├────────────────────────────────────────────────────────────────┤
│  [Load earlier messages ↑]                                     │
│  ─────────── Jun 1, 2026 ───────────                           │
│  [Avatar]  [Message bubble]         10:32 AM                   │
│            [Message bubble]  [Avatar]  10:45 AM                │
│                         [newest messages at bottom]            │
├────────────────────────────────────────────────────────────────┤
│  [📎]  [message input…]                              [Send →]  │
└────────────────────────────────────────────────────────────────┘
```

**Message thread:**

```tsx
const allMessages = data.pages.flatMap((page) => page.data).reverse()
// Pages arrive newest-first; reverse to show oldest at top
```

**Scroll behavior:**
- On initial mount: scroll to bottom.
- New Socket.io message: auto-scroll to bottom only if user is within 100px of the bottom.
- "Load earlier messages": call `fetchNextPage()`, preserve scroll position (save `scrollHeight` before, restore after).

**Message bubble:**

```tsx
const isOwn = message.senderId === myId
// Own message: rounded-br-sm bg-emerald-600 text-white, right-aligned
// Other's message: rounded-bl-sm bg-muted text-foreground, left-aligned with avatar
```

- **Date separators** — Insert `──── DD MMM YYYY ────` between messages when the date changes.
- **Deleted messages** — render as "Message deleted" italic text when `deletedAt` is set.

**Message composition:**

```tsx
const form = useForm({
  defaultValues: { content: "" },
  validators: { onChange: z.object({ content: z.string().max(4000) }) },
  onSubmit: async ({ value }) => { await handleSend(value); form.reset(); setPendingFile(null) },
})
```

Messages sent via Socket.io, not REST mutation. **Enter** submits; **Shift+Enter** inserts newline. Textarea auto-expands up to 5 rows.

### File Attachment Flow

1. User clicks **📎** → `<input type="file" accept="image/*,application/pdf,.doc,.docx">` triggered.
2. While uploading: progress indicator shown, Send button disabled.
3. On upload success: `setPendingFile({ url, name, type })` — preview chip shown above input.
4. User can remove the pending file via × on the chip.
5. Submitting sends message with file metadata via Socket.io.

`<FileAttachment />` rendering:

| MIME type | Renders as |
| --------- | ---------- |
| `image/*` | Thumbnail (max 200×200 px), click to open lightbox |
| `application/pdf` | File chip with PDF icon + name, click downloads |
| `application/msword` / `.docx` | File chip with document icon + name, click downloads |
| Anything else | Generic file chip |

### Real-time Strategy

#### Connection

```ts
import { io } from "socket.io-client"
import { env } from "#/env"

const chatSocket = io(`${env.VITE_APP_BASE_URL}/chat`, {
  withCredentials: true,
  autoConnect: false,
})
```

Connect when the chat layout mounts; disconnect on unmount.

#### Receiving Messages

```ts
chatSocket.on("chat:message", (msg: Message) => {
  queryClient.setQueryData(
    chatKeys.messages(msg.conversationId),
    (old: InfiniteData<PaginatedMessages> | undefined) => {
      if (!old) return old
      const firstPage = old.pages[0]
      return {
        ...old,
        pages: [{ ...firstPage, data: [msg, ...firstPage.data] }, ...old.pages.slice(1)],
      }
    },
  )
  queryClient.invalidateQueries({ queryKey: chatKeys.conversations() })
})
```

#### Typing Indicator

```ts
// Emit while typing (debounce to avoid flooding)
chatSocket.emit("chat:typing", { conversationId })
chatSocket.emit("chat:stop_typing", { conversationId })

chatSocket.on("chat:typing", ({ userId }) => setIsTyping(true))
chatSocket.on("chat:stop_typing", ({ userId }) => setIsTyping(false))
```

### Starting a New Conversation (Entry Points)

**Student → Alumni:** "Start Chat" button on `/alumni/:alumniId` — calls `chatApi.getOrCreate(alumniId)`, navigates to conversation. Requires `requireOnboarding`. Only students can initiate via this endpoint.

**Alumni → Student:** Alumni cannot initiate via `POST /api/chat/conversations`. They can only receive and respond to conversations students started. No "Start Chat" button should be rendered on an alumni's own profile view.

### Animation Plan

#### Sidebar — conversation list entrance (stagger)

```tsx
const container = { hidden: {}, show: { transition: { staggerChildren: 0.045 } } }
const item = { hidden: { opacity: 0, x: -14 }, show: { opacity: 1, x: 0, transition: { duration: 0.28 } } }

<motion.ul variants={container} initial="hidden" animate="show">
  {conversations.map((conv) => (
    <motion.li key={conv.id} variants={item}><ConversationListItem conversation={conv} /></motion.li>
  ))}
</motion.ul>
```

#### Active sidebar item — shared layout highlight

```tsx
{isActive && (
  <motion.div layoutId="active-conversation"
    className="absolute inset-0 rounded-md bg-accent"
    transition={{ type: "spring", stiffness: 400, damping: 32 }} />
)}
```

#### Conversation transition — cross-fade outlet

```tsx
<AnimatePresence mode="wait">
  <motion.div key={params.conversationId ?? "index"}
    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
    transition={{ duration: 0.18 }} className="flex flex-1 flex-col overflow-hidden">
    <Outlet />
  </motion.div>
</AnimatePresence>
```

#### Message bubbles — stagger on initial load

```tsx
const container = { hidden: {}, show: { transition: { staggerChildren: 0.025, staggerDirection: -1 } } }
const bubble = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.2 } } }
```

#### New message — slide in from bottom

```tsx
<AnimatePresence initial={false}>
  {newMessages.map((msg) => (
    <motion.div key={msg.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}>
      <MessageBubble message={msg} />
    </motion.div>
  ))}
</AnimatePresence>
```

---

## Backend Contract Reference

| Endpoint | Method | Auth | Body / Query | Description |
| -------- | ------ | ---- | ------------ | ----------- |
| `GET /api/chat/conversations` | GET | requireAuth | — | List my conversations with other party info + last message |
| `POST /api/chat/conversations` | POST | requireAuth + requireOnboarding | `{ alumniId }` | Get-or-create conversation (201 new / 200 existing) |
| `GET /api/chat/conversations/:id/messages` | GET | requireAuth | `before` (ISO datetime), `limit` | Cursor-based message history, newest-first |
| `POST /api/chat/conversations/:id/files` | POST | requireAuth | `file` (multipart) | Upload file to Cloudinary, returns `{ fileUrl, fileName, fileType }` |

Socket.io namespace: `/chat`. All connections validated via session cookie. Messages sent and received exclusively via Socket.io — no REST `POST /messages` endpoint.

---

## Known Backend Gaps

1. **No single-conversation endpoint.** `GET /api/chat/conversations/:id` does not exist. Frontend relies on the full list loaded in the layout.

2. **`listConversations` omits other party's alumni status.** No `isAlumni` flag in the `otherParty` object. Infer from current user's own role (if I am alumni → otherParty is student). This breaks if alumni-to-alumni conversations are ever allowed.

3. **No read receipts.** `messages` table has no `readAt` or `isRead` column.

4. **No message delete endpoint.** `messages.deletedAt` column exists but there is no REST endpoint or Socket.io event to trigger a soft-delete.

5. **`conversations.deletedAt` has no enforcing endpoint.** No `DELETE /api/chat/conversations/:id` exists.
