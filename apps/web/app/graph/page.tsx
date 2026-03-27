'use client';

import { useState } from 'react';
import GraphView from './_components/graph-view';
import { graphApi, GraphNetwork } from '@/lib/api';

export default function GraphPage() {
  const [diseaseName, setDiseaseName] = useState('普通感冒');
  const [data, setData] = useState<GraphNetwork | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await graphApi.diseaseNetwork(diseaseName);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 style={{ marginBottom: '1rem' }}>知识图谱可视化</h1>
      <div style={{ background: 'white', padding: '1rem', borderRadius: 10, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', marginBottom: 12 }}>
        <p style={{ marginTop: 0, color: '#64748b' }}>输入疾病名称，展示相关节点与关系。</p>
        <div style={{ display: 'flex', gap: 8 }}>
          <input value={diseaseName} onChange={(e) => setDiseaseName(e.target.value)} style={{ flex: 1, padding: '10px 12px', borderRadius: 10, border: '1px solid #e2e8f0' }} />
          <button onClick={load} disabled={loading} style={{ padding: '10px 14px', borderRadius: 10, border: 'none', background: '#1e40af', color: 'white', cursor: 'pointer' }}>
            {loading ? '加载中…' : '加载'}
          </button>
        </div>
        {error && <p style={{ color: '#dc2626' }}>失败：{error}</p>}
      </div>

      {data ? <GraphView data={data} /> : <p style={{ color: '#64748b' }}>点击“加载”查看图谱。</p>}
    </div>
  );
}

