/**
 * バリューブックス価格チェッカー - Content Script
 * AmazonページからISBN/ASINを抽出し、バリューブックスで検索
 */

// グローバル状態
let lastSearchedTitle = null; // 最後に検索したタイトル
let isProcessing = false;
let overlayElement = null;

/**
 * HTMLエスケープ（XSS対策）
 */
function escapeHtml(unsafe) {
  if (unsafe == null) return '';
  return String(unsafe)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * URL検証（安全なURLかチェック）
 */
function isValidUrl(url) {
  try {
    const parsed = new URL(url);
    // https://www.valuebooks.jp/ のURLのみ許可
    return parsed.protocol === 'https:' && parsed.hostname === 'www.valuebooks.jp';
  } catch (e) {
    return false;
  }
}

/**
 * ISBNを正規化（ハイフンを削除）
 */
function normalizeISBN(isbn) {
  return isbn.replace(/[-\s]/g, '');
}

/**
 * ページからISBNを抽出
 */
function extractISBN() {
  // 商品詳細セクションから検索（最新のAmazonページ構造に対応）
  const detailElements = document.querySelectorAll('#detailBullets_feature_div ul li, #detailBulletsWrapper_feature_div ul li, .detail-bullets-list li');
  
  for (const element of detailElements) {
    const text = element.textContent || '';
    
    // ISBN-13の検出（978または979で始まる、ハイフン付きでもOK）
    const isbn13Match = text.match(/ISBN[-‏\s]*13[:\s‏]*[‎\s]*(\d{3}[-\s]?\d{1}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{1})/);
    if (isbn13Match) {
      return normalizeISBN(isbn13Match[1]);
    }
    
    // ISBN-10の検出
    const isbn10Match = text.match(/ISBN[-‏\s]*10[:\s‏]*[‎\s]*(\d{9}[\dX])/);
    if (isbn10Match) {
      return normalizeISBN(isbn10Match[1]);
    }
  }
  
  // 製品の詳細テーブルから検索
  const tables = document.querySelectorAll('table');
  for (const table of tables) {
    const rows = table.querySelectorAll('tr');
    for (const row of rows) {
      const text = row.textContent || '';
      if (text.includes('ISBN')) {
        const isbnMatch = text.match(/(\d{13}|\d{10})/);
        if (isbnMatch) {
          return normalizeISBN(isbnMatch[1]);
        }
      }
    }
  }
  
  return null;
}

/**
 * 書籍タイトルを抽出
 */
function extractBookTitle() {
  const titleElement = document.querySelector('#productTitle');
  if (!titleElement) return null;
  
  let title = titleElement.textContent.trim();
  
  // タイトルをクリーンアップ（Amazonの商品タイトルは長いので）
  // 例: "日本語の文法 単行本 – 2005/5/1" → "日本語の文法"
  
  // 出版形式を削除（単行本、文庫、Kindle版など）
  title = title.replace(/\s*(単行本|文庫|新書|ハードカバー|ペーパーバック|Kindle版|大型本).*$/i, '');
  
  // 日付パターンを削除
  title = title.replace(/\s*[–\-—]\s*\d{4}\/\d{1,2}\/\d{1,2}.*$/, '');
  
  // 括弧内の補足情報を削除（ただし重要な情報は残す）
  // 例: "ONE PIECE 1巻 (ジャンプコミックス)" → "ONE PIECE"
  title = title.replace(/\s*\([^)]*コミック[^)]*\)$/i, '');
  title = title.replace(/\s*\([^)]*文庫[^)]*\)$/i, '');
  
  // 版数情報を保持（これは重要な検索キーワード）
  // 例: "リーダブルコード 改訂版" はそのまま
  
  // 前後の空白を削除
  title = title.trim();
  
  // タイトルが短すぎる場合は元のタイトルを使用
  if (title.length < 2) {
    title = titleElement.textContent.trim();
  }
  
  console.log('[バリューブックス] タイトル抽出:', title);
  
  return title;
}

