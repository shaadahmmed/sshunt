# Chat

Alumni ↔ student real-time messaging. One conversation per alumni-student pair (enforced by a unique index on `(alumniId, studentId)`). Either party can start a conversation from the other's profile page; the chat shell at `/chat` then shows all conversations with a persistent sidebar.

Accessible to any authenticated, verified user (`_protected` layout). No special role check — both students and alumni can open the chat section.

---

## TypeScript Types

Derived from the `conversations` and `messages` DB schema:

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

// Returned by GET /api/chat/conversations
interface ConversationSummary {
  id: string
  otherParty: ChatParticipant
  lastMessage: LastMessage | null
  createdAt: string
}

// Returned by POST /api/chat/conversations and Socket.io chat:message broadcast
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

// Socket.io payload for sending a message (chat:message event)
interface SendMessagePayload {
  conversationId: string
  content?: string
  fileUrl?: string
  fileName?: string
  fileType?: string
}

interface PaginatedMessages {
  data: Message[]
  meta: {
    nextCursor: string | null
    hasMore: boolean
  }
}
```

---

## `queries/chat.ts`

```ts
import axios from "axios"
import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query"
import { env } from "#/env"
import type {
  ConversationSummary,
  Message,
  PaginatedMessages,
} from "#/lib/types"

const base = env.VITE_APP_BASE_URL

export const chatKeys = {
  all: ["chat"] as const,
  conversations: () => [...chatKeys.all, "conversations"] as const,
  messages: (conversationId: string) =>
    [...chatKeys.all, "messages", conversationId] as const,
}

export const chatApi = {
  getConversations: (): Promise<ConversationSummary[]> =>
    axios
      .get(`${base}/api/chat/conversations`, { withCredentials: true })
      .then((r) => r.data),

  // requireOnboarding — only students can initiate; body: { alumniId }
  // Returns 201 for new conversation, 200 for existing
  getOrCreate: (alumniId: string): Promise<{ id: string; alumniId: string; studentId: string; alumni: { id: string; name: string; avatarUrl: string | null }; createdAt: string }> =>
    axios
      .post(
        `${base}/api/chat/conversations`,
        { alumniId },
        { withCredentials: true },
      )
      .then((r) => r.data),

  getMessages: (
    conversationId: string,
    params?: { before?: string; limit?: number },
  ): Promise<PaginatedMessages> =>
    axios
      .get(`${base}/api/chat/conversations/${conversationId}/messages`, {
        params,
        withCredentials: true,
      })
      .then((r) => r.data),

  // Upload a file before sending the message via Socket.io
  uploadFile: (
    conversationId: string,
    file: File,
  ): Promise<{ fileUrl: string; fileName: string; fileType: string }> => {
    const form = new FormData()
    form.append("file", file)
    return axios
      .post(`${base}/api/chat/conversations/${conversationId}/files`, form, {
        withCredentials: true,
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data)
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
        chatApi.getMessages(conversationId, {
          before: pageParam as string | undefined,
          limit: 30,
        }),
      initialPageParam: undefined as string | undefined,
      // nextCursor is the createdAt of the oldest message in the batch — load older messages on scroll-up
      getNextPageParam: (lastPage) => lastPage.meta.nextCursor ?? undefined,
    }),
}
```

---

## Route Structure

| File | URL | Component |
| ---- | --- | --------- |
| `src/routes/_protected/chat.tsx` | `/chat` (layout) | `ChatLayout` |
| `src/routes/_protected/chat/index.tsx` | `/chat` (index) | `ChatIndexPage` |
| `src/routes/_protected/chat/$conversationId.tsx` | `/chat/:id` | `ConversationPage` |

`chat.tsx` is a **layout route** — it renders the sidebar plus `<Outlet />`. The index and conversation pages slot into the outlet.

---

## Chat Layout — `chat.tsx`

### Layout Route

```ts
// src/routes/_protected/chat.tsx
import { createFileRoute, Outlet } from "@tanstack/react-router"
import { useSuspenseQuery } from "@tanstack/react-query"
import { chatQueries } from "#/queries/chat"

export const Route = createFileRoute("/_protected/chat")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(chatQueries.conversations()),
  component: ChatLayout,
})

