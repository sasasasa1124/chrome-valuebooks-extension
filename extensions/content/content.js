/**
 * バリューブックス価格チェッカー - Content Script
 * AmazonページからISBN/ASINを抽出し、バリューブックスで検索
 */

// 設定
const CONFIG = {
  VALUEBOOKS_SEARCH_URL: 'https://www.valuebooks.jp/search',
  CHECK_INTERVAL: 2000, // 2秒ごとにチェック
  SELECTORS: {
    ISBN: [
      'th:contains("ISBN-13")',
      'th:contains("ISBN-10")', 
      'li:contains("ISBN")',
      '.detail-bullets-list',
    ],
    ASIN: '#ASIN, [name="ASIN"]',
  }
};

// グローバル状態
let currentISBN = null;
let isProcessing = false;
let overlayElement = null;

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
  // 商品詳細セクションから検索
  const detailElements = document.querySelectorAll('.detail-bullets-list li, #detailBullets_feature_div ul li, #detailBulletsWrapper_feature_div ul li');
  
  for (const element of detailElements) {
    const text = element.textContent || '';
    
    // ISBN-13の検出（978または979で始まる13桁）
    const isbn13Match = text.match(/ISBN[-:\s]*(\d{3}[-\s]?\d{1}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{1})/);
    if (isbn13Match) {
      return normalizeISBN(isbn13Match[1]);
    }
    
    // ISBN-10の検出（10桁）
    const isbn10Match = text.match(/ISBN[-:\s]*(\d{9}[\dX])/);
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
        const isbnMatch = text.match(/(\d{10}|\d{13})/);
        if (isbnMatch) {
          return normalizeISBN(isbnMatch[1]);
        }
      }
    }
  }
  
  return null;
}

/**
 * ASINを抽出（ISBNが見つからない場合のフォールバック）
 */
function extractASIN() {
  // URLからASINを抽出
  const urlMatch = window.location.pathname.match(/\/dp\/([A-Z0-9]{10})/);
  if (urlMatch) {
    return urlMatch[1];
  }
  
  // hidden inputから取得
  const asinInput = document.querySelector('input[name="ASIN"]');
  if (asinInput) {
    return asinInput.value;
  }
  
  return null;
}

/**
 * バリューブックスで商品を検索
 */
async function searchValueBooks(isbn) {
  try {
    const searchUrl = `${CONFIG.VALUEBOOKS_SEARCH_URL}?q=${isbn}`;
    console.log('[バリューブックス] 検索URL:', searchUrl);
    
    const response = await fetch(searchUrl);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const html = await response.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    
    // 検索結果から商品情報を抽出
    const results = parseSearchResults(doc);
    
    return results;
  } catch (error) {
    console.error('[バリューブックス] 検索エラー:', error);
    return null;
  }
}

/**
 * バリューブックスの検索結果をパース
 */
function parseSearchResults(doc) {
  const results = [];
  
  // 商品カードを検索
  const items = doc.querySelectorAll('.product-item, .item, [class*="product"]');
  
  if (items.length === 0) {
    console.log('[バリューブックス] 商品が見つかりませんでした');
    return null;
  }
  
  items.forEach((item, index) => {
    if (index >= 3) return; // 最大3件まで
    
    try {
      // 価格を抽出
      const priceElement = item.querySelector('.price, [class*="price"]');
      const price = priceElement ? priceElement.textContent.trim() : '価格不明';
      
      // 状態を抽出
      const conditionElement = item.querySelector('.condition, [class*="condition"]');
      const condition = conditionElement ? conditionElement.textContent.trim() : '状態不明';
      
      // URLを抽出
      const linkElement = item.querySelector('a');
      const url = linkElement ? linkElement.href : '';
      
      // タイトルを抽出
      const titleElement = item.querySelector('.title, h2, h3, [class*="title"]');
      const title = titleElement ? titleElement.textContent.trim() : '';
      
      results.push({
        price,
        condition,
        url,
        title
      });
    } catch (error) {
      console.error('[バリューブックス] パースエラー:', error);
    }
  });
  
  return results.length > 0 ? results : null;
}

