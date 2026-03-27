export default function Home() {
  return (
    <div>
      <h1 style={{ marginBottom: '0.5rem' }}>医药智能知识图谱平台</h1>
      <p style={{ color: '#64748b', marginBottom: '1.5rem' }}>
        患者端：AI 对话、知识图谱可视化、搜索、历史记录
      </p>
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <a href="/chat" style={cardStyle}>AI 对话</a>
        <a href="/search" style={cardStyle}>症状搜索</a>
        <a href="/graph" style={cardStyle}>图谱可视化</a>
        <a href="/profile" style={cardStyle}>个人中心</a>
        <a href="http://localhost:3001/api/docs" target="_blank" rel="noreferrer" style={cardStyle}>
          API 文档
        </a>
      </div>
    </div>
  );
}

const cardStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '0.75rem 1rem',
  borderRadius: 10,
  background: 'white',
  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  textDecoration: 'none',
  color: '#0f172a',
};
