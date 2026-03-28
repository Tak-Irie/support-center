---
name: commit
description: Conventional Commits に従ってコミットを作成する
user_invocable: true
---

Conventional Commits 規約に従い、変更をコミットせよ。

## フォーマット

```
<type>(<scope>): <description>
```

## type

| type       | 用途                   |
| ---------- | ---------------------- |
| `feat`     | 新機能                 |
| `fix`      | バグ修正               |
| `refactor` | リファクタリング       |
| `test`     | テスト追加・修正       |
| `docs`     | ドキュメント           |
| `chore`    | ビルド設定、依存関係等 |

## scope

`shared`, `backend`, `frontend`, `infra`（ルート設定は scope 省略）

## ルール

- コミット粒度はできるだけ小さく、1つの意味単位で1コミット
- メッセージは英語
- 各コミット時点で型チェック・テストが通る状態を維持する
- コミット前に `pnpm -r typecheck` と `pnpm biome check .` を実行し、通ることを確認する（テストが存在する場合は `pnpm -r test` も実行する）
- 検証が通らない場合はコミットせず、問題を修正してから再試行する

## 手順

1. `git status` と `git diff` で変更内容を確認する
2. 変更を意味単位で分割し、適切な type と scope を判断する
3. 型チェック・lint を実行して通ることを確認する
4. ステージングしてコミットする（HEREDOC 形式でメッセージを渡す）

## 例

```
chore: initialize monorepo
feat(shared): add shared type definitions
feat(backend): add Hono server skeleton
test(backend): add MCP client tests
fix(frontend): fix input focus on submit
```
