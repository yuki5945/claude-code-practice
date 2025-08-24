const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// データファイルのパス
const INVENTORY_FILE = path.join(__dirname, 'inventory.json');
const SHOPPING_MEMO_FILE = path.join(__dirname, 'shopping_memo.json');

// データファイルを初期化
const initDataFiles = () => {
  if (!fs.existsSync(INVENTORY_FILE)) {
    fs.writeFileSync(INVENTORY_FILE, JSON.stringify([]));
  }
  if (!fs.existsSync(SHOPPING_MEMO_FILE)) {
    fs.writeFileSync(SHOPPING_MEMO_FILE, JSON.stringify([]));
  }
};

// データ読み込み
const readInventory = () => {
  try {
    const data = fs.readFileSync(INVENTORY_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
};

const readShoppingMemo = () => {
  try {
    const data = fs.readFileSync(SHOPPING_MEMO_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
};

// データ書き込み
const writeInventory = (data) => {
  fs.writeFileSync(INVENTORY_FILE, JSON.stringify(data, null, 2));
};

const writeShoppingMemo = (data) => {
  fs.writeFileSync(SHOPPING_MEMO_FILE, JSON.stringify(data, null, 2));
};

// IDを生成
const generateId = (items) => {
  return items.length > 0 ? Math.max(...items.map(item => item.id)) + 1 : 1;
};

// データファイル初期化
initDataFiles();

// 在庫一覧取得
app.get('/api/inventory', (req, res) => {
  try {
    const inventory = readInventory();
    res.json(inventory);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 在庫追加
app.post('/api/inventory', (req, res) => {
  const { name, location, current_quantity, min_quantity } = req.body;
  
  if (!name || !location || current_quantity === undefined || min_quantity === undefined) {
    res.status(400).json({ error: '全ての項目を入力してください' });
    return;
  }
  
  try {
    const inventory = readInventory();
    
    // 同じ名前の商品がすでに存在するかチェック
    if (inventory.find(item => item.name === name)) {
      res.status(409).json({ error: 'すでに同じ名前の商品が登録されています' });
      return;
    }
    
    const newItem = {
      id: generateId(inventory),
      name,
      location,
      current_quantity: parseInt(current_quantity),
      min_quantity: parseInt(min_quantity)
    };
    
    inventory.push(newItem);
    writeInventory(inventory);
    
    res.json({ id: newItem.id, message: '在庫が登録されました' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 在庫取り（数量更新）
app.put('/api/inventory/:id', (req, res) => {
  const { id } = req.params;
  const { quantity_taken } = req.body;
  
  if (quantity_taken === undefined || quantity_taken <= 0) {
    res.status(400).json({ error: '取り出す数量を正しく入力してください' });
    return;
  }
  
  try {
    const inventory = readInventory();
    const itemIndex = inventory.findIndex(item => item.id === parseInt(id));
    
    if (itemIndex === -1) {
      res.status(404).json({ error: '在庫が見つかりません' });
      return;
    }
    
    const item = inventory[itemIndex];
    const newQuantity = item.current_quantity - parseInt(quantity_taken);
    
    if (newQuantity < 0) {
      res.status(400).json({ error: '在庫が足りません' });
      return;
    }
    
    // 在庫を更新
    inventory[itemIndex].current_quantity = newQuantity;
    writeInventory(inventory);
    
    // 下限に達した場合は買い物メモに追加
    let addedToShoppingMemo = false;
    if (newQuantity <= item.min_quantity) {
      const shoppingMemo = readShoppingMemo();
      const newMemo = {
        id: generateId(shoppingMemo),
        item_name: item.name,
        created_at: new Date().toISOString()
      };
      shoppingMemo.push(newMemo);
      writeShoppingMemo(shoppingMemo);
      addedToShoppingMemo = true;
    }
    
    res.json({
      message: '在庫が更新されました',
      new_quantity: newQuantity,
      added_to_shopping_memo: addedToShoppingMemo
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 買い物メモ取得
app.get('/api/shopping-memo', (req, res) => {
  try {
    const shoppingMemo = readShoppingMemo();
    res.json(shoppingMemo);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 買い物メモ削除
app.delete('/api/shopping-memo/:id', (req, res) => {
  const { id } = req.params;
  
  try {
    const shoppingMemo = readShoppingMemo();
    const filteredMemo = shoppingMemo.filter(item => item.id !== parseInt(id));
    
    writeShoppingMemo(filteredMemo);
    res.json({ message: 'メモが削除されました' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});