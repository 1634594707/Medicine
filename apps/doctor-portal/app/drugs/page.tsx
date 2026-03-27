'use client';

import { useState } from 'react';
import { api } from '@/lib/api';

export default function DrugsPage() {
  const [name, setName] = useState('');
  const [usage, setUsage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMsg('');
    try {
      await api('/drugs/submit', {
        method: 'POST',
        body: { drugData: { name, usage }, type: 'create' },
      });
      setMsg('提交成功，等待审核');
      setName('');
      setUsage('');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : '提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>药品管理</h1>
      <div style={{ background: 'white', padding: '1.5rem', borderRadius: 8, boxShadow: '0 1px 3px rgba(0,0,0,0.1)', maxWidth: 480 }}>
        <h2 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>添加药品（提交审核）</h2>
        {msg && <p style={{ marginBottom: '1rem', color: msg.includes('成功') ? '#059669' : '#dc2626' }}>{msg}</p>}
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: 4 }}>药品名称</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: 6 }} />
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: 4 }}>用法用量</label>
            <input value={usage} onChange={(e) => setUsage(e.target.value)} style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: 6 }} placeholder="如：成人每次 0.2-0.4g，每日 3-4 次" />
          </div>
          <button type="submit" disabled={submitting} style={{ padding: '8px 16px', background: '#1e40af', color: 'white', border: 'none', borderRadius: 6, cursor: submitting ? 'not-allowed' : 'pointer' }}>
            {submitting ? '提交中...' : '提交审核'}
          </button>
        </form>
      </div>
    </div>
  );
}
