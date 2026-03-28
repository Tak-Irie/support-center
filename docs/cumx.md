manaflow-ai/cmux ですね。このアプリ自体に通知機能が内蔵されているので、Claude Codeのhook機能と組み合わせるのが正攻法です。cmuxの公式ドキュメントにまさにその設定方法が載っています。Claude Codeの **hooks機能** と **`cmux notify` CLI** を組み合わせます。

## セットアップ手順

### 1. hookスクリプトを作成

```bash
mkdir -p ~/.claude/hooks
cat > ~/.claude/hooks/cmux-notify.sh << 'EOF'
#!/bin/bash
# cmux外で実行された場合はスキップ
[ -S /tmp/cmux.sock ] || exit 0

EVENT=$(cat)
EVENT_TYPE=$(echo "$EVENT" | jq -r '.hook_event_name // "unknown"')
TOOL=$(echo "$EVENT" | jq -r '.tool_name // ""')

case "$EVENT_TYPE" in
  "Stop")
    cmux notify --title "Claude Code" --body "Session complete"
    ;;
  "PostToolUse")
    [ "$TOOL" = "Task" ] && cmux notify --title "Claude Code" --body "Agent finished"
    ;;
esac
EOF
chmod +x ~/.claude/hooks/cmux-notify.sh
```

### 2. `~/.claude/settings.json` にhookを登録

```json
{
  "hooks": {
    "Stop": [
      {
        "matcher": "",
        "hooks": [
          {
            "type": "command",
            "command": "~/.claude/hooks/cmux-notify.sh"
          }
        ]
      }
    ],
    "Notification": [
      {
        "matcher": "",
        "hooks": [
          {
            "type": "command",
            "command": "~/.claude/hooks/cmux-notify.sh"
          }
        ]
      }
    ],
    "PostToolUse": [
      {
        "matcher": "Task",
        "hooks": [
          {
            "type": "command",
            "command": "~/.claude/hooks/cmux-notify.sh"
          }
        ]
      }
    ]
  }
}
```

既に `settings.json` に他の設定がある場合は、`hooks` キーをマージしてください。

### 3. Claude Codeを再起動

設定を反映するためにClaude Codeを再起動すれば完了です。

## 各イベントの役割

- **`Notification`** — Claude Codeが入力待ちや許可待ちになったとき（これが一番欲しいやつ）
- **`Stop`** — セッションが完了したとき
- **`PostToolUse` (matcher: "Task")** — サブエージェントが終了したとき

## 通知が来ない場合のチェックポイント

1. **macOSのシステム設定 → 通知 → cmux** が「通知を許可」になっているか確認
2. `cmux notify --title "test" --body "hello"` をターミナルで直接実行して通知が来るか確認
3. `/tmp/cmux.sock` が存在するか確認（cmuxアプリが起動していれば存在するはず）
4. `jq` がインストールされているか確認（`brew install jq`）
