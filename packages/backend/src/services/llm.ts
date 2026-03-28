/**
 * LLM サービス
 *
 * Vertex AI 経由の Claude を呼び出すファクトリ。
 * モデル名（haiku/sonnet/opus）を実際のモデル ID にマッピングする。
 */

import type AnthropicVertex from "@anthropic-ai/sdk";

export interface LlmService {
  chat(params: ChatParams): Promise<string>;
}

export interface ChatParams {
  model: "haiku" | "sonnet" | "opus";
  system?: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  maxTokens?: number;
}

export interface LlmServiceOptions {
  client: AnthropicVertex;
}

const MODEL_MAP: Record<ChatParams["model"], string> = {
  haiku: "claude-haiku-4-5-20251001",
  sonnet: "claude-sonnet-4-6-20250514",
  opus: "claude-opus-4-6-20250514",
};

const DEFAULT_MAX_TOKENS = 4096;

export function createLlmService(options: LlmServiceOptions): LlmService {
  const { client } = options;

  return {
    async chat(params: ChatParams): Promise<string> {
      const response = await client.messages.create({
        model: MODEL_MAP[params.model],
        max_tokens: params.maxTokens ?? DEFAULT_MAX_TOKENS,
        system: params.system,
        messages: params.messages,
      });

      return response.content
        .filter((block) => block.type === "text")
        .map((block) => {
          if (block.type === "text") return block.text;
          return "";
        })
        .join("\n");
    },
  };
}
