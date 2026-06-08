# Agency Onboarding API

Base path: `/api/agency-onboarding`

Multi-step setup for agencies. Steps: info (creates org + agency row) → details → complete.
On completion the agency enters `pending` status and awaits admin approval.

**Auth (all routes):** `requireAuth`

> Full flow documentation: [`docs/agency.md`](../agency.md)

---

## `GET /api/agency-onboarding/status`

Return the current onboarding state for the authenticated user.

### Response `200`

```json
{
  "data": { "onboarding": true, "currentStep": 1 },
  "message": "Agency onboarding status fetched"
}
```

`currentStep`: `0` = not started, `1` = info saved, `2` = details saved.

### Errors

| Status | Reason            |
| ------ | ----------------- |
| `401`  | Not authenticated |

---

## `POST /api/agency-onboarding/info`

Save step 1 — basic agency information. Creates the better-auth `organization` and `agencies`
rows in a transaction. Idempotent — safe to resubmit.

### Request Body

```json
{
  "agencyName": "Global Scholars Agency",
  "agencyDescription": "A full-service scholarship consultancy.",
  "agencyPhone": "+8801712345678",
  "agencyAddress": "123 Education Lane, Dhaka",
  "agencyRegistrationNumber": "REG-2024-001",
  "contactPersonName": "Sarah Ahmed",
  "contactPersonPosition": "Director",
  "agencyWebsite": "https://globalscholars.com",
  "agencyType": "consultancy",
  "foundedYear": 2015
}
```

`agencyWebsite` and `agencyType` are optional. `foundedYear` must be between `1800` and the
current year.

### Response `200`

```json
{ "data": { "currentStep": 1 }, "message": "Agency info saved" }
```

### Errors

| Status | Reason            |
| ------ | ----------------- |
| `400`  | Validation failed |
| `401`  | Not authenticated |

---

## `POST /api/agency-onboarding/details`

Save step 2 — bio and license number. Requires step 1 to be completed first.

### Request Body

```json
{
  "bio": "We have helped over 5,000 students secure scholarships since 2015.",
  "licenseNumber": "LIC-BD-2024-009"
}
```

Both fields are optional.

### Response `200`

```json
{ "data": { "currentStep": 2 }, "message": "Agency details saved" }
```

### Errors

| Status | Reason                             |
| ------ | ---------------------------------- |
| `400`  | Info step not yet completed        |
| `401`  | Not authenticated                  |

---

## `POST /api/agency-onboarding/complete`

Finalize onboarding. Sets `onboarding: false` on the user record. The agency record
stays in `pending` status until a platform admin approves it.

### Response `200`

```json
{ "data": { "onboarding": false }, "message": "Onboarding complete" }
```

### Errors

| Status | Reason            |
| ------ | ----------------- |
| `401`  | Not authenticated |
