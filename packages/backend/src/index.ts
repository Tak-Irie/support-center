import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { askRoute } from "./routes/ask.js";

const app = new Hono();

// ヘルスチェック
app.get("/api/health", (c) => c.json({ status: "ok" }));

// Q&A エンドポイント
app.route("/api", askRoute);

const port = Number(process.env.PORT) || 8080;

serve({ fetch: app.fetch, port }, (info) => {
	console.log(`Server running on http://localhost:${info.port}`);
});

export { app };
