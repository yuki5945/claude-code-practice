'use client';

import { useState } from 'react';
import { api } from '@/lib/api';

interface InventoryFormProps {
  onItemAdded: () => void;
}

export default function InventoryForm({ onItemAdded }: InventoryFormProps) {
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [currentQuantity, setCurrentQuantity] = useState('');
  const [minQuantity, setMinQuantity] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await api.addInventory({
        name,
        location,
        current_quantity: parseInt(currentQuantity),
        min_quantity: parseInt(minQuantity),
      });
      
      // フォームをリセット
      setName('');
      setLocation('');
      setCurrentQuantity('');
      setMinQuantity('');
      
      onItemAdded();
    } catch (err) {
      setError(err instanceof Error ? err.message : '登録に失敗しました');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-6">
      <h2 className="text-lg font-semibold text-blue-900 mb-4">新規在庫登録</h2>
      
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-blue-800 mb-1">
            商品名
          </label>
          <input
            type="text"
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full px-3 py-2 border border-blue-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="商品名を入力"
          />
        </div>
        
        <div>
          <label htmlFor="location" className="block text-sm font-medium text-blue-800 mb-1">
            場所
          </label>
          <input
            type="text"
            id="location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            required
            className="w-full px-3 py-2 border border-blue-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="保管場所を入力"
          />
        </div>
        
        <div>
          <label htmlFor="currentQuantity" className="block text-sm font-medium text-blue-800 mb-1">
            現在個数
          </label>
          <input
            type="number"
            id="currentQuantity"
            value={currentQuantity}
            onChange={(e) => setCurrentQuantity(e.target.value)}
            required
            min="0"
            className="w-full px-3 py-2 border border-blue-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="個数"
          />
        </div>
        
        <div>
          <label htmlFor="minQuantity" className="block text-sm font-medium text-blue-800 mb-1">
            下限個数
          </label>
          <input
            type="number"
            id="minQuantity"
            value={minQuantity}
            onChange={(e) => setMinQuantity(e.target.value)}
            required
            min="0"
            className="w-full px-3 py-2 border border-blue-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="下限個数"
          />
        </div>
        
        <div className="md:col-span-2 lg:col-span-4">
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-2 px-4 rounded-md transition duration-200"
          >
            {isLoading ? '登録中...' : '登録'}
          </button>
        </div>
      </form>
    </div>
  );
}