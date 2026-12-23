import { ChapterDiagram, DiagramNode } from '../types/lms.ts';

const NODE_COLORS: Record<DiagramNode['type'], { bg: string; stroke: string; text: string }> = {
  router: { bg: '#0F2544', stroke: '#3B82F6', text: '#BFDBFE' },
  switch: { bg: '#0C2D3F', stroke: '#06B6D4', text: '#A5F3FC' },
  firewall: { bg: '#2C181C', stroke: '#F97316', text: '#FED7AA' },
  pc: { bg: '#152236', stroke: '#64748B', text: '#E2E8F0' },
  server: { bg: '#132830', stroke: '#10B981', text: '#A7F3D0' },
  cloud: { bg: '#17253B', stroke: '#38BDF8', text: '#E0F2FE' },
  mobile: { bg: '#16243D', stroke: '#22D3EE', text: '#CFFAFE' },
  browser: { bg: '#16243D', stroke: '#3B82F6', text: '#DBEAFE' },
  api: { bg: '#172A3A', stroke: '#06B6D4', text: '#CFFAFE' },
  db: { bg: '#132830', stroke: '#10B981', text: '#D1FAE5' },
  layer: { bg: '#111C2E', stroke: '#475569', text: '#E2E8F0' },
};

export function NetworkDiagram({ diagram }: { diagram: ChapterDiagram }) {
  const width = 840;
  const maxY = Math.max(...diagram.nodes.map((n) => n.y), 220);
  const height = Math.max(300, maxY + 70);

  const nodeById = new Map(diagram.nodes.map((n) => [n.id, n]));

  return (
    <figure className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#0B1324] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b border-slate-800/90">
        <span className="text-sm font-medium text-slate-100">{diagram.title}</span>
        <span className="text-xs text-slate-400">Schéma technique vectoriel</span>
      </div>
      <div className="p-4 overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[600px] h-auto"
          role="img"
          aria-label={diagram.title}
        >
          <defs>
            <pattern id="rl-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width={width} height={height} fill="url(#rl-grid)" rx="8" />

          {diagram.links.map((link, idx) => {
            const from = nodeById.get(link.from);
            const to = nodeById.get(link.to);
            if (!from || !to) return null;
            const midX = (from.x + to.x) / 2;
            const midY = (from.y + to.y) / 2;
            return (
              <g key={`${link.from}-${link.to}-${idx}`}>
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={link.highlight ? '#06B6D4' : '#475569'}
                  strokeWidth={link.highlight ? 2.5 : 1.75}
                  strokeDasharray={link.dashed ? '6 5' : undefined}
                />
                {link.label && (
                  <g transform={`translate(${midX}, ${midY - 10})`}>
                    <rect
                      x={-54}
                      y={-11}
                      width={108}
                      height={19}
                      rx={4}
                      fill="#0B1324"
                      stroke={link.highlight ? 'rgba(6,182,212,0.5)' : 'rgba(100,116,139,0.4)'}
                      strokeWidth={1}
                    />
                    <text
                      textAnchor="middle"
                      y={2}
                      fill={link.highlight ? '#67E8F9' : '#CBD5E1'}
                      fontSize="10.5"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {link.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {diagram.nodes.map((node) => {
            const style = NODE_COLORS[node.type] ?? NODE_COLORS.layer;
            const boxW = node.type === 'layer' ? 210 : 142;
            const boxH = 54;
            return (
              <g key={node.id} transform={`translate(${node.x - boxW / 2}, ${node.y - boxH / 2})`}>
                <rect
                  width={boxW}
                  height={boxH}
                  rx={8}
                  fill={style.bg}
                  stroke={style.stroke}
                  strokeWidth={1.6}
                />
                <text
                  x={boxW / 2}
                  y={node.sublabel ? 22 : 31}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="12"
                  fontWeight="600"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {node.label}
                </text>
                {node.sublabel && (
                  <text
                    x={boxW / 2}
                    y={40}
                    textAnchor="middle"
                    fill={style.text}
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {node.sublabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption className="px-5 py-2.5 text-xs text-slate-400 border-t border-slate-800/80">
        {diagram.caption}
      </figcaption>
    </figure>
  );
}
