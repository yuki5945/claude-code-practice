import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { api, ShoppingMemoItem, InventoryItem } from '../lib/api';

interface NeedRestockItem {
  id: number;
  name: string;
  location: string;
  current_quantity: number;
  min_quantity: number;
  purchase_quantity: number; // 購入すべき個数（下限 - 現在個数）
  purchased: boolean; // チェック済みかどうか
}

export default function ShoppingMemo() {
  const [items, setItems] = useState<ShoppingMemoItem[]>([]);
  const [needRestockItems, setNeedRestockItems] = useState<NeedRestockItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchShoppingMemo = async () => {
    try {
      setError('');
      // 在庫データを取得して補充必要なアイテムを計算
      const inventory = await api.getInventory();
      const needRestock = inventory
        .filter((item: InventoryItem) => item.current_quantity < item.min_quantity)
        .map((item: InventoryItem) => ({
          ...item,
          purchase_quantity: item.min_quantity - item.current_quantity,
          purchased: false
        }));
      
      setNeedRestockItems(needRestock);
      
      // 従来の買い物メモも取得（必要に応じて）
      const memoData = await api.getShoppingMemo();
      setItems(memoData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'データの取得に失敗しました');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchShoppingMemo();
  }, []);

  const handleDeleteItem = async (id: number) => {
    setDeletingId(id);
    try {
      await api.deleteShoppingMemo(id);
      await fetchShoppingMemo();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'メモの削除に失敗しました');
    } finally {
      setDeletingId(null);
    }
  };

  // チェックボックスの状態を切り替える
  const handleTogglePurchased = (itemId: number) => {
    setNeedRestockItems(prev =>
      prev.map(item =>
        item.id === itemId
          ? { ...item, purchased: !item.purchased }
          : item
      )
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('ja-JP', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Layout title="買い物メモ - 在庫管理システム">
      <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#1e3a8a', marginBottom: '8px' }}>
        買い物メモ
      </h1>
      <p style={{ color: '#2563eb', marginBottom: '32px' }}>
        在庫が下限に達した商品が自動的に追加されます
      </p>

      {error && (
        <div className="alert alert-error">
          <strong>エラー:</strong> {error}
        </div>
      )}

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#1e3a8a', margin: 0 }}>
            買い物リスト
          </h2>
          {needRestockItems.length > 0 && (
            <div style={{ display: 'flex', gap: '8px' }}>
              <span style={{
                background: '#eff6ff',
                color: '#2563eb',
                padding: '4px 8px',
                borderRadius: '12px',
                fontSize: '12px',
                fontWeight: '500'
              }}>
                {needRestockItems.length}件
              </span>
              <span style={{
                background: '#f0f9ff',
                color: '#0891b2',
                padding: '4px 8px',
                borderRadius: '12px',
                fontSize: '12px',
                fontWeight: '500'
              }}>
                完了: {needRestockItems.filter(item => item.purchased).length}
              </span>
            </div>
          )}
        </div>

        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <div style={{ 
              display: 'inline-block',
              width: '40px',
              height: '40px',
              border: '4px solid #f3f3f3',
              borderTop: '4px solid #2563eb',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}></div>
            <style jsx>{`
              @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
              }
            `}</style>
          </div>
        ) : needRestockItems.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <div style={{ color: '#9ca3af', marginBottom: '16px' }}>
              <svg 
                style={{ width: '48px', height: '48px', margin: '0 auto', display: 'block' }}
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={1.5} 
                  d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" 
                />
              </svg>
            </div>
            <p style={{ color: '#6b7280', marginBottom: '4px' }}>補充が必要な商品はありません</p>
            <p style={{ fontSize: '14px', color: '#9ca3af' }}>
              在庫が下限を下回ると自動的に表示されます
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {needRestockItems.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '16px',
                  background: item.purchased ? '#f0f9ff' : '#fef2f2',
                  border: item.purchased ? '1px solid #bae6fd' : '1px solid #fecaca',
                  borderRadius: '8px',
                  opacity: item.purchased ? 0.7 : 1,
                  transition: 'all 0.3s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', marginRight: '16px' }}>
                    <input
                      type="checkbox"
                      checked={item.purchased}
                      onChange={() => handleTogglePurchased(item.id)}
                      style={{
                        width: '20px',
                        height: '20px',
                        marginRight: '12px',
                        accentColor: '#2563eb',
                        cursor: 'pointer'
                      }}
                    />
                  </label>
                  
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                      <span style={{ 
                        fontWeight: '600', 
                        color: item.purchased ? '#0891b2' : '#991b1b', 
                        fontSize: '16px',
                        textDecoration: item.purchased ? 'line-through' : 'none'
                      }}>
                        {item.name}
                      </span>
                      <span style={{
                        marginLeft: '8px',
                        background: '#e5e7eb',
                        color: '#374151',
                        padding: '2px 6px',
                        borderRadius: '10px',
                        fontSize: '11px',
                        fontWeight: '500'
                      }}>
                        📍 {item.location}
                      </span>
                    </div>
                    <div style={{ marginLeft: '0px', display: 'flex', gap: '16px' }}>
                      <span style={{ fontSize: '14px', color: '#6b7280' }}>
                        現在: <span style={{ fontWeight: '600', color: item.purchased ? '#0891b2' : '#991b1b' }}>{item.current_quantity}</span>
                      </span>
                      <span style={{ fontSize: '14px', color: '#6b7280' }}>
                        下限: <span style={{ fontWeight: '600' }}>{item.min_quantity}</span>
                      </span>
                    </div>
                  </div>
                </div>
                
                <div style={{ 
                  marginLeft: '16px',
                  textAlign: 'center',
                  padding: '8px 16px',
                  background: item.purchased ? '#0891b2' : '#dc2626',
                  color: 'white',
                  borderRadius: '8px',
                  minWidth: '80px'
                }}>
                  <div style={{ fontSize: '12px', marginBottom: '2px' }}>購入個数</div>
                  <div style={{ fontSize: '18px', fontWeight: 'bold' }}>{item.purchase_quantity}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {items.length > 0 && (
          <div style={{ 
            marginTop: '16px',
            padding: '12px',
            background: '#eff6ff',
            border: '1px solid #dbeafe',
            borderRadius: '6px'
          }}>
            <p style={{ fontSize: '14px', color: '#2563eb', margin: 0 }}>
              <strong>ヒント:</strong> 商品を購入したら、該当するメモを削除してください。
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
}