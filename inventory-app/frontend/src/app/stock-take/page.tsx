'use client';

import { useState, useEffect } from 'react';
import { api, InventoryItem } from '@/lib/api';
import StockTakeForm from '@/components/StockTakeForm';
import InventoryList from '@/components/InventoryList';

export default function StockTakePage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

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

  const handleStockTaken = () => {
    fetchInventory();
  };

  if (isLoading) {
    return (
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-blue-900">在庫取り</h1>
        <p className="text-blue-700 mt-1">登録された在庫から商品を取り出すことができます</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6">
          <p className="font-semibold">エラーが発生しました</p>
          <p>{error}</p>
          <button
            onClick={fetchInventory}
            className="mt-2 text-sm underline hover:no-underline"
          >
            再試行
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <StockTakeForm onStockTaken={handleStockTaken} />
        <div className="lg:row-span-2">
          <InventoryList items={items} />
        </div>
      </div>
    </div>
  );
}