function ChatLayout() {
  const { data: conversations } = useSuspenseQuery(chatQueries.conversations())

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
      <ConversationSidebar conversations={conversations} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Outlet />
      </div>
    </div>
  )
}
```

### Sidebar Layout

```text
┌──────────────────────────────────────────────────────────────────────┐
│  LAYOUT: chat.tsx                                                     │
│                                                                       │
│  ┌────────────────────┐  ┌────────────────────────────────────────┐  │
│  │ [Search input]     │  │  <Outlet />                            │  │
│  │ ─────────────────  │  │  (index or $conversationId)            │  │
│  │ [Avatar] Name      │  │                                        │  │
│  │         Last msg   │  │                                        │  │
│  │ [Avatar] Name      │  │                                        │  │
│  │         Last msg   │  │                                        │  │
│  │ [Avatar] Name      │  │                                        │  │
│  │         Last msg   │  │                                        │  │
│  └────────────────────┘  └────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
```

On **mobile** (< `md`): the sidebar is the full-width `/chat` view. The outlet is hidden unless navigated into. Navigating to `/chat/$id` hides the sidebar and shows only the conversation. A "← Back" link navigates back to `/chat`.

### Conversation List Item

Each item in the sidebar shows:

| Field | Source |
| ----- | ------ |
| Avatar | `conversation.otherParty.image` (fallback: initials) |
| Name | `conversation.otherParty.name` |
| Role chip | `conversation.myRole === "student"` → "Alumni" label; vice versa |
| Last message preview | `lastMessage.content` truncated to 40 chars, or "📎 File" when `content` is null and `fileType` is set |
| Timestamp | `conversation.updatedAt` formatted as relative time (`2h ago`, `Yesterday`, `DD MMM`) |
| Active indicator | left border accent when the route matches `/$conversationId` |

### Sidebar Search

Local client-side filter on the conversation list. `useState` string, filter by `otherParty.name.toLowerCase().includes(query)`. No server request — the full list is already loaded in the sidebar cache.

### Empty Sidebar State

When `conversations.length === 0`:

```text
┌─────────────────────────────────────────────────┐
│  No conversations yet.                           │
│  Browse alumni profiles to start a conversation. │
│  [Browse Alumni →]                               │
└─────────────────────────────────────────────────┘
```

---

## Index Route — `chat/index.tsx`

### Index Route Definition

```ts
// src/routes/_protected/chat/index.tsx
import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/_protected/chat/")({
  component: ChatIndexPage,
})
```

### Desktop Prompt

On desktop (`md` and up), when no conversation is selected the outlet shows a centered placeholder:

```text
┌───────────────────────────────────────────────────────┐
│                                                       │
│          [ChatBubbleIcon]                             │
│          Select a conversation to start chatting.     │
│                                                       │
└───────────────────────────────────────────────────────┘
```

On mobile this page is never seen — the `/chat` route is effectively the sidebar list.

---

## Conversation Page — `chat/$conversationId.tsx`

### Conversation Route

```ts
// src/routes/_protected/chat/$conversationId.tsx
import { createFileRoute } from "@tanstack/react-router"
import { useSuspenseInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { chatQueries, chatKeys, chatApi } from "#/queries/chat"
import { authClient } from "#/lib/auth-client"

export const Route = createFileRoute("/_protected/chat/$conversationId")({
  loader: ({ context, params }) =>
    Promise.all([
      context.queryClient.ensureQueryData(
        chatQueries.conversation(params.conversationId),
      ),
      context.queryClient.prefetchInfiniteQuery(
        chatQueries.messages(params.conversationId),
      ),
    ]),
  component: ConversationPage,
})
```

### Conversation Layout

```text
┌──────────────────────────────────────────────────────────────────────┐
│  CONVERSATION PAGE (inside outlet)                                    │
│                                                                       │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  [Avatar] Name · Role chip                  [mobile: ← Back]  │  │
│  └────────────────────────────────────────────────────────────────┘  │
│                                                                       │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  [Load earlier messages ↑]                                     │  │
│  │                                                                 │  │
│  │          ─────────── Jun 1, 2026 ───────────                   │  │
│  │                                                                 │  │
│  │  [Avatar]  [Message bubble]         10:32 AM                   │  │
│  │            [Message bubble]         10:33 AM                   │  │
│  │                                                                 │  │
│  │            [Message bubble]  [Avatar]           10:45 AM       │  │
│  │                                                                 │  │
│  │                         [newest messages at bottom]            │  │
│  └────────────────────────────────────────────────────────────────┘  │
│                                                                       │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  [📎]  [message input…]                              [Send →]  │  │
│  └────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
```

### Message Thread

```tsx
const { data: session } = authClient.useSession()
const myId = session?.user.id

const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
  useSuspenseInfiniteQuery(chatQueries.messages(params.conversationId))

// Pages arrive newest-first; reverse to show oldest at top
const allMessages = data.pages.flatMap((page) => page.data).reverse()
```

**Scroll behavior:**

- On initial mount, scroll to the bottom of the message list (`useEffect` + `ref.scrollTop = ref.scrollHeight`).
- When new messages arrive via Socket.io, auto-scroll to bottom only if the user is already near the bottom (within 100 px). If they scrolled up to read history, do not force-scroll.
- Clicking "Load earlier messages" calls `fetchNextPage()` and preserves the scroll position (save `scrollHeight` before fetch, restore after).

### Message Bubble

```tsx
const isOwn = message.senderId === myId

<div className={cn("flex gap-2 items-end", isOwn ? "flex-row-reverse" : "flex-row")}>
  {!isOwn && (
    <Avatar className="size-7 shrink-0">
      <AvatarImage src={otherParty.image ?? undefined} />
      <AvatarFallback>{otherParty.name[0]}</AvatarFallback>
    </Avatar>
  )}
  <div className={cn("max-w-[70%] rounded-2xl px-3.5 py-2 text-sm",
    isOwn
      ? "rounded-br-sm bg-emerald-600 text-white"
      : "rounded-bl-sm bg-muted text-foreground"
  )}>
    {message.deletedAt ? (
      <span className="italic opacity-60">Message deleted</span>
    ) : message.content ? (
      <p className="whitespace-pre-wrap break-words">{message.content}</p>
    ) : null}
    {message.fileUrl && !message.deletedAt && (
      <FileAttachment
        url={message.fileUrl}
        name={message.fileName}
        type={message.fileType}
      />
    )}
  </div>
  <span className="text-[10px] text-muted-foreground shrink-0">
    {format(new Date(message.createdAt), "h:mm a")}
  </span>
</div>
```

**Date separators:** Insert a `──── DD MMM YYYY ────` separator row between messages when the date changes between consecutive messages.

**Delete your own message:** Long-press or right-click on an own bubble → context menu with "Delete". Opens a shadcn `AlertDialog` to confirm. *(Gap — no delete endpoint exists yet; see [Known Backend Gaps](#known-backend-gaps) #4. The UI can be wired up but the mutation will fail until the backend adds the endpoint.)*

The `deletedAt` column exists on the `messages` table — once the endpoint is added, the bubble should render as "Message deleted" italic text for rows where `deletedAt` is set.

### Message Composition Form

TanStack Form with a single `content` field:

```tsx
const form = useForm({
  defaultValues: { content: "" },
  validators: {
    onChange: z.object({ content: z.string().max(4000) }),
  },
  onSubmit: async ({ value }) => {
    await handleSend(value)
    form.reset()
    setPendingFile(null)
  },
})
```

Messages are sent via Socket.io, not a REST mutation. Emit `chat:message` and let the server broadcast it back to the room; the `chat:message` socket listener (see [Real-time Strategy](#real-time-strategy)) updates the query cache:

```ts
const handleSend = async (value: { content: string }) => {
  if (!value.content.trim() && !pendingFile) return

  let filePayload: { fileUrl?: string; fileName?: string; fileType?: string } = {}
  if (pendingFile) {
    try {
      const uploaded = await chatApi.uploadFile(params.conversationId, pendingFile)
      filePayload = { fileUrl: uploaded.fileUrl, fileName: uploaded.fileName, fileType: uploaded.fileType }
    } catch {
      toast.error("File upload failed")
      return
    }
  }

  chatSocket.emit("chat:message", {
    conversationId: params.conversationId,
    content: value.content.trim() || undefined,
    ...filePayload,
  })
}
```

Pressing **Enter** submits; **Shift+Enter** inserts a newline. The textarea auto-expands up to 5 rows.

---

## File Attachment Flow

The `messages` table stores `fileUrl`, `fileName`, `fileType`. Files are uploaded to Cloudinary before the message is sent.

### Upload Step

Files are uploaded via `POST /api/chat/conversations/:id/files` (multipart `file` field). The endpoint verifies the caller is a party in the conversation before uploading to Cloudinary and returns `{ fileUrl, fileName, fileType }`. Use `chatApi.uploadFile`:

```ts
const { fileUrl, fileName, fileType } = await chatApi.uploadFile(conversationId, file)
```

### UI Flow

1. User clicks the **📎** attachment icon → `<input type="file" accept="image/*,application/pdf,.doc,.docx">` is triggered.
2. While uploading: show a small progress indicator next to the input. The Send button is disabled.
3. On upload success: `setPendingFile({ url, name, type })`. The file is shown as a preview chip above the input.
4. User can remove the pending file by clicking × on the chip.
5. Submitting the form sends the message with the file metadata.

### `<FileAttachment />` Rendering

| MIME type | Renders as |
| --------- | ---------- |
| `image/*` | Thumbnail (max 200 × 200 px), click to open full size in a lightbox |
| `application/pdf` | File chip with PDF icon + file name, click downloads |
| `application/msword` / `.docx` | File chip with document icon + file name, click downloads |
| Anything else | Generic file chip |

---

## Starting a New Conversation

Conversations are started from a user's profile page, not from within `/chat` itself. Two entry points:

### Student → Alumni

On an alumni's public profile page (planned at `/alumni/:alumniId`):

```tsx
<Button
  onClick={async () => {
    const conv = await chatApi.getOrCreate(alumniId)
    router.navigate({ to: "/chat/$conversationId", params: { conversationId: conv.id } })
  }}
>
  Message
</Button>
```

`POST /api/chat/conversations` requires `requireOnboarding` — only students with a completed profile can initiate. The body is `{ alumniId }`. If a conversation already exists, the endpoint returns the existing record (idempotent — returns 200 instead of 201).

### Alumni → Student

Alumni cannot initiate conversations via `POST /api/chat/conversations` (they are the `alumniId` in the unique pair, not the requester). The alumni side of chat is limited to receiving and responding to conversations students started.

---

## Real-time Strategy

The backend runs a Socket.io server with a `/chat` namespace. All connections go through `socketAuthMiddleware` (better-auth session check), so no separate auth is needed on the client beyond having an active session cookie.

### Connection

```ts
import { io } from "socket.io-client"
import { env } from "#/env"

const chatSocket = io(`${env.VITE_APP_BASE_URL}/chat`, {
  withCredentials: true,
  autoConnect: false,
})
```

Connect when the chat layout mounts; disconnect on unmount.

### Events

**Client → Server:**

| Event | Payload | Description |
| ----- | ------- | ----------- |
| `chat:join` | `{ conversationId }` | Join the Socket.io room for a conversation. Must be called before receiving messages for that conversation. |
| `chat:leave` | `{ conversationId }` | Leave the room. |
| `chat:message` | `{ conversationId, content?, fileUrl?, fileName?, fileType? }` | Send a message. Server persists it and broadcasts `chat:message` back to the room. |
| `chat:typing` | `{ conversationId }` | Notify other party that the user is typing. |
| `chat:stop_typing` | `{ conversationId }` | Notify other party that typing stopped. |

**Server → Client:**

| Event | Payload | Description |
| ----- | ------- | ----------- |
| `chat:message` | `{ id, conversationId, senderId, senderName, senderAvatarUrl, content, fileUrl, fileName, fileType, createdAt }` | New message broadcast to everyone in the conversation room. |
| `chat:typing` | `{ userId, conversationId }` | Other party started typing. |
| `chat:stop_typing` | `{ userId, conversationId }` | Other party stopped typing. |
| `chat:error` | `{ message }` | Server-side validation failure (e.g. not a party, missing content). |

### Sending a Message

Files must be uploaded first via `chatApi.uploadFile`, then the file metadata is passed into the socket payload:

```ts
// Text-only message
chatSocket.emit("chat:message", { conversationId, content: "Hello!" })

// Message with file
const { fileUrl, fileName, fileType } = await chatApi.uploadFile(conversationId, file)
chatSocket.emit("chat:message", { conversationId, fileUrl, fileName, fileType })
```

### Receiving Messages

On `chat:message`, append the new message to the TanStack Query infinite cache and invalidate the conversations list so the sidebar last-message preview updates:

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

### Typing Indicator

```ts
// Emit while typing (debounce to avoid flooding)
chatSocket.emit("chat:typing", { conversationId })

// Clear after pause
chatSocket.emit("chat:stop_typing", { conversationId })

// Listen — show "[Name] is typing…" indicator
chatSocket.on("chat:typing", ({ userId }) => setIsTyping(true))
chatSocket.on("chat:stop_typing", ({ userId }) => setIsTyping(false))
```

---

## Animation Plan

### Sidebar — conversation list entrance (stagger)

```tsx
import { motion } from "motion/react"

const container = { hidden: {}, show: { transition: { staggerChildren: 0.045 } } }
const item = {
  hidden: { opacity: 0, x: -14 },
  show: { opacity: 1, x: 0, transition: { duration: 0.28 } },
}

<motion.ul variants={container} initial="hidden" animate="show">
  {conversations.map((conv) => (
    <motion.li key={conv.id} variants={item}>
      <ConversationListItem conversation={conv} />
    </motion.li>
  ))}
</motion.ul>
```

### Message bubbles — stagger on initial load

On first render, stagger existing messages from bottom up (newest messages animate in first, older ones follow):

```tsx
const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.025, staggerDirection: -1 } },
}
const bubble = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.2 } },
}

<motion.div variants={container} initial="hidden" animate="show">
  {allMessages.map((msg) => (
    <motion.div key={msg.id} variants={bubble}>
      <MessageBubble message={msg} />
    </motion.div>
  ))}
</motion.div>
```

### New message — slide in from bottom

When a new message arrives via polling, animate it in separately from the stagger group:

```tsx
<AnimatePresence initial={false}>
  {newMessages.map((msg) => (
    <motion.div
      key={msg.id}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
    >
      <MessageBubble message={msg} />
    </motion.div>
  ))}
</AnimatePresence>
```

Distinguish "existing messages on mount" from "newly arrived messages" by comparing against the message IDs known at initial load.

### Conversation transition — cross-fade outlet

When the active conversation changes (clicking a different sidebar item), cross-fade the outlet content:

```tsx
// inside ChatLayout's outlet area
<AnimatePresence mode="wait">
  <motion.div
    key={params.conversationId ?? "index"}
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.18 }}
    className="flex flex-1 flex-col overflow-hidden"
  >
    <Outlet />
  </motion.div>
</AnimatePresence>
```

### Active sidebar item — shared layout highlight

Use `layoutId` on the active-conversation highlight so it slides between items as the user switches:

```tsx
{isActive && (
  <motion.div
    layoutId="active-conversation"
    className="absolute inset-0 rounded-md bg-accent"
    transition={{ type: "spring", stiffness: 400, damping: 32 }}
  />
)}
```

---

## Backend Contract Reference

All REST endpoints are live under `chatRouter` at `/api/chat`. All require `requireAuth`.

| Endpoint | Method | Auth | Body / Query | Description |
| -------- | ------ | ---- | ------------ | ----------- |
| `/api/chat/conversations` | `GET` | requireAuth | — | List my conversations, joined with other party name/avatarUrl/isOnline and last message |
| `/api/chat/conversations` | `POST` | requireAuth + requireOnboarding | `{ alumniId }` | Get-or-create a conversation with an alumni — returns 201 (new) or 200 (existing) |
| `/api/chat/conversations/:id/messages` | `GET` | requireAuth | `before` (ISO datetime), `limit` (1–100, default 30) | Cursor-based message history — returns messages created before `before`, newest-first |
| `/api/chat/conversations/:id/files` | `POST` | requireAuth | `file` (multipart) | Upload a file to Cloudinary; verifies caller is a party; returns `{ fileUrl, fileName, fileType }` |

**Notes:**

- No `GET /api/chat/conversations/:id` single-conversation endpoint exists.
- Messages are sent and received exclusively via Socket.io (see [Real-time Strategy](#real-time-strategy)); there is no REST `POST /messages` endpoint.
- No REST endpoint to delete a message — soft-delete is not yet exposed.

Query params for `GET /api/chat/conversations/:id/messages`:

| Param | Type | Default | Description |
| ----- | ---- | ------- | ----------- |
| `before` | ISO datetime string | — | Return messages with `createdAt < before` (load older messages on scroll-up) |
| `limit` | number | 30 | Max messages per page (max 100) |

Response meta: `{ hasMore: boolean, nextCursor: string | null }` — `nextCursor` is the `createdAt` of the oldest message in the batch.

---

## Known Backend Gaps

**1. No single-conversation endpoint.**
`GET /api/chat/conversations/:id` does not exist. The frontend cannot fetch metadata for a specific conversation by ID; it must rely on the full list loaded in the layout. This means `chatApi.getConversation` has no backing route — do not call it.

**2. `listConversations` response omits other party's alumni status.**
`GET /api/chat/conversations` returns `otherParty: { id, name, avatarUrl, isOnline }` — no `isAlumni` flag. The sidebar role chip ("Alumni" / "Student") cannot be derived from the conversation list alone. Workaround: infer from the current user's own role (if I am alumni → otherParty is student, and vice versa). This breaks if alumni-to-alumni conversations are ever allowed.

**3. No read receipts.**
The `messages` table has no `readAt` or `isRead` column. Unread message counts and read indicators are not implementable without a schema change.

**4. No message delete endpoint.**
The `messages` table has a `deletedAt` column for soft-delete, but there is no REST endpoint (`DELETE /api/chat/conversations/:id/messages/:msgId`) and no Socket.io event to trigger it. The "Delete message" UI cannot function until this is added.

**5. `conversations.deletedAt` has no enforcing endpoint.**
The column exists for soft-delete but there is no `DELETE /api/chat/conversations/:id` endpoint. Archived/deleted conversations have no UI equivalent yet.
