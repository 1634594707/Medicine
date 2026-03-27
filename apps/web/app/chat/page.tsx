'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { chatApi } from '@/lib/api';

type Msg = { role: 'user' | 'assistant'; text: string };

export default function ChatPage() {
  const [token, setToken] = useState<string | null>(null);
  const [input, setInput] = useState('我头痛发烧，能吃什么药？');
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(false);
  const sessionId = useMemo(() => (typeof crypto !== 'undefined' ? crypto.randomUUID() : String(Date.now())), []);

  useEffect(() => {
    setToken(typeof window !== 'undefined' ? localStorage.getItem('token') : null);
  }, []);

  const send = async () => {
    if (!input.trim()) return;
    const q = input.trim();
    setMessages((m) => [...m, { role: 'user', text: q }]);
    setInput('');
    setLoading(true);
    try {
      const res = await chatApi.chat(q, sessionId);
      setMessages((m) => [...m, { role: 'assistant', text: res.answer }]);
    } catch (e) {
      setMessages((m) => [...m, { role: 'assistant', text: `请求失败：${e instanceof Error ? e.message : 'unknown'}` }]);
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div style={{ background: 'white', padding: '1rem', borderRadius: 10 }}>
        <p style={{ marginTop: 0 }}>AI 对话需要登录。</p>
        <Link href="/login" style={{ color: '#1e40af', textDecoration: 'none' }}>去登录</Link>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ marginBottom: '1rem' }}>AI 对话</h1>
      <div style={{ background: 'white', borderRadius: 10, padding: '1rem', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
        <div style={{ minHeight: 320, maxHeight: 520, overflow: 'auto', padding: '0.5rem' }}>
          {messages.length === 0 ? (
            <p style={{ color: '#64748b' }}>输入你的症状或药品问题开始咨询。</p>
          ) : (
            messages.map((m, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', marginBottom: 10 }}>
                <div
                  style={{
                    maxWidth: '80%',
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: m.role === 'user' ? '#1e40af' : '#f1f5f9',
                    color: m.role === 'user' ? 'white' : '#0f172a',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {m.text}
                </div>
              </div>
            ))
          )}
          {loading && <p style={{ color: '#64748b' }}>AI 思考中…</p>}
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="例如：我发烧咳嗽，吃什么药？"
            style={{ flex: 1, padding: '10px 12px', borderRadius: 10, border: '1px solid #e2e8f0' }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') send();
            }}
          />
          <button
            onClick={send}
            disabled={loading}
            style={{ padding: '10px 14px', borderRadius: 10, border: 'none', background: '#1e40af', color: 'white', cursor: 'pointer' }}
          >
            发送
          </button>
        </div>
      </div>
    </div>
  );
}

