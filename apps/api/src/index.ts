import { createExpressMiddleware } from "@trpc/server/adapters/express";
import express from "express";
import { appRouter } from "./routers/index";

const app = express();
const PORT = process.env.PORT ?? 3000;

app.use("/trpc", createExpressMiddleware({ router: appRouter }));

app.listen(PORT, () => {
	console.log(`API listening on http://localhost:${PORT}`);
});
