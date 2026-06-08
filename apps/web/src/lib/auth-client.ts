import {
	adminClient,
	inferAdditionalFields,
	organizationClient,
	usernameClient,
} from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { env } from "#/env";

export const authClient = createAuthClient({
	baseURL: env.VITE_APP_BASE_URL,
	sessionOptions: {},
	plugins: [
		usernameClient(),
		adminClient(),
		organizationClient(),
		inferAdditionalFields({
			user: {
				onboarding: {
					type: "boolean",
					defaultValue: true,
				},
				bio: {
					type: "string",
				},
				dateOfBirth: {
					type: "string",
				},
				gender: {
					type: "string",
				},
				nationality: {
					type: "string",
				},
			},
		}),
	],
});
