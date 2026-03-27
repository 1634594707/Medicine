import Link from 'next/link';

export default function Home() {
  return (
    <div>
      <h1 style={{ marginBottom: '1rem', color: '#1e293b' }}>医药知识图谱平台 · 医生后台</h1>
      <p style={{ color: '#64748b', marginBottom: '2rem' }}>欢迎使用医生管理后台</p>
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
        <Link
          href="/audit"
          style={{
            padding: '1rem 1.5rem',
            background: '#1e40af',
            color: 'white',
            borderRadius: 8,
            textDecoration: 'none',
          }}
        >
          审核队列
        </Link>
        <Link
          href="/drugs"
          style={{
            padding: '1rem 1.5rem',
            background: '#0d9488',
            color: 'white',
            borderRadius: 8,
            textDecoration: 'none',
          }}
        >
          药品管理
        </Link>
        <a
          href="http://localhost:3001/api/docs"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            padding: '1rem 1.5rem',
            background: '#6b7280',
            color: 'white',
            borderRadius: 8,
            textDecoration: 'none',
          }}
        >
          API 文档
        </a>
      </div>
    </div>
  );
}
