# Chat API

Real-time messaging between students and alumni. Two layers: REST (persistence) + Socket.io (live delivery).

> Full documentation: [`docs/chat.md`](../chat.md)

---

## REST API

### `POST /api/chat/conversations`

Start a conversation with an alumni, or return the existing one. Idempotent.

**Auth:** `requireAuth` + `requireOnboarding`

### Request Body

```json
{ "alumniId": "clz..." }
```

`alumniId` must be a user with `is_alumni = true`. Cannot start a conversation with yourself.

### Response `201` (new) or `200` (existing)

```json
{
  "data": {
    "id": "clz...",
    "alumniId": "clz...",
    "studentId": "clz...",
    "alumni": { "id": "clz...", "name": "Jane Doe", "avatarUrl": "https://..." },
    "createdAt": "2026-01-01T10:00:00Z"
  },
  "message": "Conversation ready"
}
```

### Errors

| Status | Reason |
| ------ | ------ |
| `400`  | `alumniId` is the current user |
| `403`  | Onboarding not completed |
| `404`  | Target user not found or not an alumni |

---

### `GET /api/chat/conversations`

List conversations for the current user (student or alumni). Includes last message preview.

**Auth:** `requireAuth`

### Response `200`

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
        "createdAt": "2026-01-01T11:00:00Z",
        "senderId": "clz..."
      },
      "createdAt": "2026-01-01T10:00:00Z"
    }
  ],
  "message": "Conversations fetched"
}
```

`isOnline` is read from Redis presence keys.

---

### `GET /api/chat/conversations/:id/messages`

Fetch paginated message history (cursor-based, newest first).

**Auth:** `requireAuth`

### Path Parameters

| Param | Type   | Description |
| ----- | ------ | ----------- |
| `id`  | string | Conversation ID |

### Query Parameters

| Param    | Type   | Default | Notes |
| -------- | ------ | ------- | ----- |
| `before` | string | —       | ISO datetime cursor — returns messages created before this time |
| `limit`  | int    | `30`    | Max `100` |

Current user must be `alumni_id` or `student_id` of the conversation.

### Response `200`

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
      "createdAt": "2026-01-01T11:00:00Z"
    }
  ],
  "meta": { "hasMore": true, "nextCursor": "2026-01-01T10:55:00Z" },
  "message": "Messages fetched"
}
```

Pass `nextCursor` as `before` to load older messages.

### Errors

| Status | Reason |
| ------ | ------ |
| `403`  | Current user is not a party in this conversation |
| `404`  | Conversation not found |

---

### `POST /api/chat/conversations/:id/files`

Upload a file to share in a conversation. Returns the URL to use in the subsequent `chat:message` socket event.

**Auth:** `requireAuth`  
**Content-Type:** `multipart/form-data`

### Path Parameters

| Param | Type   | Description |
| ----- | ------ | ----------- |
| `id`  | string | Conversation ID |

### Request Fields

| Field  | Type | Required | Notes |
| ------ | ---- | -------- | ----- |
| `file` | file | yes | Uploaded to `scholarship-hunt/chat/` |

### Response `201`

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

After receiving this response, emit `chat:message` on the socket with the returned file fields.

### Errors

| Status | Reason |
| ------ | ------ |
| `403`  | Not a party in this conversation |
| `404`  | Conversation not found |
| `413`  | File too large |

---

## Socket.io — `/chat` Namespace

### Connection

Connect to `/chat` namespace. The better-auth session cookie is validated on connect — unauthenticated connections are rejected.

On connect, the user's presence key is written to Redis (`alumni:presence:{userId}`). On disconnect, it is deleted.

### Rooms

Each conversation is a room keyed by `conversation:{conversationId}`. Join after opening a conversation view.

---

### Client → Server Events

| Event              | Payload | Description |
| ------------------ | ------- | ----------- |
| `chat:join`        | `{ conversationId }` | Join the conversation room |
| `chat:leave`       | `{ conversationId }` | Leave the conversation room |
| `chat:message`     | `{ conversationId, content?, fileUrl?, fileName?, fileType? }` | Send a message — at least one of `content` or `fileUrl` required |
| `chat:typing`      | `{ conversationId }` | Notify the other party of typing |
| `chat:stop_typing` | `{ conversationId }` | Cancel typing indicator |

---

### Server → Client Events

| Event              | Payload | Description |
| ------------------ | ------- | ----------- |
| `chat:message`     | message object (see below) | New message in a joined room |
| `chat:typing`      | `{ userId, conversationId }` | Other party started typing |
| `chat:stop_typing` | `{ userId, conversationId }` | Other party stopped typing |
| `chat:error`       | `{ message }` | Server validation or auth failure |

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
  "createdAt": "2026-01-01T10:00:00Z"
}
```
