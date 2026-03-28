# Support Center 実装計画書

## 1. 概要

### 目的

サポートスタッフが顧客からの Google Cloud の質問に回答する際の支援ツール。
Google Cloud Developer Knowledge MCP を通じて公式ドキュメントを検索し、Vertex AI 上の Claude（マルチエージェント構成）で回答を生成する Web アプリケーション。

### 対象ユーザー

社内サポートスタッフ（Google Workspace アカウント保持者）

---

## 2. 技術スタック

| カテゴリ       | 技術                                                   |
| -------------- | ------------------------------------------------------ |
| 言語           | TypeScript（フロントエンド・バックエンド共通）         |
| フロントエンド | React + Vite + CSS Modules                             |
| バックエンド   | Hono（Node.js）                                        |
| LLM            | Vertex AI 経由の Claude（マルチモデル構成）            |
| MCP            | Google Cloud Developer Knowledge MCP（HTTP transport） |
| 認証           | Identity-Aware Proxy（IAP）                            |
| インフラ       | Cloud Run / Terraform                                  |
| リージョン     | asia-northeast1（東京）                                |
| モノレポ管理   | pnpm workspaces                                        |
| テスト         | Vitest                                                 |
| リンター       | Biome                                                  |

---

## 3. アーキテクチャ

### 全体構成

```
[ブラウザ] → [IAP] → [Cloud Run (Hono)]
                            ├── /api/ask → Agent Orchestrator
                            │                   ↓
                            │   [Orchestrator Agent] (sonnet - 判断・タスク分割)
                            │         ↓
                            │   ┌─ [Doc Search Agent] (haiku - 高速) → MCP search/get
                            │   ├─ [Code Example Agent] (haiku - 高速) → MCP search/get
                            │   └─ [Pricing Agent] (haiku - 高速) → MCP search/get
                            │         ↓ (並列実行、結果統合)
                            │   [Synthesizer Agent] (opus - 高品質回答)
                            │         ↓
                            │       レスポンス
                            └── /* → 静的ファイル（React）
```

フロントエンドとバックエンドを同一 Cloud Run サービスで配信する（CORS 不要、インフラ簡素化）。

### エージェント設計

| Agent        | 役割                                       | モデル            | 選定理由                                         |
| ------------ | ------------------------------------------ | ----------------- | ------------------------------------------------ |
| Orchestrator | 質問を分析し、必要なタスクを判断・分割     | claude-sonnet-4-6 | 判断力が必要だが高速性も重要                     |
| Doc Search   | GCPドキュメントをMCP経由で検索             | claude-haiku-4-5  | 検索クエリ生成は軽量タスク、並列実行でコスト重視 |
| Code Example | サンプルコード・設定例を検索               | claude-haiku-4-5  | 同上                                             |
| Pricing      | 料金・クォータ情報を検索                   | claude-haiku-4-5  | 同上                                             |
| Synthesizer  | 全エージェントの結果を統合し最終回答を生成 | claude-opus-4-6   | 正確で包括的な回答には最高品質のモデル           |

**エージェントの動的選択**: Orchestrator が質問内容に応じて必要なエージェントだけを起動する。
例えば料金の質問でなければ Pricing Agent は起動しない。

### 処理フロー

```
1. ユーザーが質問を入力
2. POST /api/ask → Orchestrator Agent が質問を分析
3. Orchestrator が必要なタスクを決定（例: doc-search + code-example）
4. Runner が選ばれたエージェントを Promise.all で並列実行
5. 各検索エージェントが MCP 経由でドキュメントを取得
6. Synthesizer Agent が全結果を統合し、ソース引用付きで回答を生成
7. フロントエンドに回答 + ソースリンクを返却
```

---

## 4. ディレクトリ構成

