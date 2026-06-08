# Socket.io — /notifications Namespace

Real-time in-app notification delivery. When the server creates a new notification for
a user, it is pushed immediately to all connected sessions for that user.

---

## Connection

**URL:** `{BETTER_AUTH_URL}/notifications`

**Auth:** Attach the session cookie to the handshake. The server validates it against
the better-auth session store on connect. Connection is rejected with
`Error("Unauthorized")` if the session is missing or invalid.

```js
import { io } from "socket.io-client"

const socket = io("http://localhost:3000/notifications", {
  withCredentials: true, // sends the session cookie
})
```

---

## Server → Client Events

### `notification`

Emitted immediately after a new notification is written to the database for the
authenticated user. The payload is the full `notifications` DB row.

```json
{
  "id": "cuid",
  "userId": "user-cuid",
  "type": "agency_approved",
  "title": "Agency Approved",
  "body": "Your agency Global Scholars Agency has been verified and is now active.",
  "isRead": false,
  "metadata": {
    "agencyId": "agency-cuid",
    "orgName": "Global Scholars Agency"
  },
  "createdAt": "2026-06-05T12:00:00.000Z"
}
```

**`type` values (current)**

| Type               | Trigger                             |
| ------------------ | ----------------------------------- |
| `agency_approved`  | Platform admin approves the agency  |
| `agency_rejected`  | Platform admin rejects the agency   |

More types are added as later phases are completed.

---

## Client → Server Events

None currently defined. Future phases may add events here (e.g., marking a notification
as read).
