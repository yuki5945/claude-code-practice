'use client';

import { useState, useEffect } from 'react';
import { api, InventoryItem } from '@/lib/api';

interface StockTakeFormProps {
  onStockTaken: () => void;
}

export default function StockTakeForm({ onStockTaken }: StockTakeFormProps) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [quantityTaken, setQuantityTaken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const data = await api.getInventory();
        setItems(data);
      } catch (err) {
        setError('在庫データの取得に失敗しました');
      }
    };
    fetchItems();
  }, []);

  const selectedItem = items.find(item => item.id === parseInt(selectedItemId));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setIsLoading(true);

    try {
      await api.updateInventoryQuantity(parseInt(selectedItemId), parseInt(quantityTaken));
      
      setSelectedItemId('');
      setQuantityTaken('');
      setSuccessMessage('在庫が正常に更新されました');
      
      onStockTaken();
      
      // 在庫リストを再取得
      const updatedItems = await api.getInventory();
      setItems(updatedItems);
    } catch (err) {
      setError(err instanceof Error ? err.message : '在庫の更新に失敗しました');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-lg font-semibold text-blue-900 mb-4">在庫取り</h2>
      
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}
      
      {successMessage && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4">
          {successMessage}
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="item" className="block text-sm font-medium text-blue-800 mb-1">
            商品を選択
          </label>
          <select
            id="item"
            value={selectedItemId}
            onChange={(e) => setSelectedItemId(e.target.value)}
            required
            className="w-full px-3 py-2 border border-blue-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">商品を選択してください</option>
            {items.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} (現在: {item.current_quantity}個)
              </option>
            ))}
          </select>
        </div>
        
        {selectedItem && (
          <div className="bg-blue-50 p-4 rounded-md">
            <h3 className="font-semibold text-blue-900 mb-2">選択された商品情報</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-blue-700 font-medium">商品名:</span> {selectedItem.name}
              </div>
              <div>
                <span className="text-blue-700 font-medium">場所:</span> {selectedItem.location}
              </div>
              <div>
                <span className="text-blue-700 font-medium">現在個数:</span> {selectedItem.current_quantity}個
              </div>
              <div>
                <span className="text-blue-700 font-medium">下限個数:</span> {selectedItem.min_quantity}個
              </div>
            </div>
          </div>
        )}
        
        <div>
          <label htmlFor="quantity" className="block text-sm font-medium text-blue-800 mb-1">
            取り出す数量
          </label>
          <input
            type="number"
            id="quantity"
            value={quantityTaken}
            onChange={(e) => setQuantityTaken(e.target.value)}
            required
            min="1"
            max={selectedItem?.current_quantity || undefined}
            className="w-full px-3 py-2 border border-blue-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="取り出す個数を入力"
          />
          {selectedItem && parseInt(quantityTaken) > selectedItem.current_quantity && (
            <p className="text-red-600 text-sm mt-1">
              在庫数を超えています（最大: {selectedItem.current_quantity}個）
            </p>
          )}
        </div>
        
        <button
          type="submit"
          disabled={isLoading || !selectedItemId || !quantityTaken}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-2 px-4 rounded-md transition duration-200"
        >
          {isLoading ? '更新中...' : '在庫を取り出す'}
        </button>
      </form>
    </div>
  );
}