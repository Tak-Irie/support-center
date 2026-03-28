import type { AskRequest, AskResponse } from "@support-center/shared";
import { Hono } from "hono";

const askRoute = new Hono();

askRoute.post("/ask", async (c) => {
	const body = await c.req.json<AskRequest>();

	if (!body.question || typeof body.question !== "string") {
		return c.json({ error: "question is required" }, 400);
	}

	// Phase 3 で Orchestrator → Runner → Synthesizer のパイプラインを実装
	const response: AskResponse = {
		answer: "この機能は現在開発中です。",
		sources: [],
	};

	return c.json(response);
});

export { askRoute };
