---
name: test
description: テスト方針に従ってテストを作成・実行する
user_invocable: true
---

プロジェクトのテスト方針に従い、テストを作成・実行せよ。

## テスト方針

### 単体テスト — 型定義で担保

- 個々の関数やクラスの正しさは TypeScript の型定義で保証する
- 単体テストのコードは原則書かない

### 結合テスト — 厳密に記述

コンポーネント間の繋ぎ目を検証する結合テストを厚く書く。

#### テスト対象の結合点

| 結合点 | 検証内容 |
| --- | --- |
| `POST /api/ask` → Orchestrator → Runner → Synthesizer | エージェントパイプライン全体の流れ |
| Runner → MCP Client | MCP レスポンスの受け渡し |
| Runner → LLM Service | Vertex AI の呼び出しと結果の構造化 |
| Frontend → `POST /api/ask` | リクエスト/レスポンスの型整合 |

### 外部サービスのモック

MCP と Vertex AI はモックする。ただし以下のルールを守る:

1. **fixtures を使う** — モックレスポンスは実際の API レスポンスから取得した JSON ファイルを使用する。手書きのダミーデータは使わない
2. **型で乖離を検知する** — モックの型は `@support-center/shared` の型定義と一致させる
3. **fixtures の配置** — `packages/backend/src/__tests__/fixtures/` に配置する

### テストフレームワーク

- Vitest を使用
- テストファイルは `__tests__/` ディレクトリに配置

### テストの書き方

1. 機能の実装前に、期待する振る舞いを結合テストとして定義する（テストファースト）
2. テストが通るように実装する
3. コミット時にはすべてのテストが通ることを保証する

### 実行コマンド

```bash
pnpm -r test              # 全テスト実行
pnpm --filter backend test  # バックエンドのみ
pnpm --filter frontend test # フロントエンドのみ
```
