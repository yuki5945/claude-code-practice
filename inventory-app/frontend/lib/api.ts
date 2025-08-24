const API_BASE_URL = 'http://localhost:3001/api';

export interface InventoryItem {
  id: number;
  name: string;
  location: string;
  current_quantity: number;
  min_quantity: number;
}

export interface ShoppingMemoItem {
  id: number;
  item_name: string;
  created_at: string;
}

export const api = {
  // 在庫関連
  async getInventory(): Promise<InventoryItem[]> {
    const response = await fetch(`${API_BASE_URL}/inventory`);
    if (!response.ok) throw new Error('在庫データの取得に失敗しました');
    return response.json();
  },

  async addInventory(item: Omit<InventoryItem, 'id'>): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/inventory`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || '在庫の追加に失敗しました');
    }
  },

  async updateInventoryQuantity(id: number, quantityTaken: number): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/inventory/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity_taken: quantityTaken }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || '在庫の更新に失敗しました');
    }
  },

  async editInventory(id: number, item: Omit<InventoryItem, 'id'>): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/inventory/${id}/edit`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || '在庫の編集に失敗しました');
    }
  },

  async deleteInventory(id: number): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/inventory/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || '在庫の削除に失敗しました');
    }
  },

  // 買い物メモ関連
  async getShoppingMemo(): Promise<ShoppingMemoItem[]> {
    const response = await fetch(`${API_BASE_URL}/shopping-memo`);
    if (!response.ok) throw new Error('買い物メモの取得に失敗しました');
    return response.json();
  },

  async deleteShoppingMemo(id: number): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/shopping-memo/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('買い物メモの削除に失敗しました');
  },
};