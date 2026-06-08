# Alumni API

Browse alumni consultants. Alumni status is set automatically when a scholarship application is fully accepted.

> Full documentation: [`docs/alumni.md`](../alumni.md)

---

## `GET /api/alumni`

List all alumni. Available to any authenticated, onboarded student.

**Auth:** `requireAuth` + `requireOnboarding`

### Query Parameters

| Param          | Type   | Default | Notes |
| -------------- | ------ | ------- | ----- |
| `fieldOfStudy` | string | —       | Case-insensitive partial match |
| `degreeLevel`  | string | —       | Exact match |
| `onlineOnly`   | bool   | `false` | `true` — return only currently online alumni |
| `page`         | int    | `1`     | |
| `limit`        | int    | `20`    | Max `50` |

`isOnline` is a live presence signal read from Redis via the Socket.io `/chat` namespace.

### Response `200`

```json
{
  "data": [
    {
      "id": "clz...",
      "name": "Jane Doe",
      "avatarUrl": "https://...",
      "bio": "CS grad, now working at a research lab.",
      "degreeLevel": "master",
      "fieldOfStudy": "Computer Science",
      "nationality": "Bangladeshi",
      "acceptedScholarship": "Global STEM Scholarship 2025",
      "isOnline": true
    }
  ],
  "meta": { "total": 12, "page": 1, "limit": 20 },
  "message": "Alumni fetched"
}
```

### Errors

| Status | Reason |
| ------ | ------ |
| `401`  | Not authenticated |
| `403`  | Onboarding not completed |

---

## `GET /api/alumni/:id`

Get a single alumni's public profile.

**Auth:** `requireAuth`

### Path Parameters

| Param | Type   | Description |
| ----- | ------ | ----------- |
| `id`  | string | User ID (not `user_profiles.id`) |

### Response `200`

```json
{
  "data": {
    "id": "clz...",
    "name": "Jane Doe",
    "avatarUrl": "https://...",
    "bio": "CS grad, now working at a research lab.",
    "degreeLevel": "master",
    "fieldOfStudy": "Computer Science",
    "nationality": "Bangladeshi",
    "acceptedScholarship": "Global STEM Scholarship 2025",
    "isOnline": true
  },
  "message": "Alumni fetched"
}
```

### Errors

| Status | Reason |
| ------ | ------ |
| `401`  | Not authenticated |
| `404`  | User not found or not an alumni |

---

## `GET /api/alumni/me`

An alumni views how their own profile appears to students.

**Auth:** `requireAuth`

### Response `200`

Same shape as `GET /api/alumni/:id`.

### Errors

| Status | Reason |
| ------ | ------ |
| `401`  | Not authenticated |
| `403`  | Current user is not an alumni |
