import React from 'react'

const IndexPage = () => {
  return (
    <div style={{
      width: '300px',
      padding: '20px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif'
    }}>
      <div style={{
        textAlign: 'center',
        marginBottom: '20px'
      }}>
        <h1 style={{
          fontSize: '20px',
          fontWeight: 'bold',
          color: '#333',
          margin: '0 0 8px 0'
        }}>
          📚 バリューブックス価格チェッカー
        </h1>
        <p style={{
          fontSize: '12px',
          color: '#666',
          margin: 0
        }}>
          v1.0.0
        </p>
      </div>
      
      <div style={{
        background: '#f5f5f5',
        padding: '16px',
        borderRadius: '8px',
        marginBottom: '16px'
      }}>
        <h2 style={{
          fontSize: '14px',
          fontWeight: 'bold',
          marginBottom: '8px',
          color: '#333'
        }}>
          使い方
        </h2>
        <ol style={{
          fontSize: '13px',
          color: '#666',
          margin: 0,
          paddingLeft: '20px'
        }}>
          <li style={{ marginBottom: '4px' }}>Amazonの書籍ページにアクセス</li>
          <li style={{ marginBottom: '4px' }}>自動的にISBNを検出</li>
          <li style={{ marginBottom: '4px' }}>バリューブックスの価格を表示</li>
        </ol>
      </div>
      
      <div style={{
        background: '#e8f5e9',
        padding: '12px',
        borderRadius: '8px',
        border: '1px solid #4CAF50'
      }}>
        <p style={{
          fontSize: '12px',
          color: '#2e7d32',
          margin: 0,
          lineHeight: '1.6'
        }}>
          ℹ️ Amazonの商品ページを開くと、画面右上にバリューブックスの在庫・価格情報が自動表示されます。
        </p>
      </div>
      
      <div style={{
        marginTop: '20px',
        paddingTop: '16px',
        borderTop: '1px solid #e0e0e0',
        textAlign: 'center'
      }}>
        <a 
          href="https://www.valuebooks.jp" 
          target="_blank" 
          rel="noopener noreferrer"
          style={{
            fontSize: '12px',
            color: '#4CAF50',
            textDecoration: 'none',
            fontWeight: '500'
          }}
        >
          バリューブックスへ →
        </a>
      </div>
    </div>
  )
}

export default IndexPage