/**
 * バリューブックスで商品を検索（Background Service Worker経由）
 */
async function searchValueBooks(isbn, title) {
  console.log('[Content] Background Service Workerに検索リクエスト送信');
  console.log('  - タイトル:', title);
  console.log('  - ISBN:', isbn);
  
  try {
    // Runtime APIが利用可能か確認
    if (!chrome.runtime || !chrome.runtime.sendMessage) {
      console.error('[Content] chrome.runtime.sendMessage が利用できません');
      return null;
    }
    
    // Background Service Workerにメッセージを送信
    const response = await chrome.runtime.sendMessage({
      action: 'searchValueBooks',
      title: title,
      isbn: isbn
    });
    
    console.log('[Content] Background Service Workerから応答を受信:', response);
    
    if (!response) {
      console.error('[Content] 応答がnullまたはundefinedです');
      return null;
    }
    
    if (response.success) {
      console.log('[Content] 検索成功:', response.results ? response.results.length + '件' : '0件');
      return response.results;
    } else {
      console.error('[Content] 検索エラー:', response.error);
      return null;
    }
  } catch (error) {
    console.error('[Content] エラー詳細:');
    console.error('  - エラーメッセージ:', error.message);
    console.error('  - エラースタック:', error.stack);
    console.error('  - chrome.runtime.lastError:', chrome.runtime.lastError);
    return null;
  }
}



/**
 * プレビューUIを作成
 */
