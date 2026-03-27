'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { audit } from '@/lib/api';

interface Item {
  id: string;
  question: string;
  answer: string;
  riskScore: number;
  reviewStatus: string;
  createdAt: string;
}

export default function AuditPage() {
  const [list, setList] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    audit.queue()
      .then(setList)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>加载中...</p>;
  if (error) return <p style={{ color: '#dc2626' }}>加载失败: {error}</p>;

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>审核队列</h1>
      {list.length === 0 ? (
        <p style={{ color: '#64748b' }}>暂无待审核对话</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {list.map((item) => (
            <Link
              key={item.id}
              href={`/audit/${item.id}`}
              style={{
                padding: '1rem',
                background: 'white',
                borderRadius: 8,
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                textDecoration: 'none',
                color: 'inherit',
              }}
            >
              <div style={{ marginBottom: 4, fontWeight: 500 }}>{item.question}</div>
              <div style={{ fontSize: 14, color: '#64748b', marginBottom: 4 }}>
                {item.answer.slice(0, 80)}...
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>
                风险: {item.riskScore} · 状态: {item.reviewStatus} · {new Date(item.createdAt).toLocaleString()}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
