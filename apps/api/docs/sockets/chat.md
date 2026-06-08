# Socket.io — /chat Namespace

Real-time messaging between students and alumni consultants.

> **Status: stub — Phase 8.** The namespace is initialised and auth is wired, but no
> events are implemented yet. This document will be completed when the chat module is
> built.

---

## Connection

**URL:** `{BETTER_AUTH_URL}/chat`

**Auth:** Same as `/notifications` — session cookie on handshake.

```js
import { io } from "socket.io-client"

const socket = io("http://localhost:3000/chat", {
  withCredentials: true,
})
```

---

## Planned Events (Phase 8)

| Direction        | Event              | Description                          |
| ---------------- | ------------------ | ------------------------------------ |
| Client → Server  | `message:send`     | Send a message in a conversation     |
| Client → Server  | `message:delete`   | Retract a sent message               |
| Server → Client  | `message:new`      | Incoming message from a participant  |
| Server → Client  | `message:deleted`  | A message was retracted              |
