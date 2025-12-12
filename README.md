# バリューブックス価格チェッカー 📚

Amazonの商品ページで**バリューブックスの中古本価格を自動的に表示**するChrome拡張機能です。

## ✨ 主な機能

- 🔍 **自動検索**: Amazonページを開くだけで自動的にバリューブックスを検索
- 📖 **タイトル検索**: 書籍タイトルをメインに検索（関連書籍も表示）
- 🔢 **ISBN補完**: ISBNも検索して正確性を補強
- 💰 **価格表示**: 最安値、状態、在庫情報を一覧表示
- ⚡ **スマートな通信**: URL変更時のみ検索（無駄な通信を削減）
- 🎯 **ワンクリック**: 各商品の詳細ページへ直接アクセス

## 🛠️ 技術スタック

| 技術 | バージョン |
|------|-----------|
| Next.js | 16.0.8 |
| React | 19.0.0 |
| TypeScript | 5.7.2 |
| Chrome Extension | Manifest V3 |
| API | バリューブックス検索API |

## 📦 インストール方法

### ステップ1: リポジトリのクローンと依存関係のインストール

```bash
git clone <repository-url>
cd next-js-chrome-extension-starterkit
npm install
```

### ステップ2: 拡張機能のビルド

```bash
npm run build:extension
```

ビルドが成功すると、`extensions/dist` フォルダに拡張機能が生成されます。

### ステップ3: Chromeに読み込み

1. Chromeで `chrome://extensions/` を開く
2. 右上の「デベロッパーモード」を有効化
3. 「パッケージ化されていない拡張機能を読み込む」をクリック
4. `extensions/dist` フォルダを選択

✅ インストール完了！

## 🚀 使い方

### 基本的な使い方

1. **Amazonの書籍ページにアクセス**
   ```
   例: https://www.amazon.co.jp/dp/4894762447
   ```

2. **自動検索が実行される**
   - ページ読み込み完了後、自動的にバリューブックスを検索
   - タイトルとISBNの両方で検索

3. **結果が表示される**
   - 画面右側にオーバーレイが表示
   - 価格、状態、在庫情報が一覧表示

4. **商品ページへアクセス**
   - 「詳細を見る」をクリックしてバリューブックスへ
   - 新しいタブで開きます

### 💡 Tips

- **複数結果**: 最大5件の検索結果を表示
- **在庫表示**: 緑色のボーダー = 在庫あり、オレンジ = 在庫なし
- **閉じる**: 右上の「×」ボタンで非表示
- **再検索**: 異なる商品ページに移動すると自動的に検索

## 🔍 機能詳細

### 1. タイトル検索（メイン）

- Amazonの`#productTitle`から書籍タイトルを抽出
- 余計な情報（出版形式、日付）をクリーンアップ
- バリューブックスAPIで検索

**例:**
```
"日本語の文法 単行本 – 2005/5/1" 
↓ クリーンアップ
"日本語の文法"
```

### 2. ISBN検索（補完）

- 商品詳細セクションからISBN-13/ISBN-10を抽出
- ISBN検索で正確性を補強
- タイトル検索と並行実行

### 3. スマートな通信制御

- URL変更を検知して自動検索
- 同じページでは重複検索を防止
- 処理中フラグで競合を回避

### 4. 状態の日本語表示

- APIから取得した状態コード（U10, U20など）を日本語に変換
- 「非常に良い」「良い」「可」などのわかりやすい表示

## 🔧 開発

### 開発サーバーの起動（Next.jsアプリ）

```bash
npm run dev
```

http://localhost:3000 でポップアップUIを確認できます。

### 拡張機能の再ビルド

```bash
npm run build:extension
```

コードを変更した後は、以下の手順で更新してください：

1. `chrome://extensions/` を開く
2. 拡張機能の「更新」ボタンをクリック
3. Amazonページをリロード

### モックモード（テスト用）

`extensions/content/content.js` の設定を変更：

```javascript
const CONFIG = {
  ENABLE_MOCK: true, // モックデータを使用
};
```

### ディレクトリ構造

```
next-js-chrome-extension-starterkit/
├── extensions/
│   ├── dist/              # ビルド出力（Chromeにロード）
│   ├── content/           # Content Script
│   │   ├── content.js     # メインロジック
│   │   └── content.css    # スタイル
│   ├── background.js      # Background Service Worker
│   ├── icons/             # アイコン
│   └── manifest.json      # 拡張機能設定
├── pages/
│   └── index.tsx          # ポップアップUI
├── scripts/
│   ├── build-extension.js # ビルドスクリプト
│   └── create-icons.js    # アイコン生成
└── package.json
```

