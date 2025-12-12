# Chrome拡張機能のパッケージ化と配布

## 📦 開発版のインストール（推奨）

### ステップ1: ビルド

```bash
cd /Users/sasamoto/development/next-js-chrome-extension-starterkit
npm run build:extension
```

### ステップ2: Chromeに読み込み

1. Chromeで `chrome://extensions/` を開く
2. 右上の「デベロッパーモード」を**ON**にする
3. 「パッケージ化されていない拡張機能を読み込む」をクリック
4. 以下のフォルダを選択:
   ```
   /Users/sasamoto/development/next-js-chrome-extension-starterkit/extensions/dist
   ```

✅ これで拡張機能が使えるようになります！

---

## 🎁 .crxファイルとしてパッケージ化（配布用）

### パッケージ化する理由

- 他の人に配布したい
- Chrome ウェブストアに公開したい
- バージョン管理したい

### ステップ1: パッケージ化

1. `chrome://extensions/` を開く
2. 右上の「パッケージ化」ボタンをクリック
3. 以下の情報を入力:

#### 拡張機能のルート ディレクトリ
```
/Users/sasamoto/development/next-js-chrome-extension-starterkit/extensions/dist
```

#### 秘密鍵ファイル（省略可能）
- **初回**: 空欄のまま
- **更新版**: 前回生成された`.pem`ファイルを指定

4. 「拡張機能をパッケージ化」をクリック

### ステップ2: 生成されるファイル

```
extensions/
├── dist.crx       # 配布用の拡張機能ファイル
└── dist.pem       # 秘密鍵（重要！）
```

⚠️ **重要**: `.pem`ファイルは**絶対に失くさないでください**！
- 更新版をリリースする際に必要
- Gitにはコミットしない（`.gitignore`に追加）

### ステップ3: .crxファイルのインストール

#### 方法A: ドラッグ&ドロップ
1. `chrome://extensions/` を開く
2. `dist.crx`ファイルをドラッグ&ドロップ

#### 方法B: コマンドラインから
```bash
# Macの場合
open -a "Google Chrome" extensions/dist.crx
```

---

## 🌐 Chrome ウェブストアに公開

### 準備

1. **Google アカウント**が必要
2. **開発者登録料**: $5（一度のみ）
3. **プライバシーポリシー**の準備（必須）

### 公開手順

1. [Chrome ウェブストア デベロッパー ダッシュボード](https://chrome.google.com/webstore/devconsole)にアクセス

2. 「新しいアイテム」をクリック

3. `.zip`ファイルをアップロード:
   ```bash
   cd extensions/dist
   zip -r valuebooks-checker.zip *
   ```

4. 必要な情報を入力:
   - アプリ名
   - 説明
   - スクリーンショット（1280x800 または 640x400）
   - カテゴリ
   - プライバシーポリシー

5. 審査を申請（通常1〜3日）

---

## 🔒 .pemファイルの管理

### 安全な保管方法

```bash
# 専用ディレクトリに移動
mkdir -p ~/.chrome-extension-keys
mv extensions/dist.pem ~/.chrome-extension-keys/valuebooks-checker.pem
chmod 600 ~/.chrome-extension-keys/valuebooks-checker.pem
```

### .gitignoreに追加

```bash
echo "*.pem" >> .gitignore
echo "*.crx" >> .gitignore
```

---

## 🔄 更新版のリリース

### 1. バージョンを更新

`extensions/manifest.json`:
```json
{
  "version": "1.0.4"  // 増やす
}
```

### 2. ビルド

```bash
npm run build:extension
```

### 3. パッケージ化

- `chrome://extensions/` → 「パッケージ化」
- **秘密鍵ファイル**に前回の`.pem`を指定
- 同じ秘密鍵を使うことで、既存ユーザーに自動更新が配信されます

---

## 📋 チェックリスト

### 初回リリース前
- [ ] すべての機能が動作することを確認
- [ ] セキュリティチェック完了
- [ ] プライバシーポリシーを作成
- [ ] スクリーンショットを準備
- [ ] README.mdを完成させる

### パッケージ化時
- [ ] `manifest.json`のバージョンを更新
- [ ] ビルドを実行（`npm run build:extension`）
- [ ] `.pem`ファイルを安全に保管
- [ ] `.gitignore`に`.pem`と`.crx`を追加

### 更新版リリース時
- [ ] バージョン番号を増やす
- [ ] 変更履歴を記録
- [ ] 前回の`.pem`ファイルを使用
- [ ] テストユーザーで動作確認

---

## ⚠️ トラブルシューティング

### エラー: "Package is invalid"

**原因**: `manifest.json`の設定が不正

**解決策**:
```bash
# manifest.jsonを確認
cat extensions/dist/manifest.json | jq .
```

### エラー: "Could not load private key file"

**原因**: `.pem`ファイルのパスが間違っている

**解決策**: 正しいパスを指定するか、空欄にして新規生成

### 警告: "This extension is not listed in Chrome Web Store"

**原因**: ウェブストア外からインストール

**解決策**: 
- 開発中は無視してOK
- 配布する場合はウェブストアに公開

---

## 📚 参考リンク

- [Chrome拡張機能の公開 - 公式ドキュメント](https://developer.chrome.com/docs/webstore/publish/)
- [Chrome ウェブストア デベロッパー ダッシュボード](https://chrome.google.com/webstore/devconsole)
- [拡張機能のパッケージ化](https://developer.chrome.com/docs/extensions/mv3/linux_hosting/)

---

**現在のバージョン**: 1.0.3  
**最終更新**: 2024年12月12日

