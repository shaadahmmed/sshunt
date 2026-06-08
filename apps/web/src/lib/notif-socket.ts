import { io } from "socket.io-client";
import { env } from "#/env";

export const notifSocket = io(`${env.VITE_APP_BASE_URL}/notifications`, {
	withCredentials: true,
	autoConnect: false,
});
