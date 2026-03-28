---
name: code-style
description: コード規約。命名、モジュール設計、エラーハンドリング、コメントのルール
user_invocable: false
---

個々のコードの書き方に関する規約。

## 命名

| 対象 | 規約 | 例 |
| --- | --- | --- |
| ファイル名 | kebab-case | `mcp-client.ts`, `doc-search.ts` |
| 型・インターフェース | PascalCase | `AskRequest`, `McpClient` |
| 関数・変数 | camelCase | `createMcpClient`, `sessionId` |
| 定数 | UPPER_SNAKE_CASE | `DEFAULT_MAX_TOKENS`, `MODEL_MAP` |

## モジュール設計

- **ファクトリ関数パターン**を標準とする（`createXxx` で依存を注入、インターフェースを返す）
- 1 ファイル 1 責務。ファイル名がモジュールの役割を表す
- 外部依存（MCP, LLM）はインターフェース経由。直接 import しない（design スキルの依存方向ルールに従う）

## エラーハンドリング

- `routes/` 層で catch して HTTP レスポンスに変換する
- `agents/` / `services/` 層はエラーをそのまま throw する
- 独自エラークラスは必要になるまで作らない

## コメント

- コードで自明なことにコメントを書かない
- ファイル先頭のモジュール説明（JSDoc `/** */`）は書く
- TODO は `// TODO: Phase N で実装` の形式

## フォーマット・lint

- Biome で自動適用（インデント: タブ、import 自動整理）
- コミット前に `pnpm biome check .` を実行
