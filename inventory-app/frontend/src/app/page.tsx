export default function HomePage() {
  return (
    <div style={{ padding: '32px' }}>
      <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#1e3a8a', marginBottom: '16px' }}>
        在庫管理
      </h2>
      <p style={{ color: '#2563eb', marginBottom: '32px' }}>
        システムが正常に動作しています！
      </p>
      <div style={{ 
        padding: '16px', 
        background: '#eff6ff', 
        borderRadius: '8px',
        border: '1px solid #dbeafe' 
      }}>
        <p style={{ marginBottom: '8px' }}>
          🎉 このページが表示されていれば、Next.jsのルーティングは正常です。
        </p>
        <p style={{ fontSize: '14px', color: '#6b7280' }}>
          フル機能版を有効にするには、開発者にお知らせください。
        </p>
        <br />
        <p style={{ fontSize: '14px' }}>
          <strong>バックエンドAPI テスト:</strong>
        </p>
        <button 
          onClick={() => {
            fetch('http://localhost:3001/api/inventory')
              .then(res => res.json())
              .then(data => alert('✅ API接続成功: ' + JSON.stringify(data)))
              .catch(err => alert('❌ API接続失敗: ' + err.message));
          }}
          style={{
            background: '#2563eb',
            color: 'white',
            padding: '8px 16px',
            borderRadius: '6px',
            border: 'none',
            cursor: 'pointer',
            marginTop: '8px'
          }}
        >
          API接続テスト
        </button>
      </div>
    </div>
  );
}