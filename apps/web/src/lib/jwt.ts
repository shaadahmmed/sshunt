import { createServerFn } from "@tanstack/react-start";
import { jwtVerify, SignJWT } from "jose";
import { env } from "#/env";

export const createToken = createServerFn()
	.inputValidator((object: Record<string, string>) => object)
	.handler(async ({ data }) => {
		const secret = new TextEncoder().encode(env.JWT_SECRET);
		return await new SignJWT(data)
			.setProtectedHeader({ alg: "HS256" })
			.setExpirationTime("15m")
			.sign(secret);
	});

export const verifyToken = createServerFn()
	.inputValidator((token: string) => token)
	.handler(async ({ data }) => {
		const secret = new TextEncoder().encode(env.JWT_SECRET);
		const { payload } = await jwtVerify(data, secret);
		return payload as Record<string, string>;
	});