```
support-center/
├── package.json                    # ルート設定（pnpm workspace）
├── pnpm-workspace.yaml
├── biome.json                      # Lint / Format 設定
├── tsconfig.base.json              # 共有 TypeScript 設定
├── .gitignore
├── .env.example                    # 環境変数テンプレート
├── docs/
│   └── implementation-plan.md      # 本ドキュメント
│
├─��� packages/
│   ├── shared/                     # フロントエンド・バックエンド共有
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── src/
│   │       └── types.ts            # AskRequest, AskResponse, Source 等
│   │
│   ├── frontend/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── vite.config.ts
│   │   ├── index.html
│   │   └── src/
│   │       ├── main.tsx
│   │       ├── App.tsx
│   │       ├── index.css
│   │       ├── components/
│   │       │   ├── ChatView.tsx         # メインチャットコンテナ
│   │       │   ├── MessageBubble.tsx     # メッセージ表示
│   │       │   ├── SourceLinks.tsx       # ドキュメントソースリンク
│   │       │   ├── QuestionInput.tsx     # 質問入力欄
│   │       │   └── LoadingIndicator.tsx
│   │       ├── hooks/
│   │       │   └── useChat.ts           # Q&A状態管理 + API呼び出し
│   │       └── lib/
│   │           └── api.ts               # バックエンドAPI呼び出し
│   │
│   └── backend/
│       ├── package.json
│       ├── tsconfig.json
│       ├── Dockerfile
│       └── src/
│           ├── index.ts                 # Hono サーバー起動
│           ├── routes/
│           │   └── ask.ts               # POST /api/ask
│           ├── services/
│           │   ├── mcp-client.ts        # MCP HTTP Streamable クライアント
│           │   └── llm.ts               # Vertex AI Claude ファクトリ
│           └── agents/
│               ├── types.ts             # Agent 共通インターフェース
│               ├── orchestrator.ts      # 質問分析・タスク分割
│               ├── doc-search.ts        # GCP ドキュメント検索
│               ├── code-example.ts      # サンプルコード検索
│               ├── pricing.ts           # 料金情報検索
│               ├── synthesizer.ts       # 結果統合・最終回答生成
│               └── runner.ts            # エージェント並列実行エンジン
│
└── infra/                              # Terraform
    ├── main.tf
    ├── variables.tf
    ├── outputs.tf
    ├── providers.tf
    ├── backend.tf                      # GCS リモートステート
    ├── terraform.tfvars.example
    └── modules/
        ├── cloud-run/
        │   ├── main.tf
        │   ├── variables.tf
        │   └── outputs.tf
        ├── artifact-registry/
        │   ├── main.tf
        │   ├── variables.tf
        │   └── outputs.tf
        └── iam/
            ├── main.tf
            ├── variables.tf
            └── outputs.tf
```

---

## 5. 実装フェーズ

### Phase 1: プロジェクト基盤

| #   | タスク            | 詳細                                                                          |
| --- | ----------------- | ----------------------------------------------------------------------------- |
| 1   | モノレポ初期化    | package.json, pnpm-workspace.yaml, tsconfig.base.json, biome.json, .gitignore |
| 2   | shared パッケージ | 共有型定義（AskRequest, AskResponse, Source, AgentTask 等）                   |
| 3   | git init          | 初回コミット                                                                  |

### Phase 2: バックエンド基盤

| #   | タスク            | 詳細                                                                                              |
| --- | ----------------- | ------------------------------------------------------------------------------------------------- |
| 4   | Hono サーバー骨格 | `packages/backend/src/index.ts` — サーバー起動、ルーティング設定                                  |
| 5   | MCP クライアント  | HTTP Streamable transport（JSON-RPC 2.0）、セッション管理、`searchDocuments()` / `getDocuments()` |
| 6   | LLM サービス      | `AnthropicVertex` ファクトリ、モデル選択（haiku / sonnet / opus）                                 |

#### MCP クライアント技術詳細

- エンドポイント: `https://developerknowledge.googleapis.com/mcp`
- プロトコル: JSON-RPC 2.0 over HTTP POST
- フロー: Initialize → `Mcp-Session-Id` 取得 → `tools/call` で `search_documents` / `get_documents`
- セッションをモジュールレベルでキャッシュ、期限切れ時に再初期化
- 認証: API Key（開発）/ サービスアカウント（本番）

#### LLM サービス技術詳細

- `@anthropic-ai/sdk` の `AnthropicVertex` クラスを使用
- `project_id` と `region` で設定、サービスアカウント認証
- モデル ID:
  - haiku: `claude-haiku-4-5-20251001`
  - sonnet: `claude-sonnet-4-6-20250514`
  - opus: `claude-opus-4-6-20250514`

### Phase 3: エージェント実装

| #   | タスク               | 詳細                                                                     |
| --- | -------------------- | ------------------------------------------------------------------------ |
| 7   | 共通インターフェース | `Agent` インターフェース、`AgentTask` / `AgentResult` 型定義             |
| 8   | Orchestrator Agent   | 質問分析、必要エージェント判断、タスク生成（sonnet）                     |
| 9   | 検索エージェント群   | Doc Search / Code Example / Pricing — MCP 検索 + 結果構造化（haiku）     |
| 10  | 並列実行エンジン     | `Promise.all` による並列実行、タイムアウト管理（個別: 15秒、全体: 30秒） |
| 11  | Synthesizer Agent    | 全結果統合、ソース引用付き回答生成（opus）                               |
| 12  | /api/ask ルート      | 質問 → Orchestrator → 並列実行 → Synthesizer → レスポンス                |

### Phase 4: フロントエンド

| #   | タスク                    | 詳細                                                                                  |
| --- | ------------------------- | ------------------------------------------------------------------------------------- |
| 13  | Vite + React セットアップ | プロジェクト初期化、CSS Modules                                                          |
| 14  | チャット UI 実装          | useChat フック、ChatView, MessageBubble, QuestionInput, SourceLinks, LoadingIndicator |

#### UI 構成

