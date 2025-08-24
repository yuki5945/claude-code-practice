const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 3001;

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

// HTTPレスポンスを送信
const sendResponse = (res, statusCode, data) => {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
};

// リクエストボディを読み込み
const getRequestBody = (req) => {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
  });
};

// サーバー作成
const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const method = req.method;
  const pathname = parsedUrl.pathname;

  // CORS preflight request
  if (method === 'OPTIONS') {
    res.writeHead(200, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  try {
    console.log(`${method} ${pathname}`); // デバッグログ
    if (pathname === '/api/inventory' && method === 'GET') {
      // 在庫一覧取得
      const inventory = readInventory();
      sendResponse(res, 200, inventory);
    } else if (pathname === '/api/inventory' && method === 'POST') {
      // 在庫追加
      const body = await getRequestBody(req);
      const { name, location, current_quantity, min_quantity } = body;
      
      if (!name || !location || current_quantity === undefined || min_quantity === undefined) {
        sendResponse(res, 400, { error: '全ての項目を入力してください' });
        return;
      }
      
      const inventory = readInventory();
      
      // 同じ名前の商品がすでに存在するかチェック
      if (inventory.find(item => item.name === name)) {
        sendResponse(res, 409, { error: 'すでに同じ名前の商品が登録されています' });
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
      
      sendResponse(res, 201, { id: newItem.id, message: '在庫が登録されました' });
    } else if (pathname.match(/^\/api\/inventory\/(\d+)$/) && method === 'PUT') {
      // 在庫更新
      const id = parseInt(pathname.split('/')[3]);
      const body = await getRequestBody(req);
      const { quantity_taken, current_quantity } = body;
      
      // デバッグログ追加
      console.log('PUT request body:', body);
      console.log('current_quantity:', current_quantity, 'quantity_taken:', quantity_taken);
      
      const inventory = readInventory();
      const itemIndex = inventory.findIndex(item => item.id === id);
      
      if (itemIndex === -1) {
        sendResponse(res, 404, { error: '在庫が見つかりません' });
        return;
      }
      
      const item = inventory[itemIndex];
      let newQuantity;
      
      if (current_quantity !== undefined) {
        // 新しい在庫取りページ: 直接在庫数を設定
        newQuantity = parseInt(current_quantity);
        console.log('Parsed current_quantity:', newQuantity);
        if (isNaN(newQuantity) || newQuantity < 0) {
          sendResponse(res, 400, { error: '在庫数は0以上の数値である必要があります' });
          return;
        }
      } else if (quantity_taken !== undefined) {
        // 旧在庫取りページ: 取り出し数量を減算
        if (quantity_taken <= 0) {
          sendResponse(res, 400, { error: '取り出す数量を正しく入力してください' });
          return;
        }
        
        newQuantity = item.current_quantity - parseInt(quantity_taken);
        
        if (newQuantity < 0) {
          sendResponse(res, 400, { error: '在庫が足りません' });
          return;
        }
      } else {
        sendResponse(res, 400, { error: 'quantity_taken または current_quantity が必要です' });
        return;
      }
      
      // 在庫を更新
      inventory[itemIndex].current_quantity = newQuantity;
      writeInventory(inventory);
      
      // 下限を下回った場合は買い物メモに追加
      let addedToShoppingMemo = false;
      if (newQuantity < item.min_quantity) {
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
      
      sendResponse(res, 200, {
        message: '在庫が更新されました',
        new_quantity: newQuantity,
        added_to_shopping_memo: addedToShoppingMemo
      });
    } else if (pathname.match(/^\/api\/inventory\/(\d+)$/) && method === 'DELETE') {
      // 在庫削除
      const id = parseInt(pathname.split('/')[3]);
      const inventory = readInventory();
      const filteredInventory = inventory.filter(item => item.id !== id);
      
      writeInventory(filteredInventory);
      sendResponse(res, 200, { message: '在庫が削除されました' });
    } else if (pathname.match(/^\/api\/inventory\/(\d+)\/edit$/) && method === 'PUT') {
      // 在庫編集
      const id = parseInt(pathname.split('/')[3]);
      const body = await getRequestBody(req);
      const { name, location, current_quantity, min_quantity } = body;
      
      if (!name || !location || current_quantity === undefined || min_quantity === undefined) {
        sendResponse(res, 400, { error: '全ての項目を入力してください' });
        return;
      }
      
      const inventory = readInventory();
      const itemIndex = inventory.findIndex(item => item.id === id);
      
      if (itemIndex === -1) {
        sendResponse(res, 404, { error: '在庫が見つかりません' });
        return;
      }
      
      // 名前が変更された場合、重複チェック
      if (inventory[itemIndex].name !== name) {
        if (inventory.find(item => item.name === name && item.id !== id)) {
          sendResponse(res, 409, { error: 'すでに同じ名前の商品が登録されています' });
          return;
        }
      }
      
      // 在庫を更新
      inventory[itemIndex] = {
        ...inventory[itemIndex],
        name,
        location,
        current_quantity: parseInt(current_quantity),
        min_quantity: parseInt(min_quantity)
      };
      
      writeInventory(inventory);
      sendResponse(res, 200, { message: '在庫が更新されました', item: inventory[itemIndex] });
    } else if (pathname === '/api/shopping-memo' && method === 'GET') {
      // 買い物メモ取得
      const shoppingMemo = readShoppingMemo();
      sendResponse(res, 200, shoppingMemo);
    } else if (pathname.match(/^\/api\/shopping-memo\/(\d+)$/) && method === 'DELETE') {
      // 買い物メモ削除
      const id = parseInt(pathname.split('/')[3]);
      const shoppingMemo = readShoppingMemo();
      const filteredMemo = shoppingMemo.filter(item => item.id !== id);
      
      writeShoppingMemo(filteredMemo);
      sendResponse(res, 200, { message: 'メモが削除されました' });
    } else {
      sendResponse(res, 404, { error: 'Not Found' });
    }
  } catch (err) {
    console.error('Error:', err);
    sendResponse(res, 500, { error: err.message });
  }
});

// データファイル初期化
initDataFiles();

server.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});