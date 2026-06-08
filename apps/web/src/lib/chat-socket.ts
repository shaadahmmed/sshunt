import { io } from "socket.io-client";
import { env } from "#/env";

export const chatSocket = io(`${env.VITE_APP_BASE_URL}/chat`, {
	withCredentials: true,
	autoConnect: false,
});
