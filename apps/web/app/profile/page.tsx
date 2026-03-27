'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { chatApi, ConversationHistoryItem } from '@/lib/api';

export default function ProfilePage() {
  const [token, setToken] = useState<string | null>(null);
  const [history, setHistory] = useState<ConversationHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    setToken(t);
    if (!t) {
      setLoading(false);
      return;
    }
    chatApi
      .history(20)
      .then(setHistory)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (!token) {
    return (
      <div style={{ background: 'white', padding: '1rem', borderRadius: 10 }}>
        <p style={{ marginTop: 0 }}>请先登录。</p>
        <Link href="/login" style={{ color: '#1e40af', textDecoration: 'none' }}>去登录</Link>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ marginBottom: '1rem' }}>个人中心</h1>
      <div style={{ background: 'white', borderRadius: 10, padding: '1rem', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
        <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>咨询历史</h2>
        {loading && <p style={{ color: '#64748b' }}>加载中…</p>}
        {error && <p style={{ color: '#dc2626' }}>失败：{error}</p>}
        {!loading && !error && history.length === 0 && <p style={{ color: '#64748b' }}>暂无记录</p>}
        {history.map((h) => (
          <div key={h.id} style={{ borderTop: '1px solid #f1f5f9', padding: '0.75rem 0' }}>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>{h.question}</div>
            <div style={{ whiteSpace: 'pre-wrap', color: '#334155' }}>{h.answer}</div>
            <div style={{ marginTop: 6, fontSize: 12, color: '#94a3b8' }}>
              风险：{h.riskScore} · 模型：{h.aiModel ?? '-'} · {h.createdAt ? new Date(h.createdAt).toLocaleString() : ''}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

