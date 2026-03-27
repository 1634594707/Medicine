'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { logout } from '@/lib/api';

export default function Layout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    setToken(typeof window !== 'undefined' ? localStorage.getItem('token') : null);
  }, [pathname]);

  if (pathname === '/login') return <>{children}</>;

  const handleLogout = () => {
    logout();
    setToken(null);
    router.push('/login');
    router.refresh();
  };

  const nav = [
    { href: '/', label: '首页' },
    { href: '/audit', label: '审核队列' },
    { href: '/drugs', label: '药品管理' },
  ];

  if (!token) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <p>请先登录</p>
        <Link href="/login" style={{ color: '#1e40af' }}>去登录</Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside
        style={{
          width: 220,
          background: '#1e3a5f',
          color: 'white',
          padding: '1.5rem 0',
        }}
      >
        <h2 style={{ padding: '0 1rem', marginBottom: '1.5rem', fontSize: '1.1rem' }}>医生后台</h2>
        <nav>
          {nav.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              style={{
                display: 'block',
                padding: '0.5rem 1rem',
                color: pathname === href ? '#93c5fd' : 'rgba(255,255,255,0.9)',
                textDecoration: 'none',
              }}
            >
              {label}
            </Link>
          ))}
        </nav>
        <button
          onClick={handleLogout}
          style={{
            margin: '1rem',
            padding: '6px 12px',
            background: 'transparent',
            color: 'rgba(255,255,255,0.8)',
            border: '1px solid rgba(255,255,255,0.3)',
            borderRadius: 4,
            cursor: 'pointer',
          }}
        >
          退出
        </button>
      </aside>
      <main style={{ flex: 1, padding: '2rem', background: '#f8fafc' }}>
        {children}
      </main>
    </div>
  );
}
