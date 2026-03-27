import type { Metadata } from 'next';
import AppLayout from '@/components/layout';

export const metadata: Metadata = {
  title: '医药知识图谱平台 · 患者端',
  description: '基于知识图谱与 AI 的患者医药助手',
  themeColor: '#0f172a',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <AppLayout>{children}</AppLayout>
      </body>
    </html>
  );
}
