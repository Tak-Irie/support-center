import { describe, expect, it, vi } from "vitest";
import type { LlmService } from "../services/llm.js";
import llmResponse from "./fixtures/llm-response.json";

/**
 * LLM サービス結合テスト
 *
 * 結合点: LlmService → AnthropicVertex SDK → レスポンスのパース
 * Vertex AI API はモック、レスポンスは実際の API レスポンス形式の fixture を使用
 */

describe("LlmService", () => {
	it("chat でメッセージを送信し、テキスト結果を返す", async () => {
		const mockCreate = vi.fn().mockResolvedValue(llmResponse);

		const { createLlmService } = await import("../services/llm.js");
		const service: LlmService = createLlmService({
			client: { messages: { create: mockCreate } } as never,
		});

		const result = await service.chat({
			model: "haiku",
			system: "あなたは GCP サポートアシスタントです。",
			messages: [{ role: "user", content: "Cloud Storage のバケット作成方法" }],
		});

		expect(result).toContain("gcloud storage buckets create");
		expect(mockCreate).toHaveBeenCalledWith(
			expect.objectContaining({
				model: "claude-haiku-4-5-20251001",
				system: "あなたは GCP サポートアシスタントです。",
				messages: [
					{ role: "user", content: "Cloud Storage のバケット作成方法" },
				],
			}),
		);
	});

	it("モデル名を正しいモデル ID にマッピングする", async () => {
		const mockCreate = vi.fn().mockResolvedValue(llmResponse);

		const { createLlmService } = await import("../services/llm.js");
		const service: LlmService = createLlmService({
			client: { messages: { create: mockCreate } } as never,
		});

		// haiku
		await service.chat({
			model: "haiku",
			messages: [{ role: "user", content: "test" }],
		});
		expect(mockCreate).toHaveBeenLastCalledWith(
			expect.objectContaining({ model: "claude-haiku-4-5-20251001" }),
		);

		// sonnet
		await service.chat({
			model: "sonnet",
			messages: [{ role: "user", content: "test" }],
		});
		expect(mockCreate).toHaveBeenLastCalledWith(
			expect.objectContaining({ model: "claude-sonnet-4-6-20250514" }),
		);

		// opus
		await service.chat({
			model: "opus",
			messages: [{ role: "user", content: "test" }],
		});
		expect(mockCreate).toHaveBeenLastCalledWith(
			expect.objectContaining({ model: "claude-opus-4-6-20250514" }),
		);
	});

	it("max_tokens のデフォルト値が設定される", async () => {
		const mockCreate = vi.fn().mockResolvedValue(llmResponse);

		const { createLlmService } = await import("../services/llm.js");
		const service: LlmService = createLlmService({
			client: { messages: { create: mockCreate } } as never,
		});

		await service.chat({
			model: "haiku",
			messages: [{ role: "user", content: "test" }],
		});

		expect(mockCreate).toHaveBeenCalledWith(
			expect.objectContaining({ max_tokens: 4096 }),
		);
	});
});
