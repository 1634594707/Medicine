import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '医药知识图谱平台 · 患者端',
    short_name: '医药助手',
    start_url: '/',
    display: 'standalone',
    theme_color: '#0f172a',
    background_color: '#f8fafc',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}

