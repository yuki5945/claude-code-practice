import { useState, useEffect, useMemo } from 'react';
import Layout from '../components/Layout';
import { api, InventoryItem } from '../lib/api';

interface StockTakeItem {
  id: number;
  name: string;
  location: string;
  current_quantity: number;
  min_quantity: number;
  new_quantity: string; // 入力用の文字列
}

export default function StockTake() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [stockTakeItems, setStockTakeItems] = useState<StockTakeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [expandedLocations, setExpandedLocations] = useState<Set<string>>(new Set());

  const fetchInventory = async () => {
    try {
      setError('');
      const data = await api.getInventory();
      setItems(data);
      
      // 在庫取り用のデータを初期化
      const stockItems: StockTakeItem[] = data.map(item => ({
        ...item,
        new_quantity: item.current_quantity.toString()
      }));
      setStockTakeItems(stockItems);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'データの取得に失敗しました');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  // 場所ごとにグルーピング
  const groupedItems = useMemo(() => {
    return stockTakeItems.reduce((groups, item) => {
      const location = item.location;
      if (!groups[location]) {
        groups[location] = [];
      }
      groups[location].push(item);
      return groups;
    }, {} as Record<string, StockTakeItem[]>);
  }, [stockTakeItems]);

  // 数量変更ハンドラー
  const handleQuantityChange = (itemId: number, newQuantity: string) => {
    setStockTakeItems(prev => 
      prev.map(item => 
        item.id === itemId 
          ? { ...item, new_quantity: newQuantity }
          : item
      )
    );
  };

  // 場所の展開・縮小を切り替える
  const toggleLocation = (location: string) => {
    const newExpanded = new Set(expandedLocations);
    if (newExpanded.has(location)) {
      newExpanded.delete(location);
    } else {
      newExpanded.add(location);
    }
    setExpandedLocations(newExpanded);
  };

  // 全て展開
  const expandAll = () => {
    setExpandedLocations(new Set(Object.keys(groupedItems)));
  };

  // 全て縮小
  const collapseAll = () => {
    setExpandedLocations(new Set());
  };

  // 完了ボタン
  const handleComplete = async () => {
    setError('');
    setSuccessMessage('');
    setIsSubmitting(true);

    try {
      // 変更があったアイテムのみを更新
      const updatedItems = stockTakeItems.filter(item => 
        item.new_quantity !== item.current_quantity.toString() && item.new_quantity.trim() !== ''
      );

      if (updatedItems.length === 0) {
        setSuccessMessage('更新対象の在庫がありません');
        setIsSubmitting(false);
        return;
      }

      // 各アイテムを更新
      const updatePromises = updatedItems.map(async (item) => {
        const response = await fetch(`http://localhost:3001/api/inventory/${item.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            current_quantity: parseInt(item.new_quantity)
          }),
        });

        if (!response.ok) {
          const result = await response.json();
          throw new Error(result.error || `${item.name}の更新に失敗しました`);
        }

        return response.json();
      });

      await Promise.all(updatePromises);
      
      setSuccessMessage(`${updatedItems.length}件の在庫を更新しました`);
      await fetchInventory(); // データを再取得
      
    } catch (err) {
      setError(err instanceof Error ? err.message : '在庫の更新に失敗しました');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (item: StockTakeItem) => {
    const newQty = parseInt(item.new_quantity) || 0;
    if (newQty < item.min_quantity) {
      return <span className="status-badge status-critical">補充必要</span>;
    } else {
      return <span className="status-badge status-sufficient">在庫あり</span>;
    }
  };

  return (
    <Layout title="在庫取り - 在庫管理システム">
      <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#1e3a8a', marginBottom: '8px' }}>
        在庫取り
      </h1>
      <p style={{ color: '#2563eb', marginBottom: '32px' }}>
        各商品の現在個数を入力して、在庫を一括更新できます
      </p>

      {error && (
        <div className="alert alert-error">
          <strong>エラー:</strong> {error}
        </div>
      )}

      {successMessage && (
        <div className="alert alert-success">
          {successMessage}
        </div>
      )}

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#1e3a8a', margin: 0 }}>
            在庫数量入力
          </h2>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={expandAll}
              className="btn"
              style={{
                background: '#10b981',
                color: 'white',
                padding: '6px 12px',
                fontSize: '12px'
              }}
            >
              すべて展開
            </button>
            <button
              onClick={collapseAll}
              className="btn"
              style={{
                background: '#f59e0b',
                color: 'white',
                padding: '6px 12px',
                fontSize: '12px'
              }}
            >
              すべて縮小
            </button>
            <button
              onClick={handleComplete}
              disabled={isSubmitting}
              className="btn"
              style={{
                background: '#2563eb',
                color: 'white',
                padding: '6px 16px',
                fontSize: '12px',
                fontWeight: '600'
              }}
            >
              {isSubmitting ? '更新中...' : '更新'}
            </button>
          </div>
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
        ) : stockTakeItems.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            登録されている在庫はありません
          </div>
        ) : (
          <div>
            {Object.keys(groupedItems).map((location) => {
              const locationItems = groupedItems[location];
              const isExpanded = expandedLocations.has(location);
              const criticalCount = locationItems.filter(item => {
                const newQty = parseInt(item.new_quantity) || 0;
                return newQty < item.min_quantity;
              }).length;
              
              return (
                <div 
                  key={location}
                  style={{ 
                    marginBottom: '16px',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    overflow: 'hidden'
                  }}
                >
                  <div
                    onClick={() => toggleLocation(location)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 16px',
                      background: isExpanded ? '#eff6ff' : '#f8fafc',
                      borderBottom: isExpanded ? '1px solid #e5e7eb' : 'none',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.background = isExpanded ? '#dbeafe' : '#f1f5f9';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.background = isExpanded ? '#eff6ff' : '#f8fafc';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{
                        transition: 'transform 0.2s ease',
                        transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                        fontSize: '16px',
                        color: '#6b7280'
                      }}>
                        ▶
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '18px' }}>📍</span>
                        <span style={{ fontSize: '16px', fontWeight: '600', color: '#1f2937' }}>
                          {location}
                        </span>
                      </div>
                    </div>
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        {criticalCount > 0 && (
                          <span style={{
                            background: '#fee2e2',
                            color: '#991b1b',
                            padding: '2px 6px',
                            borderRadius: '10px',
                            fontSize: '11px',
                            fontWeight: '500'
                          }}>
                            補充必要 {criticalCount}
                          </span>
                        )}
                      </div>
                      <span style={{
                        background: '#e5e7eb',
                        color: '#374151',
                        padding: '4px 8px',
                        borderRadius: '12px',
                        fontSize: '12px',
                        fontWeight: '500'
                      }}>
                        {locationItems.length}件
                      </span>
                    </div>
                  </div>
                  
                  {isExpanded && (
                    <div style={{ 
                      animation: 'slideDown 0.2s ease',
                      background: 'white'
                    }}>
                      <style jsx>{`
                        @keyframes slideDown {
                          from {
                            opacity: 0;
                            max-height: 0;
                          }
                          to {
                            opacity: 1;
                            max-height: 1000px;
                          }
                        }
                      `}</style>
                      <div style={{ overflowX: 'auto', padding: '0 16px 16px 16px' }}>
                        <table className="table" style={{ margin: 0 }}>
                          <thead>
                            <tr>
                              <th>商品名</th>
                              <th>現在個数</th>
                              <th>新しい個数</th>
                              <th>下限個数</th>
                              <th>状態</th>
                            </tr>
                          </thead>
                          <tbody>
                            {locationItems.map((item) => (
                              <tr key={item.id}>
                                <td style={{ fontWeight: '500' }}>{item.name}</td>
                                <td>{item.current_quantity}</td>
                                <td>
                                  <input
                                    type="number"
                                    value={item.new_quantity}
                                    onChange={(e) => handleQuantityChange(item.id, e.target.value)}
                                    style={{
                                      width: '80px',
                                      padding: '4px 8px',
                                      border: '1px solid #d1d5db',
                                      borderRadius: '4px',
                                      fontSize: '14px'
                                    }}
                                    min="0"
                                  />
                                </td>
                                <td>{item.min_quantity}</td>
                                <td>{getStatusBadge(item)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}