function createOverlay(searchQuery, results) {
  // 既存のオーバーレイを削除
  if (overlayElement) {
    overlayElement.remove();
  }
  
  // オーバーレイコンテナを作成
  const overlay = document.createElement('div');
  overlay.id = 'valuebooks-overlay';
  overlay.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    width: 360px;
    max-height: 600px;
    overflow-y: auto;
    background: white;
    border: 2px solid #4CAF50;
    border-radius: 12px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.15);
    z-index: 10000;
    padding: 20px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
  `;
  
  // ヘッダー
  const header = document.createElement('div');
  header.style.cssText = `
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    padding-bottom: 12px;
    border-bottom: 2px solid #f0f0f0;
  `;
  header.innerHTML = `
    <h3 style="margin: 0; color: #333; font-size: 18px; font-weight: bold;">
      📚 バリューブックス
    </h3>
    <button id="vb-close-btn" style="
      background: none;
      border: none;
      font-size: 28px;
      cursor: pointer;
      color: #999;
      padding: 0;
      line-height: 1;
      transition: color 0.2s;
    ">×</button>
  `;
  
  overlay.appendChild(header);
  
  // 検索情報
  const searchInfo = document.createElement('div');
  searchInfo.style.cssText = `
    background: #f8f9fa;
    padding: 12px;
    border-radius: 8px;
    margin-bottom: 16px;
    font-size: 13px;
    color: #666;
  `;
  searchInfo.innerHTML = `
    <div style="margin-bottom: 4px;">
      <strong style="color: #333;">検索キーワード:</strong>
    </div>
    <div style="font-size: 14px; color: #000;">
      ${escapeHtml(searchQuery)}
    </div>
  `;
  
  overlay.appendChild(searchInfo);
  
  // 検索結果
  if (results && results.length > 0) {
    // 合計在庫数を計算
    const totalInStock = results.filter(item => item.hasStock).length;
    const totalOutOfStock = results.length - totalInStock;
    
    // サマリー情報
    if (totalInStock > 0 || totalOutOfStock > 0) {
      const summaryDiv = document.createElement('div');
      summaryDiv.style.cssText = `
        background: #e3f2fd;
        padding: 12px;
        border-radius: 8px;
        margin-bottom: 16px;
        font-size: 13px;
        color: #1565c0;
        font-weight: 500;
      `;
      summaryDiv.innerHTML = `
        ${totalInStock > 0 ? `在庫あり: ${totalInStock}件` : ''}
        ${totalInStock > 0 && totalOutOfStock > 0 ? ' / ' : ''}
        ${totalOutOfStock > 0 ? `在庫なし: ${totalOutOfStock}件` : ''}
      `;
      overlay.appendChild(summaryDiv);
    }
    
    results.forEach((item, index) => {
      const itemDiv = document.createElement('div');
      itemDiv.style.cssText = `
        padding: 14px;
        margin-bottom: 12px;
        background: ${item.hasStock ? '#f0f8f0' : '#fff5f5'};
        border-radius: 8px;
        border-left: 4px solid ${item.hasStock ? '#4CAF50' : '#ff9800'};
        transition: transform 0.2s, box-shadow 0.2s;
      `;
      
      // URLの検証（セキュリティチェック）
      const safeUrl = isValidUrl(item.url) ? item.url : 'https://www.valuebooks.jp/';
      
      itemDiv.innerHTML = `
        <div style="margin-bottom: 8px;">
          <div style="color: #333; font-size: 14px; font-weight: 600; margin-bottom: 4px; line-height: 1.4;">
            ${escapeHtml(item.title)}
          </div>
          ${item.author ? `<div style="color: #666; font-size: 12px;">${escapeHtml(item.author)}</div>` : ''}
        </div>
        <div style="margin-bottom: 8px;">
          <span style="color: ${item.hasStock ? '#d32f2f' : '#999'}; font-size: 20px; font-weight: bold;">
            ${escapeHtml(item.price)}
          </span>
        </div>
        <div style="margin-bottom: 8px;">
          <span style="
            display: inline-block;
            background: ${item.hasStock ? '#e8f5e9' : '#fff3e0'};
            color: ${item.hasStock ? '#2e7d32' : '#e65100'};
            padding: 4px 10px;
            border-radius: 12px;
            font-size: 12px;
            font-weight: 500;
          ">
            状態: ${escapeHtml(item.condition)}${item.hasStock ? ' 〜' : ''}
          </span>
        </div>
        <div style="margin-bottom: 12px; font-size: 11px; color: #999;">
          💡 状態ごとの詳細な在庫情報は商品ページでご確認ください
        </div>
        <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" style="
          display: inline-block;
          color: ${item.hasStock ? '#4CAF50' : '#ff9800'};
          text-decoration: none;
          font-size: 13px;
          font-weight: 600;
          transition: color 0.2s;
        ">詳細を見る →</a>
      `;
      
      // ホバーエフェクト
      itemDiv.addEventListener('mouseenter', () => {
        itemDiv.style.transform = 'translateY(-2px)';
        itemDiv.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
      });
      
      itemDiv.addEventListener('mouseleave', () => {
        itemDiv.style.transform = 'translateY(0)';
        itemDiv.style.boxShadow = 'none';
      });
      
      overlay.appendChild(itemDiv);
    });
  } else {
    const noResults = document.createElement('div');
    noResults.style.cssText = `
      text-align: center;
      padding: 30px 20px;
      color: #999;
      font-size: 14px;
      background: #f8f9fa;
      border-radius: 8px;
      margin-bottom: 16px;
    `;
    noResults.innerHTML = `
      <div style="font-size: 48px; margin-bottom: 12px;">📭</div>
      <div style="font-weight: 500; color: #666; margin-bottom: 8px;">
        在庫が見つかりませんでした
      </div>
      <div style="font-size: 12px; color: #999;">
        バリューブックスに現在この書籍の在庫がないようです
      </div>
    `;
    overlay.appendChild(noResults);
    
    // バリューブックスで検索するボタン
    const searchButton = document.createElement('a');
    searchButton.href = `https://www.valuebooks.jp/search?search_word=${encodeURIComponent(searchQuery)}`;
    searchButton.target = '_blank';
    searchButton.rel = 'noopener noreferrer';
    searchButton.style.cssText = `
      display: block;
      width: 100%;
      padding: 12px 20px;
      background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%);
      color: white;
      text-align: center;
      text-decoration: none;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      box-shadow: 0 2px 8px rgba(76, 175, 80, 0.3);
      transition: all 0.3s;
    `;
    searchButton.textContent = 'バリューブックスで検索 →';
    
    searchButton.addEventListener('mouseenter', () => {
      searchButton.style.transform = 'translateY(-2px)';
      searchButton.style.boxShadow = '0 4px 12px rgba(76, 175, 80, 0.4)';
    });
    
    searchButton.addEventListener('mouseleave', () => {
      searchButton.style.transform = 'translateY(0)';
      searchButton.style.boxShadow = '0 2px 8px rgba(76, 175, 80, 0.3)';
    });
    
    overlay.appendChild(searchButton);
  }
  
  // 閉じるボタンのイベント
  document.body.appendChild(overlay);
  
  const closeBtn = document.getElementById('vb-close-btn');
  closeBtn.addEventListener('mouseenter', () => {
    closeBtn.style.color = '#333';
  });
  closeBtn.addEventListener('mouseleave', () => {
    closeBtn.style.color = '#999';
  });
  closeBtn.addEventListener('click', () => {
    overlay.style.animation = 'slideOutRight 0.3s ease-in';
    setTimeout(() => overlay.remove(), 300);
  });
  
  overlayElement = overlay;
  
  return overlay;
}

