export const metadata = {
  title: '在庫管理アプリ',
  description: '在庫の管理と買い物メモの機能を持つアプリケーション',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ja">
      <head>
        <style dangerouslySetInnerHTML={{
          __html: `
            body {
              margin: 0;
              font-family: system-ui, -apple-system, sans-serif;
              background: linear-gradient(to bottom right, #eff6ff, white);
              min-height: 100vh;
            }
            nav {
              background: white;
              box-shadow: 0 1px 3px rgba(0,0,0,0.1);
              border-bottom: 1px solid #dbeafe;
            }
            .nav-container {
              max-width: 1200px;
              margin: 0 auto;
              padding: 0 20px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              height: 64px;
            }
            h1 {
              font-size: 20px;
              font-weight: bold;
              color: #1e3a8a;
              margin: 0;
            }
            .nav-links {
              display: flex;
              gap: 16px;
            }
            .nav-links a {
              color: #2563eb;
              text-decoration: none;
              padding: 8px 12px;
              border-radius: 6px;
              font-size: 14px;
              font-weight: 500;
            }
            .nav-links a:hover {
              color: #1e40af;
              background: #f3f4f6;
            }
            main {
              max-width: 1200px;
              margin: 0 auto;
              padding: 24px 20px;
            }
          `
        }} />
      </head>
      <body>
        <nav>
          <div className="nav-container">
            <h1>在庫管理システム</h1>
            <div className="nav-links">
              <a href="/">在庫管理</a>
              <a href="/stock-take">在庫取り</a>
              <a href="/shopping-memo">買い物メモ</a>
            </div>
          </div>
        </nav>
        <main>
          {children}
        </main>
      </body>
    </html>
  )
}