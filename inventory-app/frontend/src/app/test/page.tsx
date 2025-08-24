'use client';

export default function TestPage() {
  const handleApiTest = () => {
    fetch('http://localhost:3001/api/inventory')
      .then(res => res.json())
      .then(data => alert('API接続成功: ' + JSON.stringify(data)))
      .catch(err => alert('API接続失敗: ' + err.message));
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-blue-900">テストページ</h1>
      <p className="text-blue-700 mt-4">このページが表示されていれば、Next.jsは正常に動作しています。</p>
      <div className="mt-4 p-4 bg-blue-50 rounded">
        <p>バックエンドAPI接続テスト:</p>
        <button 
          className="mt-2 bg-blue-600 text-white px-4 py-2 rounded"
          onClick={handleApiTest}
        >
          API接続テスト
        </button>
      </div>
    </div>
  );
}