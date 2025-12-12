#!/bin/bash

# GitHubリポジトリを作成してpushするスクリプト
# 実行後、このスクリプト自体は削除されます

set -e

REPO_NAME="chrome-valuebooks-extension"
GITHUB_USER="sasasasa1124"
DESCRIPTION="Amazonの商品ページでバリューブックスの在庫を表示するChrome拡張機能"

echo "🚀 GitHubリポジトリを作成します..."
echo "リポジトリ名: ${REPO_NAME}"
echo "ユーザー名: ${GITHUB_USER}"
echo ""

# GitHubトークンの確認
if [ -z "$GITHUB_TOKEN" ]; then
    echo "❌ エラー: GITHUB_TOKEN環境変数が設定されていません"
    echo ""
    echo "GitHubの個人アクセストークンを設定してください："
    echo "export GITHUB_TOKEN=your_token_here"
    echo ""
    echo "トークンの作成方法："
    echo "1. https://github.com/settings/tokens にアクセス"
    echo "2. 'Generate new token (classic)' をクリック"
    echo "3. 'repo' スコープを選択"
    echo "4. トークンを生成してコピー"
    exit 1
fi

# GitHub APIでリポジトリを作成
echo "📦 GitHubリポジトリを作成中..."
RESPONSE=$(curl -s -w "\n%{http_code}" -X POST \
    -H "Authorization: token ${GITHUB_TOKEN}" \
    -H "Accept: application/vnd.github.v3+json" \
    https://api.github.com/user/repos \
    -d "{
        \"name\": \"${REPO_NAME}\",
        \"description\": \"${DESCRIPTION}\",
        \"private\": false,
        \"auto_init\": false
    }")

HTTP_CODE=$(echo "$RESPONSE" | tail -n 1)
BODY=$(echo "$RESPONSE" | sed '$d')

if [ "$HTTP_CODE" = "201" ]; then
    echo "✅ リポジトリが作成されました！"
elif [ "$HTTP_CODE" = "422" ]; then
    echo "⚠️  リポジトリは既に存在しています。続行します..."
else
    echo "❌ エラー: リポジトリの作成に失敗しました (HTTP ${HTTP_CODE})"
    echo "$BODY"
    exit 1
fi

# Git設定
echo ""
echo "📝 変更をコミット中..."

# 変更をステージング
git add .

# コミット
if git diff --cached --quiet; then
    echo "ℹ️  コミットする変更がありません"
else
    git commit -m "Update: バリューブックス在庫チェッカーに名称変更"
fi

# 現在のremoteを削除
echo ""
echo "🔗 Remoteを設定中..."
git remote remove origin 2>/dev/null || true

# 新しいremoteを追加
git remote add origin "https://github.com/${GITHUB_USER}/${REPO_NAME}.git"

# Push
echo ""
echo "⬆️  GitHubにpush中..."
git push -u origin main

echo ""
echo "✅ 完了しました！"
echo ""
echo "リポジトリURL: https://github.com/${GITHUB_USER}/${REPO_NAME}"
echo ""

# このスクリプト自体を削除
echo "🧹 セットアップスクリプトを削除中..."
rm -- "$0"

echo "✨ すべて完了しました！"

