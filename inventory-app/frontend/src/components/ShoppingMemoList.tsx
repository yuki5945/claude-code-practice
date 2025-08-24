'use client';

import { ShoppingMemoItem } from '@/lib/api';

interface ShoppingMemoListProps {
  items: ShoppingMemoItem[];
  onDeleteItem: (id: number) => void;
  isDeleting: number | null;
}

export default function ShoppingMemoList({ items, onDeleteItem, isDeleting }: ShoppingMemoListProps) {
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

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-lg font-semibold text-blue-900 mb-4">買い物メモ</h2>
        <div className="text-center py-8">
          <div className="text-gray-400 mb-4">
            <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <p className="text-gray-500">買い物メモはありません</p>
          <p className="text-sm text-gray-400 mt-1">
            在庫が下限に達すると自動的にメモが追加されます
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-blue-900">買い物メモ</h2>
        <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
          {items.length}件
        </span>
      </div>
      
      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between p-4 bg-red-50 border border-red-200 rounded-lg"
          >
            <div className="flex-1">
              <div className="flex items-center">
                <div className="w-2 h-2 bg-red-400 rounded-full mr-3"></div>
                <span className="font-medium text-red-800">{item.item_name}</span>
              </div>
              <p className="text-sm text-red-600 mt-1 ml-5">
                追加日時: {formatDate(item.created_at)}
              </p>
            </div>
            
            <button
              onClick={() => onDeleteItem(item.id)}
              disabled={isDeleting === item.id}
              className="ml-4 px-3 py-1 text-sm text-red-600 hover:text-red-800 hover:bg-red-100 rounded transition-colors disabled:opacity-50"
            >
              {isDeleting === item.id ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600 mr-1"></div>
                  削除中
                </div>
              ) : (
                '削除'
              )}
            </button>
          </div>
        ))}
      </div>
      
      <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-sm text-blue-700">
          <strong>ヒント:</strong> 商品を購入したら、該当するメモを削除してください。
        </p>
      </div>
    </div>
  );
}