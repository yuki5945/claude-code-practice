import { useState, useEffect, useMemo } from 'react';
import Layout from '../components/Layout';
import { api, InventoryItem } from '../lib/api';

interface EditingItem {
  id: number;
  name: string;
  location: string;
  current_quantity: string;
  min_quantity: string;
}

export default function Home() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    current_quantity: '',
    min_quantity: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [editingItem, setEditingItem] = useState<EditingItem | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'grouped' | 'list'>('grouped');
  const [expandedLocations, setExpandedLocations] = useState<Set<string>>(new Set());
  const [locationOrder, setLocationOrder] = useState<string[]>([]);
  const [draggedLocation, setDraggedLocation] = useState<string | null>(null);
  const [dropZone, setDropZone] = useState<{location: string, position: 'before' | 'after'} | null>(null);
  const [dropZoneTimeout, setDropZoneTimeout] = useState<NodeJS.Timeout | null>(null);

  const fetchInventory = async () => {
    try {
      setError('');
      const data = await api.getInventory();
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'データの取得に失敗しました');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  // 場所の順番を初期化・更新
  useEffect(() => {
    if (items.length > 0) {
      const currentLocations = [...new Set(items.map(item => item.location))];
      
      // 新しい場所があるかチェック
      const newLocations = currentLocations.filter(loc => !locationOrder.includes(loc));
      
      if (newLocations.length > 0) {
        // 新しい場所を既存の順番に追加
        setLocationOrder(prev => [...prev, ...newLocations]);
      }
      
      // 初回のみ全体を設定
      if (locationOrder.length === 0 && currentLocations.length > 0) {
        setLocationOrder(currentLocations);
      }
    }
  }, [items]); // locationOrderを依存関係から除去

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setIsSubmitting(true);

    try {
      await api.addInventory({
        name: formData.name,
        location: formData.location,
        current_quantity: parseInt(formData.current_quantity),
        min_quantity: parseInt(formData.min_quantity),
      });
      
      setFormData({ name: '', location: '', current_quantity: '', min_quantity: '' });
      setSuccessMessage('在庫が正常に登録されました');
      await fetchInventory();
    } catch (err) {
      setError(err instanceof Error ? err.message : '登録に失敗しました');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    
    setError('');
    setSuccessMessage('');

    try {
      await api.editInventory(editingItem.id, {
        name: editingItem.name,
        location: editingItem.location,
        current_quantity: parseInt(editingItem.current_quantity),
        min_quantity: parseInt(editingItem.min_quantity),
      });
      
      setEditingItem(null);
      setSuccessMessage('在庫が正常に更新されました');
      await fetchInventory();
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新に失敗しました');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('この在庫を削除してもよろしいですか？')) return;
    
    setDeletingId(id);
    try {
      await api.deleteInventory(id);
      setSuccessMessage('在庫が削除されました');
      await fetchInventory();
    } catch (err) {
      setError(err instanceof Error ? err.message : '削除に失敗しました');
    } finally {
      setDeletingId(null);
    }
  };

  const startEdit = (item: InventoryItem) => {
    setEditingItem({
      id: item.id,
      name: item.name,
      location: item.location,
      current_quantity: item.current_quantity.toString(),
      min_quantity: item.min_quantity.toString()
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleEditInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!editingItem) return;
    const { name, value } = e.target;
    setEditingItem(prev => prev ? ({ ...prev, [name]: value }) : null);
  };

  const getStatusBadge = (item: InventoryItem) => {
    if (item.current_quantity < item.min_quantity) {
      return <span className="status-badge status-critical">補充必要</span>;
    } else {
      return <span className="status-badge status-sufficient">在庫あり</span>;
    }
  };

  // 場所ごとにグルーピング（useMemoで最適化）
  const groupedItems = useMemo(() => {
    return items.reduce((groups, item) => {
      const location = item.location;
      if (!groups[location]) {
        groups[location] = [];
      }
      groups[location].push(item);
      return groups;
    }, {} as Record<string, InventoryItem[]>);
  }, [items]);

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

  // ドラッグ開始
  const handleDragStart = (e: React.DragEvent, location: string) => {
    console.log('=== DRAG START ===', location);
    setDraggedLocation(location);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', location);
  };

  // シンプルなドラッグオーバー処理
  const handleDragOver = (e: React.DragEvent, targetLocation: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    console.log('=== DRAG OVER ===', targetLocation, 'from', draggedLocation);
    
    if (draggedLocation && draggedLocation !== targetLocation) {
      const draggedIndex = locationOrder.indexOf(draggedLocation);
      const targetIndex = locationOrder.indexOf(targetLocation);
      const filteredLocations = locationOrder.filter(loc => groupedItems[loc] && groupedItems[loc].length > 0);
      const isLastElement = targetIndex === filteredLocations.length - 1;
      
      console.log('Indices for hover:', draggedIndex, targetIndex, 'isLast:', isLastElement);
      
      // マウス位置で上半分か下半分かを判定
      const rect = e.currentTarget.getBoundingClientRect();
      const mouseY = e.clientY - rect.top;
      const elementHeight = rect.height;
      const isUpperHalf = mouseY < elementHeight / 2;
      
      const position = isUpperHalf ? 'before' : 'after';
      
      // 隣接する要素の場合の処理
      if (Math.abs(draggedIndex - targetIndex) === 1) {
        // 隣接要素でも最後の要素の下半分なら許可
        if (isLastElement && !isUpperHalf) {
          console.log('Setting drop zone for last element after:', targetLocation);
          setDropZoneStable({ location: targetLocation, position: 'after' });
        } else {
          console.log('Adjacent elements, no drop zone');
          setDropZoneStable(null);
        }
      } else if (Math.abs(draggedIndex - targetIndex) > 1) {
        console.log('Setting drop zone for:', targetLocation, position);
        setDropZoneStable({ location: targetLocation, position });
      } else {
        setDropZoneStable(null);
      }
    }
  };

  // シンプルなドロップ処理
  const handleDrop = (e: React.DragEvent, targetLocation: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    const draggedLoc = draggedLocation || e.dataTransfer.getData('text/plain');
    console.log('=== DROP ===', draggedLoc, '->', targetLocation);
    
    setDropZone(null);
    
    if (!draggedLoc || draggedLoc === targetLocation) {
      setDraggedLocation(null);
      return;
    }

    const currentOrder = [...locationOrder];
    const draggedIndex = currentOrder.indexOf(draggedLoc);
    const targetIndex = currentOrder.indexOf(targetLocation);

    console.log('Indices:', draggedIndex, targetIndex);

    if (draggedIndex === -1 || targetIndex === -1) {
      console.log('Index not found:', draggedIndex, targetIndex);
      setDraggedLocation(null);
      return;
    }

    // 正確な挿入位置を計算
    // まずドラッグされた要素を削除
    currentOrder.splice(draggedIndex, 1);
    
    // 削除による影響を考慮してターゲットインデックスを調整
    let insertIndex = targetIndex;
    if (draggedIndex < targetIndex) {
      insertIndex = targetIndex - 1; // 前から削除したので1つ前にずれる
    }
    
    // dropZoneのpositionに基づいて挿入位置を決定
    if (dropZone && dropZone.position === 'after') {
      insertIndex = insertIndex + 1; // 後ろに挿入
    }
    
    // 挿入
    currentOrder.splice(insertIndex, 0, draggedLoc);

    console.log('New order:', currentOrder);
    setLocationOrder(currentOrder);
    setDraggedLocation(null);
  };

  // ドラッグ終了
  const handleDragEnd = () => {
    console.log('Drag end');
    setDraggedLocation(null);
    setDropZone(null);
  };
  
  // 安定したドロップゾーン設定関数
  const setDropZoneStable = (newDropZone: {location: string, position: 'before' | 'after'} | null) => {
    if (dropZoneTimeout) {
      clearTimeout(dropZoneTimeout);
    }
    
    setDropZone(newDropZone);
  };

  // ドラッグ離脱
  const handleDragLeave = () => {
    // 少し遅延してからクリアすることで、ガクガクを防ぐ
    const timeout = setTimeout(() => {
      setDropZone(null);
    }, 50);
    setDropZoneTimeout(timeout);
  };

  const renderItemRow = (item: InventoryItem) => (
    <tr key={item.id}>
      <td style={{ fontWeight: '500' }}>{item.name}</td>
      <td>{item.location}</td>
      <td>{item.current_quantity}</td>
      <td>{item.min_quantity}</td>
      <td>{getStatusBadge(item)}</td>
      <td>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => startEdit(item)}
            className="btn"
            style={{
              background: '#059669',
              color: 'white',
              padding: '4px 8px',
              fontSize: '12px'
            }}
          >
            編集
          </button>
          <button
            onClick={() => handleDelete(item.id)}
            disabled={deletingId === item.id}
            className="btn"
            style={{
              background: '#dc2626',
              color: 'white',
              padding: '4px 8px',
              fontSize: '12px',
              opacity: deletingId === item.id ? 0.6 : 1
            }}
          >
            {deletingId === item.id ? '削除中...' : '削除'}
          </button>
        </div>
      </td>
    </tr>
  );

  return (
    <Layout title="在庫管理 - 在庫管理システム">
      <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#1e3a8a', marginBottom: '8px' }}>
        在庫管理
      </h1>
      <p style={{ color: '#2563eb', marginBottom: '32px' }}>
        商品の在庫を登録・管理できます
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
        <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#1e3a8a', marginBottom: '16px' }}>
          新規在庫登録
        </h2>
        
        <form onSubmit={handleSubmit}>
          <div className="grid grid-4">
            <div className="form-group">
              <label className="form-label">商品名</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                className="form-input"
                placeholder="商品名を入力"
                required
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">場所</label>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleInputChange}
                className="form-input"
                placeholder="保管場所を入力"
                required
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">現在個数</label>
              <input
                type="number"
                name="current_quantity"
                value={formData.current_quantity}
                onChange={handleInputChange}
                className="form-input"
                placeholder="個数"
                min="0"
                required
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">下限個数</label>
              <input
                type="number"
                name="min_quantity"
                value={formData.min_quantity}
                onChange={handleInputChange}
                className="form-input"
                placeholder="下限個数"
                min="0"
                required
              />
            </div>
          </div>
          
          <button type="submit" disabled={isSubmitting} className="btn btn-primary">
            {isSubmitting ? '登録中...' : '登録'}
          </button>
        </form>
      </div>

      {/* 編集モーダル */}
      {editingItem && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="card" style={{ width: '500px', margin: 0 }}>
            <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#1e3a8a', marginBottom: '16px' }}>
              在庫編集
            </h3>
            
            <form onSubmit={handleEdit}>
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">商品名</label>
                  <input
                    type="text"
                    name="name"
                    value={editingItem.name}
                    onChange={handleEditInputChange}
                    className="form-input"
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">場所</label>
                  <input
                    type="text"
                    name="location"
                    value={editingItem.location}
                    onChange={handleEditInputChange}
                    className="form-input"
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">現在個数</label>
                  <input
                    type="number"
                    name="current_quantity"
                    value={editingItem.current_quantity}
                    onChange={handleEditInputChange}
                    className="form-input"
                    min="0"
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">下限個数</label>
                  <input
                    type="number"
                    name="min_quantity"
                    value={editingItem.min_quantity}
                    onChange={handleEditInputChange}
                    className="form-input"
                    min="0"
                    required
                  />
                </div>
              </div>
              
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="btn"
                  style={{ background: '#6b7280', color: 'white' }}
                >
                  キャンセル
                </button>
                <button type="submit" className="btn btn-primary">
                  更新
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#1e3a8a', margin: 0 }}>
            在庫一覧
          </h2>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setViewMode('grouped')}
              className="btn"
              style={{
                background: viewMode === 'grouped' ? '#2563eb' : '#e5e7eb',
                color: viewMode === 'grouped' ? 'white' : '#374151',
                padding: '6px 12px',
                fontSize: '12px'
              }}
            >
              場所別
            </button>
            <button
              onClick={() => setViewMode('list')}
              className="btn"
              style={{
                background: viewMode === 'list' ? '#2563eb' : '#e5e7eb',
                color: viewMode === 'list' ? 'white' : '#374151',
                padding: '6px 12px',
                fontSize: '12px'
              }}
            >
              一覧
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
        ) : items.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            登録されている在庫はありません
          </div>
        ) : viewMode === 'grouped' ? (
          <div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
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
                onClick={() => {
                  const locations = Object.keys(groupedItems).sort();
                  setLocationOrder(locations);
                }}
                className="btn"
                style={{
                  background: '#8b5cf6',
                  color: 'white',
                  padding: '6px 12px',
                  fontSize: '12px'
                }}
              >
                順番リセット
              </button>
            </div>

            <div 
              onDragOver={(e) => {
                e.preventDefault();
                if (!draggedLocation) return;
                
                const rect = e.currentTarget.getBoundingClientRect();
                const mouseY = e.clientY - rect.top;
                const filteredLocations = locationOrder.filter(loc => groupedItems[loc] && groupedItems[loc].length > 0);
                
                // 最上部の処理
                if (mouseY < 100 && filteredLocations.length > 0) {
                  const firstLocation = filteredLocations[0];
                  if (draggedLocation !== firstLocation) {
                    console.log('Top area drag over, setting first location');
                    setDropZoneStable({ location: firstLocation, position: 'before' });
                  }
                }
                // 最下部の処理
                else if (mouseY > rect.height - 100 && filteredLocations.length > 0) {
                  const lastLocation = filteredLocations[filteredLocations.length - 1];
                  if (draggedLocation !== lastLocation) {
                    console.log('Bottom area drag over, setting last location');
                    setDropZoneStable({ location: lastLocation, position: 'after' });
                  }
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dropZone) {
                  handleDrop(e, dropZone.location);
                }
              }}
              style={{ 
                minHeight: '400px',
                paddingTop: '50px',
                paddingBottom: '50px'
              }}
            >
            
            {/* 最上部のドロップゾーン */}
            {draggedLocation && dropZone?.position === 'before' && locationOrder.indexOf(dropZone.location) === 0 && (
              <div style={{
                height: '3px',
                background: '#3b82f6',
                marginBottom: '16px',
                borderRadius: '2px',
                boxShadow: '0 0 8px rgba(59, 130, 246, 0.5)'
              }} />
            )}
            
            {locationOrder.filter(location => groupedItems[location] && groupedItems[location].length > 0).map((location, index) => {
              const locationItems = groupedItems[location];
              const isExpanded = expandedLocations.has(location);
              const criticalCount = locationItems.filter(item => item.current_quantity < item.min_quantity).length;
              
              return (
                <div key={location}>
                  {/* 上部ドロップゾーンライン - 最初の要素の場合は表示しない */}
                  {dropZone?.location === location && dropZone.position === 'before' && index > 0 && (
                    <div style={{
                      height: '3px',
                      background: '#3b82f6',
                      marginBottom: '8px',
                      borderRadius: '2px',
                      boxShadow: '0 0 8px rgba(59, 130, 246, 0.5)'
                    }} />
                  )}
                  
                  <div 
                    onDragOver={(e) => handleDragOver(e, location)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, location)}
                    style={{ 
                      marginBottom: '16px',
                      border: draggedLocation === location ? '2px solid #2563eb' : '1px solid #e5e7eb',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      opacity: draggedLocation === location ? 0.5 : 1,
                      transition: 'all 0.2s ease',
                      minHeight: '60px', // 最小の高さを確保
                      backgroundColor: draggedLocation && draggedLocation !== location ? 'rgba(59, 130, 246, 0.05)' : 'transparent' // ドロップエリアを視覚化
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
                      <div 
                        draggable
                        onDragStart={(e) => handleDragStart(e, location)}
                        onDragEnd={handleDragEnd}
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          color: '#9ca3af',
                          fontSize: '14px',
                          cursor: 'grab'
                        }}
                        onMouseDown={(e) => {
                          e.currentTarget.style.cursor = 'grabbing';
                        }}
                        onMouseUp={(e) => {
                          e.currentTarget.style.cursor = 'grab';
                        }}
                      >
                        <span title="ドラッグして順番を変更">⋮⋮</span>
                      </div>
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
                              <th>下限個数</th>
                              <th>状態</th>
                              <th>操作</th>
                            </tr>
                          </thead>
                          <tbody>
                            {locationItems.map((item) => (
                              <tr key={item.id}>
                                <td style={{ fontWeight: '500' }}>{item.name}</td>
                                <td>{item.current_quantity}</td>
                                <td>{item.min_quantity}</td>
                                <td>{getStatusBadge(item)}</td>
                                <td>
                                  <div style={{ display: 'flex', gap: '8px' }}>
                                    <button
                                      onClick={() => startEdit(item)}
                                      className="btn"
                                      style={{
                                        background: '#059669',
                                        color: 'white',
                                        padding: '4px 8px',
                                        fontSize: '12px'
                                      }}
                                    >
                                      編集
                                    </button>
                                    <button
                                      onClick={() => handleDelete(item.id)}
                                      disabled={deletingId === item.id}
                                      className="btn"
                                      style={{
                                        background: '#dc2626',
                                        color: 'white',
                                        padding: '4px 8px',
                                        fontSize: '12px',
                                        opacity: deletingId === item.id ? 0.6 : 1
                                      }}
                                    >
                                      {deletingId === item.id ? '削除中...' : '削除'}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                  </div>
                  
                  {/* 下部ドロップゾーンライン - 最後の要素以外のみ表示 */}
                  {dropZone?.location === location && dropZone.position === 'after' && (() => {
                    const filteredLocations = locationOrder.filter(loc => groupedItems[loc] && groupedItems[loc].length > 0);
                    const lastLocation = filteredLocations[filteredLocations.length - 1];
                    return location !== lastLocation; // 最後の要素以外のみ表示
                  })() && (
                    <div style={{
                      height: '3px',
                      background: '#3b82f6',
                      marginTop: '8px',
                      borderRadius: '2px',
                      boxShadow: '0 0 8px rgba(59, 130, 246, 0.5)'
                    }} />
                  )}
                </div>
              );
            })}
            
            {/* 最下部のドロップゾーン */}
            {draggedLocation && dropZone?.position === 'after' && (() => {
              const filteredLocations = locationOrder.filter(loc => groupedItems[loc] && groupedItems[loc].length > 0);
              const lastLocation = filteredLocations[filteredLocations.length - 1];
              return dropZone.location === lastLocation;
            })() && (
              <div style={{
                height: '3px',
                background: '#3b82f6',
                marginTop: '16px',
                borderRadius: '2px',
                boxShadow: '0 0 8px rgba(59, 130, 246, 0.5)'
              }} />
            )}
            
            </div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>商品名</th>
                  <th>場所</th>
                  <th>現在個数</th>
                  <th>下限個数</th>
                  <th>状態</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {items.map(renderItemRow)}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}