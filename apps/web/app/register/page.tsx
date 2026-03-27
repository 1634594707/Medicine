'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { register } from '@/lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await register(username, password);
      router.push('/');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : '注册失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f4f8' }}>
      <form onSubmit={handleSubmit} style={{ width: 340, background: 'white', padding: '2rem', borderRadius: 10, boxShadow: '0 2px 10px rgba(0,0,0,0.08)' }}>
        <h1 style={{ margin: '0 0 1rem', fontSize: '1.5rem', color: '#1e40af' }}>患者注册</h1>
        <p style={{ marginTop: 0, marginBottom: '1.5rem', color: '#64748b', fontSize: 14 }}>创建账号后即可开始咨询。</p>
        {error && <p style={{ color: '#dc2626', fontSize: 13, marginBottom: '1rem' }}>{error}</p>}
        <label style={labelStyle}>用户名</label>
        <input value={username} onChange={(e) => setUsername(e.target.value)} style={inputStyle} required />
        <label style={labelStyle}>密码（至少 8 位）</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} style={inputStyle} required />
        <button disabled={loading} style={{ ...btnStyle, opacity: loading ? 0.7 : 1 }}>
          {loading ? '注册中…' : '注册'}
        </button>
        <div style={{ marginTop: '1rem', fontSize: 14 }}>
          已有账号？ <Link href="/login" style={{ color: '#1e40af', textDecoration: 'none' }}>去登录</Link>
        </div>
      </form>
    </div>
  );
}

const labelStyle: React.CSSProperties = { display: 'block', fontSize: 13, color: '#334155', marginBottom: 6 };
const inputStyle: React.CSSProperties = { width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 12 };
const btnStyle: React.CSSProperties = { width: '100%', padding: '10px 12px', borderRadius: 8, border: 'none', background: '#1e40af', color: 'white', cursor: 'pointer' };

