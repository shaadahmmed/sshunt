// TODO(Phase 1): point this Better Auth client at the API's auth endpoints
// (http://localhost:3000) once the API owns auth. Currently a placeholder only.
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();