## 🏗️ アーキテクチャ

### Content Script (`content.js`)

- Amazonのページに注入されるスクリプト
- ISBN/タイトルの抽出
- UIの表示
- Background Service Workerへのメッセージ送信

### Background Service Worker (`background.js`)

- バリューブックスAPIへのリクエスト処理
- CORS制約の回避
- 状態コードの日本語変換

### Manifest V3

- 最新のChrome Extension標準に準拠
- `host_permissions`で必要なドメインへのアクセスを許可
- `activeTab`権限で現在のタブへのアクセス

## 🐛 トラブルシューティング

### 検索結果が表示されない

**原因1: Amazonの商品ページでない**
- 対応ページ: `/dp/*`, `/gp/product/*`
- 商品詳細ページでのみ動作します

**原因2: タイトル・ISBNが抽出できない**
- ブラウザのコンソールを開いて確認
- `[バリューブックス]` または `[Content]` のログを確認

**原因3: 拡張機能が有効でない**
- `chrome://extensions/` で確認
- 拡張機能を再読み込み

### ISBNが検出されない

一部のAmazonページではISBNが表示されない場合があります。

**解決策:**
- タイトル検索がメインなので、ISBNがなくても検索可能
- タイトルが正しく抽出されているか確認

### CORSエラーが発生する

**解決策:**
- Background Service Workerで処理しているため、通常は発生しません
- `manifest.json`の`host_permissions`で許可済み
- 拡張機能を再読み込みしてみてください

### Background Service Workerのログを確認する方法

1. `chrome://extensions/` を開く
2. 「バリューブックス価格チェッカー」の「service worker」リンクをクリック
3. DevToolsが開き、`[Background]`のログが確認できます

## 🔒 セキュリティ対策

この拡張機能では以下のセキュリティ対策を実装しています：

### XSS（クロスサイトスクリプティング）対策

- **HTMLエスケープ**: APIから取得したすべてのデータ（書籍タイトル、著者名、価格など）を表示前にエスケープ
- **安全なDOM操作**: `innerHTML`使用箇所でのエスケープ処理

```javascript
function escapeHtml(unsafe) {
  if (unsafe == null) return '';
  return String(unsafe)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
```

### オープンリダイレクト対策

- **URL検証**: リンク先URLが`https://www.valuebooks.jp/`ドメインのみであることを検証
- **安全なURL構築**: パストラバーサルやプロトコル指定を防止

```javascript
function isValidUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname === 'www.valuebooks.jp';
  } catch (e) {
    return false;
  }
}
```

### 最小権限の原則

- **必要最小限の権限**: `manifest.json`で必要なドメインのみを`host_permissions`に指定
- **activeTab権限のみ**: ユーザーが開いているタブのみにアクセス

### データの検証

- **入力検証**: ISBN、タイトルなどの入力データを検証
- **カタログID検証**: 英数字とアンダースコアのみを許可

## ⚙️ 設定オプション

### 状態コードのカスタマイズ

`extensions/background.js`:

```javascript
function convertConditionToJapanese(conditionCode) {
  const conditionMap = {
    'N10': '新品',
    'U10': '非常に良い',
    'U20': '非常に良い',
    'U30': '良い',
    'U40': '可',
    'U50': '可',
    'U60': '可'
  };
  return conditionMap[conditionCode] || conditionCode;
}
```

## 🧪 実際にテストした書籍

| 書籍 | タイトル検索 | 結果数 |
|------|-----------|--------|
| 日本語の文法 | ✅ 成功 | 3件 |
| カフネ | ✅ 成功 | 3件 |
| ONE PIECE | ✅ 成功 | 複数 |
| リーダブルコード | ✅ 成功 | 複数 |

## ⚠️ 注意事項

- この拡張機能は非公式です
- バリューブックスのAPI仕様は非公開のため、将来的に動作しなくなる可能性があります
- 個人利用の範囲でご使用ください
- 状態ごとの詳細な在庫情報はバリューブックスのページで確認してください
- APIから状態ごとの在庫数は取得できないため、最安値と状態のみを表示します

## 📝 今後の改善案

- [ ] 複数の古書店対応（ブックオフ、まんだらけなど）
- [ ] 価格推移の表示
- [ ] お気に入り機能
- [ ] 価格アラート機能
- [ ] ポップアップUI強化

## 📄 ライセンス

MIT License

## 👤 作成者

作成日: 2024年12月12日  
バージョン: 1.0.3

---

**Amazonでの書籍購入がもっと賢くなります！** 🎉