/**
 * メイン処理（スマートな検索ロジック）
 */
async function checkAndDisplay() {
  // 既に処理中の場合はスキップ
  if (isProcessing) {
    return;
  }
  
  // タイトルを抽出
  const title = extractBookTitle();
  
  // タイトルがない場合は処理しない
  if (!title) {
    return;
  }
  
  // 既に同じタイトルで検索済みの場合はスキップ（無駄な通信を防ぐ）
  if (title === lastSearchedTitle) {
    return;
  }
  
  isProcessing = true;
  lastSearchedTitle = title;
  
  try {
    console.log('[Content] ========== 検索開始 ==========');
    console.log('[Content] タイトル:', title);
    
    const isbn = extractISBN();
    if (isbn) {
      console.log('[Content] ISBN:', isbn);
    }
    
    // Background Service Worker経由で検索
    const results = await searchValueBooks(isbn, title);
    
    if (results && results.length > 0) {
      console.log(`[Content] ${results.length}件の結果を表示`);
      createOverlay(title, results);
    } else {
      console.log('[Content] 検索結果なし');
      createOverlay(title, null);
    }
    
    console.log('[Content] ========== 検索完了 ==========');
    
  } catch (error) {
    console.error('[Content] エラー:', error);
  } finally {
    isProcessing = false;
  }
}

/**
 * 商品ページかどうかをチェック
 */
function isProductPage() {
  const url = window.location.href;
  // 商品ページのパターン: /dp/, /gp/product/
  return url.includes('/dp/') || url.includes('/gp/product/');
}

/**
 * 初期化（スマートなロジック）
 */
function init() {
  // 商品ページでない場合は何もしない
  if (!isProductPage()) {
    return;
  }
  
  console.log('[Content] バリューブックス価格チェッカー 起動');
  
  // ページ読み込み完了後に1回だけ実行
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(checkAndDisplay, 1500); // DOMが完全に構築されるまで待つ
    });
  } else {
    setTimeout(checkAndDisplay, 1500);
  }
  
  // URL変更を監視（SPA対応）
  let lastUrl = location.href;
  const urlObserver = new MutationObserver(() => {
    const currentUrl = location.href;
    if (currentUrl !== lastUrl) {
      lastUrl = currentUrl;
      lastSearchedTitle = null; // URLが変わったらリセット
      if (isProductPage()) {
        console.log('[Content] URL変更検出 - 再検索');
        setTimeout(checkAndDisplay, 1500);
      }
    }
  });
  
  urlObserver.observe(document, { subtree: true, childList: true });
}

// 起動
init();
