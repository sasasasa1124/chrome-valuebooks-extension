#!/usr/bin/env node

/**
 * 簡易的なアイコンを生成（開発用）
 */

const fs = require('fs');
const path = require('path');

const ICONS_DIR = path.join(__dirname, '../extensions/icons');

// iconsディレクトリを作成
if (!fs.existsSync(ICONS_DIR)) {
  fs.mkdirSync(ICONS_DIR, { recursive: true });
}

// SVGアイコンを生成（本のアイコン）
const sizes = [16, 48, 128];

sizes.forEach(size => {
  const svg = `
<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" fill="#4CAF50" rx="${size * 0.15}"/>
  <text x="50%" y="50%" font-size="${size * 0.6}" text-anchor="middle" dy=".35em" fill="white">📚</text>
</svg>
  `.trim();
  
  const filename = path.join(ICONS_DIR, `icon${size}.svg`);
  fs.writeFileSync(filename, svg);
  console.log(`✅ 生成: icon${size}.svg`);
});

// PNG用のプレースホルダーを作成（本番環境では実際の画像を使用）
const pngNote = `
このディレクトリには以下のアイコンが必要です:
- icon16.png (16x16)
- icon48.png (48x48)
- icon128.png (128x128)

現在はSVGファイルを仮置きしています。
本番環境では適切なPNG画像に置き換えてください。
`.trim();

fs.writeFileSync(path.join(ICONS_DIR, 'README.txt'), pngNote);
console.log('✅ README.txt を作成');
console.log('\n📝 注意: Chromeで使用するには、SVGをPNGに変換する必要があります');



