import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';

interface LayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function Layout({ children, title = '在庫管理システム' }: LayoutProps) {
  const router = useRouter();

  const isActive = (path: string) => {
    return router.pathname === path;
  };

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content="在庫管理と買い物メモの機能を持つアプリケーション" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      
      <style jsx global>{`
        body {
          margin: 0;
          font-family: system-ui, -apple-system, sans-serif;
          background: linear-gradient(to bottom right, #eff6ff, white);
          min-height: 100vh;
        }
        * {
          box-sizing: border-box;
        }
        .nav {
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
        .nav h1 {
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
          transition: all 0.2s;
        }
        .nav-links a:hover {
          color: #1e40af;
          background: #f3f4f6;
        }
        .nav-links a.active {
          background: #2563eb;
          color: white;
        }
        .main {
          max-width: 1200px;
          margin: 0 auto;
          padding: 24px 20px;
        }
        .card {
          background: white;
          border-radius: 8px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
          border: 1px solid #e5e7eb;
          padding: 24px;
          margin-bottom: 24px;
        }
        .btn {
          display: inline-block;
          padding: 8px 16px;
          border-radius: 6px;
          border: none;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          text-decoration: none;
          transition: all 0.2s;
        }
        .btn-primary {
          background: #2563eb;
          color: white;
        }
        .btn-primary:hover {
          background: #1e40af;
        }
        .btn-danger {
          background: #dc2626;
          color: white;
        }
        .btn-danger:hover {
          background: #b91c1c;
        }
        .form-group {
          margin-bottom: 16px;
        }
        .form-label {
          display: block;
          font-size: 14px;
          font-weight: 500;
          color: #1e40af;
          margin-bottom: 4px;
        }
        .form-input {
          width: 100%;
          padding: 8px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 14px;
        }
        .form-input:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 1px #2563eb;
        }
        .table {
          width: 100%;
          border-collapse: collapse;
        }
        .table th,
        .table td {
          padding: 12px;
          text-align: left;
          border-bottom: 1px solid #e5e7eb;
        }
        .table th {
          background: #f9fafb;
          font-weight: 600;
          color: #1f2937;
        }
        .status-badge {
          display: inline-block;
          padding: 2px 8px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: 500;
        }
        .status-sufficient {
          background: #d1fae5;
          color: #065f46;
        }
        .status-warning {
          background: #fef3c7;
          color: #92400e;
        }
        .status-critical {
          background: #fee2e2;
          color: #991b1b;
        }
        .alert {
          padding: 12px 16px;
          border-radius: 6px;
          margin-bottom: 16px;
        }
        .alert-error {
          background: #fee2e2;
          border: 1px solid #fecaca;
          color: #991b1b;
        }
        .alert-success {
          background: #d1fae5;
          border: 1px solid #a7f3d0;
          color: #065f46;
        }
        .grid {
          display: grid;
          gap: 16px;
        }
        .grid-2 {
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        }
        .grid-4 {
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        }
      `}</style>

      <nav className="nav">
        <div className="nav-container">
          <h1>在庫管理システム</h1>
          <div className="nav-links">
            <Link href="/" className={isActive('/') ? 'active' : ''}>
              在庫管理
            </Link>
            <Link href="/stock-take" className={isActive('/stock-take') ? 'active' : ''}>
              在庫取り
            </Link>
            <Link href="/shopping-memo" className={isActive('/shopping-memo') ? 'active' : ''}>
              買い物メモ
            </Link>
          </div>
        </div>
      </nav>

      <main className="main">
        {children}
      </main>
    </>
  );
}