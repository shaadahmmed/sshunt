# Chat

## Overview

Real-time chat between **students and alumni**. Students initiate conversations; alumni respond. Both parties exchange text messages and file attachments.

The system has two layers:
- **REST API** — create/retrieve conversations and message history (persistent, works offline)
- **Socket.io `/chat` namespace** — real-time message delivery and typing indicators (live only)

---

## Conversation Model

One conversation per `(alumni_id, student_id)` pair — enforced by a unique index. If a student tries to start a second conversation with the same alumni, the existing conversation is returned.

```text
conversations
  id, alumni_id, student_id, created_at, updated_at, deleted_at

messages
  id, conversation_id, sender_id, content (nullable), file_url (nullable),
  file_name (nullable), file_type (nullable), created_at, deleted_at
```

A message is either text (`content` set, no file) or a file (`file_url` set, `content` optional as caption). Both fields can be present for a file with a caption.

---

## Flows

### Start a Conversation

```text
1. Student clicks "Message" on an alumni profile
   POST /api/chat/conversations  { alumniId }
2. Backend checks if conversation already exists:
   → yes: return existing conversation
   → no:  insert conversations row, return it
3. Frontend navigates to the conversation view
4. Client emits chat:join { conversationId } to Socket.io
```

### Send a Text Message

```text
1. Client emits chat:message { conversationId, content }
2. Server:
   a. Validates session (sender must be a party in this conversation)
   b. Inserts message row in DB
   c. Emits chat:message to all sockets in the conversation room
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

## Socket.io — `/chat` Namespace

### Connection & Auth

The better-auth session cookie is validated on every socket connection. Unauthenticated connections are rejected immediately.

```ts
// src/sockets/chat.namespace.ts (sketch)
chatNamespace.use(async (socket, next) => {
  const session = await auth.api.getSession({ headers: socket.request.headers })
  if (!session) return next(new Error('Unauthorized'))
  socket.data.user = session.user
  next()
})
```

### Presence

On connect, the user's presence key is written to Redis:

```ts
socket.on('connect', async () => {
  await redis.set(`alumni:presence:${socket.data.user.id}`, '1')
})

