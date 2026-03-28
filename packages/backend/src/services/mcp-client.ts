/**
 * MCP (Model Context Protocol) クライアント
 *
 * Google Cloud Developer Knowledge MCP サーバーと HTTP Streamable transport で通信。
 * JSON-RPC 2.0 プロトコルで search_documents / get_document を呼び出す。
 */

export interface McpClient {
	searchDocuments(query: string): Promise<string>;
	getDocument(uri: string): Promise<string>;
}

export interface McpClientOptions {
	endpoint: string;
	apiKey: string;
	fetch?: typeof globalThis.fetch;
}

interface JsonRpcRequest {
	jsonrpc: "2.0";
	id: number;
	method: string;
	params?: Record<string, unknown>;
}

interface JsonRpcResponse {
	jsonrpc: "2.0";
	id: number;
	result?: {
		content?: Array<{ type: string; text: string }>;
		[key: string]: unknown;
	};
	error?: { code: number; message: string };
}

export function createMcpClient(options: McpClientOptions): McpClient {
	const fetchFn = options.fetch ?? globalThis.fetch;
	let sessionId: string | null = null;
	let requestId = 0;

	function nextId(): number {
		return ++requestId;
	}

	async function sendRequest(
		request: JsonRpcRequest,
	): Promise<JsonRpcResponse> {
		const headers: Record<string, string> = {
			"Content-Type": "application/json",
			"x-goog-api-key": options.apiKey,
		};
		if (sessionId) {
			headers["Mcp-Session-Id"] = sessionId;
		}

		const response = await fetchFn(options.endpoint, {
			method: "POST",
			headers,
			body: JSON.stringify(request),
		});

		// セッション ID を取得・更新
		const newSessionId = response.headers.get("Mcp-Session-Id");
		if (newSessionId) {
			sessionId = newSessionId;
		}

		const json = (await response.json()) as JsonRpcResponse;

		if (json.error) {
			throw new Error(`MCP error ${json.error.code}: ${json.error.message}`);
		}

		return json;
	}

	async function initialize(): Promise<void> {
		if (sessionId) return;

		await sendRequest({
			jsonrpc: "2.0",
			id: nextId(),
			method: "initialize",
			params: {
				protocolVersion: "2025-03-26",
				capabilities: {},
				clientInfo: { name: "support-center", version: "0.0.1" },
			},
		});
	}

	async function callTool(
		name: string,
		args: Record<string, unknown>,
	): Promise<string> {
		await initialize();

		const response = await sendRequest({
			jsonrpc: "2.0",
			id: nextId(),
			method: "tools/call",
			params: { name, arguments: args },
		});

		const contents = response.result?.content ?? [];
		return contents
			.filter((c) => c.type === "text")
			.map((c) => c.text)
			.join("\n");
	}

	return {
		async searchDocuments(query: string): Promise<string> {
			return callTool("search_documents", { query });
		},

		async getDocument(uri: string): Promise<string> {
			return callTool("get_document", { uri });
		},
	};
}