/**
 * プレビューUIを作成
 */
function createOverlay(results) {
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
    width: 350px;
    max-height: 500px;
    overflow-y: auto;
    background: white;
    border: 2px solid #4CAF50;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    z-index: 9999;
    padding: 16px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
  `;
  
  // ヘッダー
  const header = document.createElement('div');
  header.style.cssText = `
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
    padding-bottom: 12px;
    border-bottom: 1px solid #e0e0e0;
  `;
  header.innerHTML = `
    <h3 style="margin: 0; color: #333; font-size: 16px; font-weight: bold;">
      📚 バリューブックス
    </h3>
    <button id="vb-close-btn" style="
      background: none;
      border: none;
      font-size: 24px;
      cursor: pointer;
      color: #999;
      padding: 0;
      line-height: 1;
    ">×</button>
  `;
  
  overlay.appendChild(header);
  
  // 検索結果
  if (results && results.length > 0) {
    results.forEach((item, index) => {
      const itemDiv = document.createElement('div');
      itemDiv.style.cssText = `
        padding: 12px;
        margin-bottom: 8px;
        background: #f9f9f9;
        border-radius: 6px;
        border-left: 3px solid #4CAF50;
      `;
      
      itemDiv.innerHTML = `
        <div style="margin-bottom: 8px;">
          <strong style="color: #333; font-size: 14px;">${item.title || '商品' + (index + 1)}</strong>
        </div>
        <div style="margin-bottom: 4px;">
          <span style="color: #d32f2f; font-size: 18px; font-weight: bold;">${item.price}</span>
        </div>
        <div style="margin-bottom: 8px; color: #666; font-size: 13px;">
          状態: ${item.condition}
        </div>
        <a href="${item.url}" target="_blank" style="
          display: inline-block;
          color: #4CAF50;
          text-decoration: none;
          font-size: 13px;
          font-weight: 500;
        ">詳細を見る →</a>
      `;
      
      overlay.appendChild(itemDiv);
    });
  } else {
    const noResults = document.createElement('div');
    noResults.style.cssText = `
      text-align: center;
      padding: 20px;
      color: #999;
      font-size: 14px;
    `;
    noResults.textContent = 'バリューブックスに在庫がありませんでした';
    overlay.appendChild(noResults);
  }
  
  // 閉じるボタンのイベント
  document.body.appendChild(overlay);
  document.getElementById('vb-close-btn').addEventListener('click', () => {
    overlay.remove();
  });
  
  overlayElement = overlay;
  
  return overlay;
}

/**
 * メイン処理
 */
async function checkAndDisplay() {
  if (isProcessing) return;
  
  isProcessing = true;
  
  try {
    // ISBNを抽出
    const isbn = extractISBN();
    
    if (!isbn) {
      console.log('[バリューブックス] ISBNが見つかりませんでした');
      isProcessing = false;
      return;
    }
    
    // 既に同じISBNで検索済みの場合はスキップ
    if (isbn === currentISBN) {
      isProcessing = false;
      return;
    }
    
    currentISBN = isbn;
    console.log('[バリューブックス] ISBN検出:', isbn);
    
    // バリューブックスで検索
    const results = await searchValueBooks(isbn);
    
    // 結果を表示
    if (results) {
      console.log('[バリューブックス] 検索結果:', results);
      createOverlay(results);
    }
    
  } catch (error) {
    console.error('[バリューブックス] エラー:', error);
  } finally {
    isProcessing = false;
  }
}

/**
 * 初期化
 */
function init() {
  console.log('[バリューブックス] Content Script 起動');
  
  // ページ読み込み完了後に実行
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkAndDisplay);
  } else {
    checkAndDisplay();
  }
  
  // 定期的にチェック（動的コンテンツ対応）
  setInterval(checkAndDisplay, CONFIG.CHECK_INTERVAL);
}

// 起動
init();

