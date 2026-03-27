'use client';

import { useState } from 'react';
import { graphApi, DiseaseBrief, DrugBrief } from '@/lib/api';

export default function SearchPage() {
  const [symptoms, setSymptoms] = useState('头痛,发烧');
  const [result, setResult] = useState<{ diseases: DiseaseBrief[]; drugs: DrugBrief[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const search = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await graphApi.search(symptoms);
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : '请求失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 style={{ marginBottom: '1rem' }}>症状搜索</h1>
      <div style={{ background: 'white', padding: '1rem', borderRadius: 10, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
        <p style={{ marginTop: 0, color: '#64748b' }}>输入症状（逗号分隔），查询可能疾病与推荐药品。</p>
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <input
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            style={{ flex: 1, padding: '10px 12px', borderRadius: 10, border: '1px solid #e2e8f0' }}
          />
          <button
            onClick={search}
            disabled={loading}
            style={{ padding: '10px 14px', borderRadius: 10, border: 'none', background: '#0d9488', color: 'white', cursor: 'pointer' }}
          >
            {loading ? '查询中…' : '查询'}
          </button>
        </div>

        {error && <p style={{ color: '#dc2626' }}>失败：{error}</p>}

        {result && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={{ background: '#f8fafc', borderRadius: 10, padding: 12 }}>
              <h3 style={{ marginTop: 0 }}>可能疾病</h3>
              {result.diseases?.length ? (
                <ul>
                  {result.diseases.map((d, i) => (
                    <li key={i}>
                      <b>{d.name}</b>（匹配：{d.matchCount}）
                      {d.description ? <div style={{ color: '#64748b', fontSize: 13 }}>{d.description}</div> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p style={{ color: '#64748b' }}>暂无</p>
              )}
            </div>
            <div style={{ background: '#f8fafc', borderRadius: 10, padding: 12 }}>
              <h3 style={{ marginTop: 0 }}>推荐药品</h3>
              {result.drugs?.length ? (
                <ul>
                  {result.drugs.map((d, i) => (
                    <li key={i}>
                      <b>{d.name}</b>
                      {d.usage ? <div style={{ color: '#64748b', fontSize: 13 }}>用法：{d.usage}</div> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p style={{ color: '#64748b' }}>暂无</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