socket.on('disconnect', async () => {
  await redis.del(`alumni:presence:${socket.data.user.id}`)
})
```

This is the same Redis key read by `GET /api/alumni` to populate `isOnline`. See [alumni.md](./alumni.md#presence-tracking).

### Rooms

Each conversation is a Socket.io room keyed by `conversation:{conversationId}`. Clients join the room when they open a conversation view.

---

### Events Reference

#### Client → Server

| Event              | Payload                                                          | Description                              |
| ------------------ | ---------------------------------------------------------------- | ---------------------------------------- |
| `chat:join`        | `{ conversationId }`                                             | Join the conversation room               |
| `chat:leave`       | `{ conversationId }`                                             | Leave the conversation room              |
| `chat:message`     | `{ conversationId, content?, fileUrl?, fileName?, fileType? }`   | Send a message (text or file)            |
| `chat:typing`      | `{ conversationId }`                                             | Notify the other party of typing         |
| `chat:stop_typing` | `{ conversationId }`                                             | Cancel typing indicator                  |

**Validation rules for `chat:message`:**
- At least one of `content` or `fileUrl` must be present.
- Sender must be `alumni_id` or `student_id` of the conversation — reject otherwise.

#### Server → Client

| Event              | Payload                                                          | Description                              |
| ------------------ | ---------------------------------------------------------------- | ---------------------------------------- |
| `chat:message`     | `{ message }` (full message object — see shape below)            | New message in a room the client joined  |
| `chat:typing`      | `{ userId, conversationId }`                                     | Other party started typing               |
| `chat:stop_typing` | `{ userId, conversationId }`                                     | Other party stopped typing               |
| `chat:error`       | `{ message }`                                                    | Server-side validation or auth failure   |

**Message object shape (emitted in `chat:message`):**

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

---

## REST API Routes

### `POST /api/chat/conversations`

Start a conversation with an alumni, or return the existing one.

**Auth:** `requireAuth` + `requireOnboarding`

**Request body:**

```json
{ "alumniId": "clz..." }
```

**Business rules:**

- `alumniId` must be a valid user with `is_alumni = true` — return `404` otherwise.
- Cannot start a conversation with yourself.
- Idempotent — calling twice returns the same conversation.

**Response `201` (new) or `200` (existing):**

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

**Errors:**

| Status | Condition                                    |
| ------ | -------------------------------------------- |
| `400`  | `alumniId` is the current user               |
| `403`  | Onboarding not completed                     |
| `404`  | Target user not found or not an alumni       |

---

### `GET /api/chat/conversations`

List conversations for the current user. Works for both students and alumni.

**Auth:** `requireAuth`

**Response `200`:**

```json
{
  "data": [
    {
      "id": "clz...",
      "otherParty": {
        "id": "clz...",
        "name": "Jane Doe",
        "avatarUrl": "https://...",
        "isOnline": true
      },
      "lastMessage": {
        "content": "Sure, I'll share the documents.",
        "createdAt": "2025-06-01T11:00:00Z",
        "senderId": "clz..."
      },
      "createdAt": "2025-06-01T10:00:00Z"
    }
  ],
  "message": "Conversations fetched"
}
```

`otherParty` is the alumni if the current user is a student, and vice versa. `isOnline` is read from Redis.

---

### `GET /api/chat/conversations/:id/messages`

Fetch paginated message history for a conversation.

**Auth:** `requireAuth`

**Query params:**

| Param    | Type   | Notes                                                            |
| -------- | ------ | ---------------------------------------------------------------- |
| `before` | string | Cursor — ISO datetime. Returns messages created before this time |
| `limit`  | int    | Default `30`, max `100`                                          |

Cursor-based pagination (newest first) is used instead of offset pagination — avoids duplicate messages when new messages arrive during scrollback.

**Business rules:**

- Current user must be `alumni_id` or `student_id` of the conversation — return `403` otherwise.
- Returns messages ordered by `created_at DESC`. Frontend reverses to display oldest-first.
- Soft-deleted messages (`deleted_at IS NOT NULL`) are excluded.

**Response `200`:**

```json
{
  "data": [
    {
      "id": "clz...",
      "senderId": "clz...",
      "senderName": "Jane Doe",
      "senderAvatarUrl": "https://...",
      "content": "Sure, I'll share the documents.",
      "fileUrl": null,
      "fileName": null,
      "fileType": null,
      "createdAt": "2025-06-01T11:00:00Z"
    }
  ],
  "meta": { "hasMore": true, "nextCursor": "2025-06-01T10:55:00Z" },
  "message": "Messages fetched"
}
```

`nextCursor` is the `createdAt` of the oldest message in this batch. Pass it as `before` to fetch the next page.

**Errors:**

| Status | Condition                                           |
| ------ | --------------------------------------------------- |
| `403`  | Current user is not a party in this conversation    |
| `404`  | Conversation not found                              |

---

### `POST /api/chat/conversations/:id/files`

Upload a file to share in a conversation. Returns the Cloudinary URL to use in the subsequent `chat:message` socket event.

**Auth:** `requireAuth`

**Content-Type:** `multipart/form-data`

**Request fields:**

| Field    | Type | Required | Notes                                      |
| -------- | ---- | -------- | ------------------------------------------ |
| `file`   | file | yes      | Uploaded to `scholarship-hunt/chat/`       |

**Business rules:**

- Current user must be a party in the conversation.
- File size and type limits are enforced by Multer config (set in `src/lib/multer.ts`).

**Response `201`:**

```json
{
  "data": {
    "fileUrl": "https://res.cloudinary.com/...",
    "fileName": "transcript.pdf",
    "fileType": "application/pdf"
  },
  "message": "File uploaded"
}
```

After this response the client emits `chat:message` to the socket with the returned file fields.

**Errors:**

| Status | Condition                                         |
| ------ | ------------------------------------------------- |
| `403`  | Not a party in this conversation                  |
| `404`  | Conversation not found                            |
| `413`  | File too large                                    |

---

## Module Location

```text
src/app/chat/
├── chat.route.ts
├── chat.controller.ts
├── chat.service.ts
└── chat.schema.ts

src/sockets/
├── chat.namespace.ts     ← Socket.io /chat namespace setup + event handlers
└── socket.ts             ← Server init, Redis adapter, namespace registration
```

`/api/chat` → registered in `chat` module.
Socket.io `/chat` namespace → set up in `src/sockets/chat.namespace.ts`, mounted in `src/sockets/socket.ts`.
