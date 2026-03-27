'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { audit } from '@/lib/api';

interface Detail {
  id: string;
  question: string;
  answer: string;
  riskScore: number;
  graphData: unknown;
  reviews: { reviewResult: string; correctedAnswer?: string; doctorReply?: string; reviewedAt: string }[];
}

export default function AuditDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [detail, setDetail] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState<'approve' | 'correct' | 'reply' | 'flag' | null>(null);
  const [correctedAnswer, setCorrectedAnswer] = useState('');
  const [doctorReply, setDoctorReply] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    audit.detail(id).then(setDetail).finally(() => setLoading(false));
  }, [id]);

  const doAction = async () => {
    if (!action) return;
    try {
      if (action === 'approve') await audit.approve(id);
      else if (action === 'correct') await audit.correct(id, correctedAnswer, feedback);
      else if (action === 'reply') await audit.reply(id, doctorReply);
      else if (action === 'flag') await audit.flag(id, feedback);
      router.push('/audit');
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : '操作失败');
    }
  };

  if (loading) return <p>加载中...</p>;
  if (!detail) return <p>未找到</p>;

  return (
    <div>
      <Link href="/audit" style={{ color: '#1e40af', marginBottom: '1rem', display: 'inline-block' }}>← 返回列表</Link>
      <h1 style={{ marginBottom: '1rem' }}>审核详情</h1>
      <div style={{ background: 'white', padding: '1.5rem', borderRadius: 8, boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: '1rem' }}>
        <h3 style={{ marginBottom: 8 }}>患者问题</h3>
        <p style={{ marginBottom: '1rem' }}>{detail.question}</p>
        <h3 style={{ marginBottom: 8 }}>AI 回答</h3>
        <p style={{ marginBottom: '1rem', whiteSpace: 'pre-wrap' }}>{detail.answer}</p>
        <p style={{ fontSize: 14, color: '#64748b' }}>风险评分: {detail.riskScore}</p>
        {detail.graphData ? (
          <div style={{ marginTop: '1rem', padding: '1rem', background: '#f8fafc', borderRadius: 6 }}>
            <h4 style={{ marginBottom: 8 }}>图谱数据</h4>
            <pre style={{ fontSize: 12, overflow: 'auto' }}>{JSON.stringify(detail.graphData, null, 2)}</pre>
          </div>
        ) : null}
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <button onClick={() => setAction('approve')} style={btnStyle}>通过</button>
        <button onClick={() => setAction('correct')} style={btnStyle}>修正</button>
        <button onClick={() => setAction('reply')} style={btnStyle}>直接回复</button>
        <button onClick={() => setAction('flag')} style={{ ...btnStyle, background: '#dc2626' }}>预警</button>
      </div>

      {action === 'correct' && (
        <div style={{ marginBottom: '1rem' }}>
          <textarea
            placeholder="修正后的答案"
            value={correctedAnswer}
            onChange={(e) => setCorrectedAnswer(e.target.value)}
            rows={4}
            style={{ width: '100%', padding: 8, marginBottom: 8 }}
          />
          <input placeholder="审核意见（可选）" value={feedback} onChange={(e) => setFeedback(e.target.value)} style={{ width: '100%', padding: 8 }} />
          <button onClick={doAction} style={{ ...btnStyle, marginTop: 8 }}>提交修正</button>
        </div>
      )}
      {action === 'reply' && (
        <div style={{ marginBottom: '1rem' }}>
          <textarea placeholder="医生回复" value={doctorReply} onChange={(e) => setDoctorReply(e.target.value)} rows={4} style={{ width: '100%', padding: 8, marginBottom: 8 }} />
          <button onClick={doAction} style={{ ...btnStyle, marginTop: 8 }}>提交回复</button>
        </div>
      )}
      {action === 'flag' && (
        <div style={{ marginBottom: '1rem' }}>
          <input placeholder="预警说明（可选）" value={feedback} onChange={(e) => setFeedback(e.target.value)} style={{ width: '100%', padding: 8, marginBottom: 8 }} />
          <button onClick={doAction} style={{ ...btnStyle, marginTop: 8, background: '#dc2626' }}>确认预警</button>
        </div>
      )}
      {action === 'approve' && (
        <button onClick={doAction} style={btnStyle}>确认通过</button>
      )}
    </div>
  );
}

const btnStyle: React.CSSProperties = {
  padding: '8px 16px',
  background: '#1e40af',
  color: 'white',
  border: 'none',
  borderRadius: 6,
  cursor: 'pointer',
};
