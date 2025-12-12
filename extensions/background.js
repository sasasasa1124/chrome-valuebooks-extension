/**
 * Background Service Worker
 * Content Scriptからのメッセージを受け取り、バリューブックスAPIを呼び出す
 */

console.log('[Background] Service Worker 起動');

/**
 * 状態コードを日本語に変換
 */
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

/**
 * 安全なURL構築（オープンリダイレクト対策）
 */
function buildSafeUrl(path) {
  // パス部分のみを受け取り、常にwww.valuebooks.jpドメインで構築
  // スラッシュで始まっていない場合は追加
  const safePath = path.startsWith('/') ? path : '/' + path;
  
  // パストラバーサルやプロトコル指定を防ぐ
  if (safePath.includes('..') || safePath.includes('://')) {
    return 'https://www.valuebooks.jp/';
  }
  
  return 'https://www.valuebooks.jp' + safePath;
}

// メッセージリスナー
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('[Background] メッセージ受信:', request);
  
  if (request.action === 'searchValueBooks') {
    // 非同期処理のためtrueを返す
    handleSearch(request.title, request.isbn)
      .then(results => {
        console.log('[Background] 検索成功:', results ? results.length + '件' : '0件');
        sendResponse({ success: true, results: results });
      })
      .catch(error => {
        console.error('[Background] 検索エラー:', error);
        sendResponse({ success: false, error: error.message });
      });
    
    return true; // 非同期応答を許可
  }
  
});

/**
 * バリューブックスAPIで検索
 */
async function handleSearch(title, isbn) {
  const VALUEBOOKS_API_URL = 'https://www.valuebooks.jp/api/search';
  
  console.log('[Background] 検索開始');
  console.log('  - タイトル:', title || 'なし');
  console.log('  - ISBN:', isbn || 'なし');
  
  // タイトルがない場合は検索しない
  if (!title) {
    console.log('[Background] タイトルがないため検索スキップ');
    return null;
  }
  
  try {
    // タイトル検索（在庫ありで検索）
    const titleUrl = `${VALUEBOOKS_API_URL}?page=1&search_word=${encodeURIComponent(title)}&kana_readings=[]&other_readings=&conditions_stock=1&conditions_sorting=1`;
    console.log('[Background] 検索URL:', titleUrl);
    
    let response = await fetch(titleUrl);
    let data = await response.json();
    
    console.log('[Background] API応答:', {
      count: data.count,
      itemsLength: data.items?.length || 0
    });
    
    // 在庫ありで結果がない場合、在庫なしも含めて再検索
    if (!data.items || data.items.length === 0) {
      console.log('[Background] 在庫なしも含めて再検索');
      const titleUrl2 = `${VALUEBOOKS_API_URL}?page=1&search_word=${encodeURIComponent(title)}&kana_readings=[]&other_readings=&conditions_stock=0&conditions_sorting=1`;
      response = await fetch(titleUrl2);
      data = await response.json();
    }
    
    // 結果がない場合はnullを返す
    if (!data.items || data.items.length === 0) {
      console.log('[Background] 検索結果なし');
      return null;
    }
    
    // 結果をパースして返す（最大5件）
    const results = data.items.slice(0, 5).map(item => {
      // 価格情報
      let priceText = '価格確認';
      let hasStock = false;
      if (item.min_sell_price && item.min_sell_price > 0) {
        priceText = `¥${item.min_sell_price.toLocaleString()}〜`;
        hasStock = true;
      }
      
      // 状態情報 - 日本語に変換
      let conditionText = '状態は商品ページをご確認ください';
      if (item.min_sell_price_condition) {
        conditionText = convertConditionToJapanese(item.min_sell_price_condition);
      }
      
      // URL生成: /{デコードされたタイトル}/bp/{vs_catalog_id}
      // 在庫の有無に関わらず、商品詳細ページへのリンクを生成
      // セキュリティ: buildSafeUrlを使ってオープンリダイレクトを防止
      let productUrl = `https://www.valuebooks.jp/search?search_word=${encodeURIComponent(item.title || '')}`;
      
      if (item.title_for_url && item.vs_catalog_id) {
        try {
          const decodedTitle = decodeURIComponent(item.title_for_url);
          // vs_catalog_idも検証（英数字とアンダースコアのみ許可）
          const safeVsCatalogId = /^[A-Za-z0-9_]+$/.test(item.vs_catalog_id) ? item.vs_catalog_id : '';
          if (safeVsCatalogId) {
            productUrl = buildSafeUrl(`/${decodedTitle}/bp/${safeVsCatalogId}`);
          }
        } catch (e) {
          console.error('[Background] URL構築エラー:', e);
        }
      } else if (item.title_for_url) {
        try {
          const decodedTitle = decodeURIComponent(item.title_for_url);
          productUrl = buildSafeUrl(`/${decodedTitle}`);
        } catch (e) {
          console.error('[Background] URL構築エラー:', e);
        }
      } else if (item.url) {
        productUrl = buildSafeUrl(item.url);
      }
      
      return {
        title: item.title || '商品名不明',
        author: item.author || '',
        publisher: item.publisher || '',
        price: priceText,
        condition: conditionText,
        conditionCode: item.min_sell_price_condition || '', // 元のコードも保持
        hasStock: hasStock,
        url: productUrl,
        isbn: item.isbnCode13 || item.isbnCode10 || '',
        // 詳細情報（将来の拡張用）
        vs_catalog_id: item.vs_catalog_id || ''
      };
    });
    
    console.log('[Background] 検索成功:', results.length + '件');
    return results;
    
  } catch (error) {
    console.error('[Background] 検索エラー:', error);
    throw error;
  }
}