- シングルページ、フルハイトのチャットカラム
- 上部: メッセージスクロール領域
- 下部: 固定入力欄
- サイドバー・ナビゲーション・設定画面なし

### Phase 5: Docker + デプロイ

| #   | タスク       | 詳細                                                                 |
| --- | ------------ | -------------------------------------------------------------------- |
| 15  | Dockerfile   | マルチステージビルド（フロントエンド → バックエンド → 統合イメージ） |
| 16  | CI           | GitHub Actions で typecheck + lint + test を実行                     |
| 17  | Terraform    | IAM / Artifact Registry / Cloud Run + Secret Manager / IAP           |
| 18  | 初回デプロイ | イメージビルド → プッシュ → Cloud Run デプロイ → IAP 設定確認        |

---

## 6. テスト・コンパイル

### TypeScript コンパイル

| コマンド                       | 内容                                       |
| ------------------------------ | ------------------------------------------ |
| `pnpm -r typecheck`            | 全パッケージの型チェック（`tsc --noEmit`） |
| `pnpm --filter backend build`  | バックエンドビルド（tsc）                  |
| `pnpm --filter frontend build` | フロントエンドビルド（Vite）               |

### テスト

**フレームワーク**: Vitest

**方針**:
- 単体テストは書かない。個々の関数の正しさは TypeScript の型定義で担保する
- 結合テストを厚く書く。コンポーネント間の繋ぎ目を検証する
- テストファースト: 実装前に期待する振る舞いをテストとして定義する
- 外部サービス（MCP、Vertex AI）はモックする。モックレスポンスは実際の API レスポンスから取得した fixtures を使用する
- E2E テストは MVP 対象外

#### 結合テスト

| テストファイル                                  | 結合点                                              |
| ----------------------------------------------- | --------------------------------------------------- |
| `backend/src/__tests__/pipeline.test.ts`        | POST /api/ask → Orchestrator → Runner → Synthesizer |
| `backend/src/__tests__/mcp-integration.test.ts` | Runner → MCP Client（レスポンス受け渡し）           |
| `backend/src/__tests__/llm-integration.test.ts` | Runner → LLM Service（呼び出しと結果構造化）        |
| `frontend/src/__tests__/api.test.ts`            | Frontend → POST /api/ask（型整合）                  |

#### fixtures

- 配置: `packages/backend/src/__tests__/fixtures/`
- 実際の API レスポンスから取得した JSON ファイルを使用
- 型は `@support-center/shared` の型定義と一致させる

| コマンド                      | 内容               |
| ----------------------------- | ------------------ |
| `pnpm -r test`                | 全テスト実行       |
| `pnpm --filter backend test`  | バックエンドのみ   |
| `pnpm --filter frontend test` | フロントエンドのみ |

### Lint / Format

| コマンド                     | 内容                   |
| ---------------------------- | ---------------------- |
| `pnpm biome check .`         | lint + format チェック |
| `pnpm biome check --write .` | 自動修正               |

---

## 7. インフラ構成（Terraform）

### リソース一覧

| リソース          | 用途                                          |
| ----------------- | --------------------------------------------- |
| Service Account   | Cloud Run 用（MCP / Vertex AI アクセス権限）  |
| Artifact Registry | Docker イメージリポジトリ                     |
| Cloud Run v2      | アプリケーション実行（フロント + バック統合） |
| Secret Manager    | MCP API Key / その他シークレット              |
| IAP               | Google Workspace アカウントによるアクセス制御 |

### Cloud Run 設定

| 項目          | 値                        |
| ------------- | ------------------------- |
| リージョン    | asia-northeast1           |
| Min instances | 0（スケールトゥゼロ）     |
| Max instances | 2（社内チーム向けで十分） |
| Memory        | 512Mi                     |
| CPU           | 1                         |
| タイムアウト  | 60秒                      |

### 認証

- IAP でアクセス制御（アプリ側の認証コードは不要）
- Cloud Run Ingress はロードバランサーからのみ許可
- API キーは Secret Manager に格納、Cloud Run 環境変数として参照

---

## 8. MVP 対象外（将来対応）

- 会話履歴 / マルチターンチャット（現在は各質問が独立）
- ストリーミングレスポンス
- ユーザープロフィール / ロール管理
- 分析 / 利用状況トラッキング
- CD パイプライン（手動デプロイで運用開始、CI は MVP に含む）
- フロントエンド専用 CDN ホスティング
- レート制限（IAP + 小規模チームのため不要）

---

## 9. 検証方法

1. **ローカル開発**: `pnpm dev` → ブラウザでチャット UI 表示確認
2. **E2E 手動テスト**: Google Cloud の質問入力 → MCP 検索 → Claude 回答 → ソースリンク付き表示
3. **Docker**: `docker build` + `docker run` → ローカルで動作確認
4. **本番**: `terraform apply` → Cloud Run デプロイ → IAP 経由でアクセス確認
