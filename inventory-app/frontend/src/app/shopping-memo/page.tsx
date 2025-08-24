'use client';

import { useState, useEffect } from 'react';
import { api, ShoppingMemoItem } from '@/lib/api';
import ShoppingMemoList from '@/components/ShoppingMemoList';

export default function ShoppingMemoPage() {
  const [items, setItems] = useState<ShoppingMemoItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchShoppingMemo = async () => {
    try {
      setError('');
      const data = await api.getShoppingMemo();
      setItems(data);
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
      await fetchShoppingMemo(); // リストを更新
    } catch (err) {
      setError(err instanceof Error ? err.message : 'メモの削除に失敗しました');
    } finally {
      setDeletingId(null);
    }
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
        <h1 className="text-2xl font-bold text-blue-900">買い物メモ</h1>
        <p className="text-blue-700 mt-1">
          在庫が下限に達した商品が自動的に追加されます
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6">
          <p className="font-semibold">エラーが発生しました</p>
          <p>{error}</p>
          <button
            onClick={fetchShoppingMemo}
            className="mt-2 text-sm underline hover:no-underline"
          >
            再試行
          </button>
        </div>
      )}

      <ShoppingMemoList
        items={items}
        onDeleteItem={handleDeleteItem}
        isDeleting={deletingId}
      />
    </div>
  );
}