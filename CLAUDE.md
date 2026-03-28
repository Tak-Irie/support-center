# Support Center

GCP サポートスタッフ向け Q&A Web アプリケーション。

## プロジェクト構成

- `docs/implementation-plan.md` — 実装計画書（承認済み）
- `packages/shared/` — フロントエンド・バックエンド共有の型定義
- `packages/frontend/` — React + Vite + CSS Modules
- `packages/backend/` — Hono + マルチエージェント + MCP クライアント
- `infra/` — Terraform（Cloud Run, IAP, etc.）

## 技術スタック

- TypeScript, pnpm workspaces（モノレポ）
- React + Vite + CSS Modules（フロントエンド）
- Hono on Node.js（バックエンド）
- Vertex AI 経由 Claude（マルチモデル: haiku/sonnet/opus）
- Google Cloud Developer Knowledge MCP
- Vitest（テスト）, Biome（lint/format）
- Cloud Run + Terraform + IAP（インフラ）

## コマンド

```bash
pnpm install              # 依存インストール
pnpm -r typecheck         # 全パッケージ型チェック
pnpm -r test              # 全テスト実行
pnpm --filter backend dev  # バックエンド開発サーバー
pnpm --filter frontend dev # フロントエンド開発サーバー
pnpm biome check .         # lint + format チェック
```

## 方針

- CSS は CSS Modules を使用（Tailwind 不使用）
- 外部サービス（MCP, Vertex AI）はテストではモック
- エージェントはタスクに応じて適切なモデルを選択（haiku: 検索, sonnet: 判断, opus: 回答生成）
- 各 Phase の実装は「設計 → レビュー → 実装」フローで進める（`.claude/skills/implement.md`）
