# 在庫管理アプリ

## 構成
- フロントエンド: Next.js + App Router
- バックエンド: Express.js + SQLite
- スタイリング: 青と白を基調としたデザイン

## 機能
1. 在庫登録・一覧表示
2. 在庫取り
3. 買い物メモ（下限個数到達時に自動追加）

## 起動方法
```bash
# バックエンド起動
cd backend
npm install
npm run dev

# フロントエンド起動（別ターミナル）
cd frontend
npm install
npm run dev
```