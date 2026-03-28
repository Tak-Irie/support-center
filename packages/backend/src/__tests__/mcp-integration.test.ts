import { describe, expect, it, vi } from "vitest";
import type { McpClient } from "../services/mcp-client.js";
import mcpGetResponse from "./fixtures/mcp-get-response.json";
import mcpSearchResponse from "./fixtures/mcp-search-response.json";

/**
 * MCP クライアント結合テスト
 *
 * 結合点: McpClient → HTTP transport → JSON-RPC 2.0 レスポンスのパース
 * 外部通信はモック、レスポンスは実際の API レスポンス形式の fixture を使用
 */

// fetch をモックして MCP サーバーへの HTTP 通信を再現
function createMockFetch(responses: Record<string, unknown>) {
	return vi.fn(async (_url: string | URL | Request, options?: RequestInit) => {
		const body = JSON.parse(options?.body as string);
		const toolName = body.params?.name as string;

		// Initialize リクエスト
		if (body.method === "initialize") {
			return new Response(
				JSON.stringify({
					jsonrpc: "2.0",
					id: body.id,
					result: {
						protocolVersion: "2025-03-26",
						capabilities: {},
						serverInfo: { name: "devknowledge-mcp", version: "1.0.0" },
					},
				}),
				{
					status: 200,
					headers: { "Mcp-Session-Id": "test-session-123" },
				},
			);
		}

		// tools/call リクエスト
		if (body.method === "tools/call" && toolName in responses) {
			return new Response(JSON.stringify(responses[toolName]), {
				status: 200,
			});
		}

		return new Response(
			JSON.stringify({
				jsonrpc: "2.0",
				id: body.id,
				error: { code: -32601, message: "Method not found" },
			}),
			{ status: 200 },
		);
	});
}

describe("McpClient", () => {
	it("searchDocuments でドキュメントを検索し、テキスト結果を返す", async () => {
		const mockFetch = createMockFetch({
			search_documents: mcpSearchResponse,
		});

		const { createMcpClient } = await import("../services/mcp-client.js");
		const client: McpClient = createMcpClient({
			endpoint: "https://developerknowledge.googleapis.com/mcp",
			apiKey: "test-api-key",
			fetch: mockFetch,
		});

		const result = await client.searchDocuments("Cloud Storage overview");

		expect(result).toContain("Cloud Storage");
		expect(result).toContain("buckets");
		expect(mockFetch).toHaveBeenCalled();
	});

	it("getDocument でドキュメントを取得し、テキスト結果を返す", async () => {
		const mockFetch = createMockFetch({
			get_document: mcpGetResponse,
		});

		const { createMcpClient } = await import("../services/mcp-client.js");
		const client: McpClient = createMcpClient({
			endpoint: "https://developerknowledge.googleapis.com/mcp",
			apiKey: "test-api-key",
			fetch: mockFetch,
		});

		const result = await client.getDocument(
			"cloud.google.com/storage/docs/creating-buckets",
		);

		expect(result).toContain("gcloud storage buckets create");
		expect(mockFetch).toHaveBeenCalled();
	});

	it("セッション ID を初期化時に取得し、後続リクエストで再利用する", async () => {
		const mockFetch = createMockFetch({
			search_documents: mcpSearchResponse,
		});

		const { createMcpClient } = await import("../services/mcp-client.js");
		const client: McpClient = createMcpClient({
			endpoint: "https://developerknowledge.googleapis.com/mcp",
			apiKey: "test-api-key",
			fetch: mockFetch,
		});

		await client.searchDocuments("test query");

		// 2回目の呼び出し — initialize は呼ばれず、セッション ID が再利用される
		await client.searchDocuments("another query");

		const calls = mockFetch.mock.calls;
		const initCalls = calls.filter((call) => {
			const body = JSON.parse(call[1]?.body as string);
			return body.method === "initialize";
		});
		expect(initCalls).toHaveLength(1);
	});
});
