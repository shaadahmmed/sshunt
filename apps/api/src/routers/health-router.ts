import { z } from "zod";
import { publicProcedure, router } from "../lib/trpc";

export const healthRouter = router({
	ping: publicProcedure
		.output(z.object({ status: z.literal("ok") }))
		.query(() => ({ status: "ok" as const })),
});
