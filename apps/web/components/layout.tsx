'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { logout } from '@/lib/api';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    setToken(typeof window !== 'undefined' ? localStorage.getItem('token') : null);
  }, [pathname]);

  const isAuthPage = pathname === '/login' || pathname === '/register';
  if (isAuthPage) return <>{children}</>;

  const nav = [
    { href: '/', label: '首页' },
    { href: '/chat', label: 'AI 对话' },
    { href: '/search', label: '搜索' },
    { href: '/graph', label: '图谱' },
    { href: '/profile', label: '我的' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <header
        style={{
          background: 'white',
          borderBottom: '1px solid #e2e8f0',
          padding: '0.75rem 1rem',
          position: 'sticky',
          top: 0,
          zIndex: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ fontWeight: 700, color: '#0f172a' }}>医药助手</div>
          <nav style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            {nav.map((i) => (
              <Link
                key={i.href}
                href={i.href}
                style={{
                  textDecoration: 'none',
                  color: pathname === i.href ? '#1e40af' : '#334155',
                  fontWeight: pathname === i.href ? 600 : 400,
                }}
              >
                {i.label}
              </Link>
            ))}
          </nav>
          <div>
            {token ? (
              <button
                onClick={() => {
                  logout();
                  setToken(null);
                  router.push('/login');
                  router.refresh();
                }}
                style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #e2e8f0', background: 'white', cursor: 'pointer' }}
              >
                退出
              </button>
            ) : (
              <Link href="/login" style={{ color: '#1e40af', textDecoration: 'none' }}>登录</Link>
            )}
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1100, margin: '0 auto', padding: '1.5rem 1rem' }}>{children}</main>
    </div>
  );
}


