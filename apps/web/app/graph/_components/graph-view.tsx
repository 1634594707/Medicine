'use client';

import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';

type GraphNode = { id: string; label?: string; type?: string; properties?: Record<string, unknown> };
type GraphEdge = { source: string; target: string; type?: string };

export default function GraphView({ data }: { data: { nodes: GraphNode[]; edges: GraphEdge[] } }) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const chart = echarts.init(ref.current);

    const nodes = (data.nodes ?? []).map((n) => ({
      id: String(n.id),
      name: String(n.label ?? n.id),
      category: String(n.type ?? 'Node'),
      value: n.properties ?? {},
      symbolSize: n.type === 'Disease' ? 50 : n.type === 'Drug' ? 36 : 28,
    }));
    const links = (data.edges ?? []).map((e) => ({
      source: String(e.source),
      target: String(e.target),
      value: String(e.type ?? ''),
    }));

    const categories = Array.from(new Set(nodes.map((n) => n.category))).map((name) => ({ name }));

    chart.setOption({
      tooltip: {
        formatter: (p: unknown) => {
          const x = p as { dataType?: string; data?: { name?: string; category?: string; value?: unknown } };
          if (x?.dataType === 'node') return `${x.data?.name ?? ''}<br/>${x.data?.category ?? ''}`;
          return String(x?.data?.value ?? '');
        },
      },
      legend: [{ data: categories.map((c) => c.name) }],
      series: [
        {
          type: 'graph',
          layout: 'force',
          roam: true,
          draggable: true,
          data: nodes,
          links,
          categories,
          label: { show: true, position: 'right' },
          force: { repulsion: 220, edgeLength: 90 },
        },
      ],
    });

    const onResize = () => chart.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      chart.dispose();
    };
  }, [data]);

  return <div ref={ref} style={{ width: '100%', height: 520, background: 'white', borderRadius: 10 }} />;
}


