#!/usr/bin/env node

/**
 * Chrome拡張機能ビルドスクリプト
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const DIST_DIR = path.join(__dirname, '../extensions/dist');
const CONTENT_DIR = path.join(__dirname, '../extensions/content');
const MANIFEST_PATH = path.join(__dirname, '../extensions/manifest.json');
const OUT_DIR = path.join(__dirname, '../out');

console.log('🚀 Chrome拡張機能をビルド中...\n');

// 1. Next.jsアプリをビルド
console.log('📦 Next.jsアプリをビルド...');
try {
  execSync('npm run build', { stdio: 'inherit' });
  console.log('✅ Next.jsビルド完了\n');
} catch (error) {
  console.error('❌ Next.jsビルドエラー');
  process.exit(1);
}

// 2. distディレクトリをクリーンアップ
console.log('🧹 distディレクトリをクリーンアップ...');
if (fs.existsSync(DIST_DIR)) {
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
}
fs.mkdirSync(DIST_DIR, { recursive: true });
console.log('✅ クリーンアップ完了\n');

// 3. outディレクトリの内容をdistにコピー
console.log('📋 ビルド成果物をコピー...');
if (fs.existsSync(OUT_DIR)) {
  copyRecursive(OUT_DIR, DIST_DIR);
  console.log('✅ コピー完了\n');
} else {
  console.error('❌ outディレクトリが見つかりません');
  process.exit(1);
}

// 4. manifest.jsonをコピー
console.log('📄 manifest.jsonをコピー...');
if (fs.existsSync(MANIFEST_PATH)) {
  fs.copyFileSync(MANIFEST_PATH, path.join(DIST_DIR, 'manifest.json'));
  console.log('✅ manifest.json コピー完了\n');
} else {
  console.error('❌ manifest.jsonが見つかりません');
  process.exit(1);
}

// 5. content scriptをコピー
console.log('📜 Content Scriptをコピー...');
if (fs.existsSync(CONTENT_DIR)) {
  const contentDist = path.join(DIST_DIR, 'content');
  fs.mkdirSync(contentDist, { recursive: true });
  copyRecursive(CONTENT_DIR, contentDist);
  console.log('✅ Content Script コピー完了\n');
} else {
  console.warn('⚠️  contentディレクトリが見つかりません\n');
}

// 5.5 Background Service Workerをコピー
const BACKGROUND_PATH = path.join(__dirname, '../extensions/background.js');
if (fs.existsSync(BACKGROUND_PATH)) {
  console.log('🔧 Background Service Workerをコピー...');
  fs.copyFileSync(BACKGROUND_PATH, path.join(DIST_DIR, 'background.js'));
  console.log('✅ Background Service Worker コピー完了\n');
}

// 6. アイコンをコピー（存在する場合）
const ICONS_DIR = path.join(__dirname, '../extensions/icons');
if (fs.existsSync(ICONS_DIR)) {
  console.log('🎨 アイコンをコピー...');
  const iconsDist = path.join(DIST_DIR, 'icons');
  fs.mkdirSync(iconsDist, { recursive: true });
  copyRecursive(ICONS_DIR, iconsDist);
  console.log('✅ アイコン コピー完了\n');
}

console.log('✨ ビルド完了！');
console.log(`📁 出力先: ${DIST_DIR}\n`);
console.log('次のステップ:');
console.log('1. chrome://extensions/ を開く');
console.log('2. 「デベロッパーモード」を有効化');
console.log('3. 「パッケージ化されていない拡張機能を読み込む」をクリック');
console.log('4. extensions/dist フォルダを選択\n');

/**
 * ディレクトリを再帰的にコピー
 */
function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  
  const stat = fs.statSync(src);
  
  if (stat.isDirectory()) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    
    const files = fs.readdirSync(src);
    files.forEach(file => {
      copyRecursive(path.join(src, file), path.join(dest, file));
    });
  } else {
    fs.copyFileSync(src, dest);
  }
}


