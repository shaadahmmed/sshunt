import { createServer } from "node:http";
import os from "node:os";
import "@/jobs/email.worker";
import "@/jobs/notification.worker";
import "@/jobs/scraper.worker";
import { logger } from "@/lib/logger";
import { initSocketIO } from "@/sockets";
import app from "./app.js";

function getLocalIPs(): string[] {
	const interfaces = os.networkInterfaces();
	const ips: string[] = [];

	for (const iface of Object.values(interfaces)) {
		if (!iface) continue;
		for (const config of iface) {
			if (config.family === "IPv4" && !config.internal) {
				ips.push(config.address);
			}
		}
	}

	return ips;
}

const httpServer = createServer(app);
initSocketIO(httpServer);

httpServer.listen(3000, "0.0.0.0", () => {
	const ips = getLocalIPs();
	const hosts = ["http://localhost:3000", ...ips.map((ip) => `http://${ip}:3000`)];
	logger.info({ hosts }, "Server is running on port 3000");
});
