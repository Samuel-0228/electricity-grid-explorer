/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import { 
  History, AlertTriangle, CheckCircle, Info, ShieldAlert, Sparkles, TrendingUp
} from 'lucide-react';
import { HistoricalPoint, GridEvent, GenerationSource } from '../types';

interface BottomChartsProps {
  history: HistoricalPoint[];
  events: GridEvent[];
  sources: GenerationSource[];
  totalGeneration: number;
}

export default function BottomCharts({
  history,
  events,
  sources,
  totalGeneration
}: BottomChartsProps) {

  // SVG Dimension setups
  const chartWidth = 520;
  const chartHeight = 130;
  const margin = { top: 15, right: 10, bottom: 20, left: 45 };

  // Calculate scales
  const points = history.slice(-30); // sliding window of last 30 readings
  const numPoints = points.length;

  const yMin = 20000; // 20GW Min
  const yMax = 120000; // 120GW Max

  const getCoordinates = (val: number, index: number) => {
    if (numPoints <= 1) return { x: margin.left, y: chartHeight - margin.bottom };
    
    const x = margin.left + (index / (numPoints - 1)) * (chartWidth - margin.left - margin.right);
    // invert Y coords for SVG drawing
    const pct = (val - yMin) / (yMax - yMin);
    const clampedPct = Math.max(0, Math.min(1, pct));
    const y = chartHeight - margin.bottom - clampedPct * (chartHeight - margin.top - margin.bottom);
    
    return { x, y };
  };

  // Build SVG Path strings for lines and gradient fillings
  const buildPath = (type: 'demand' | 'supply') => {
    if (numPoints === 0) return '';
    let pathStr = '';
    points.forEach((pt, idx) => {
      const val = type === 'demand' ? pt.demand : pt.supply;
      const { x, y } = getCoordinates(val, idx);
      if (idx === 0) {
        pathStr += `M ${x} ${y}`;
      } else {
        pathStr += ` L ${x} ${y}`;
      }
    });
    return pathStr;
  };

  const buildAreaPath = (type: 'demand' | 'supply') => {
    const rawLine = buildPath(type);
    if (!rawLine) return '';
    const firstX = margin.left;
    const lastX = numPoints > 1 ? getCoordinates(0, numPoints - 1).x : margin.left;
    const baseY = chartHeight - margin.bottom;
    return `${rawLine} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  };

  const demandLine = buildPath('demand');
  const supplyLine = buildPath('supply');
  const demandArea = buildAreaPath('demand');
  const supplyArea = buildAreaPath('supply');

  // Horizontal Energy Mix Calculations
  const getMixShare = () => {
    return sources.map(s => {
      const sharePct = totalGeneration > 0 ? (s.current / totalGeneration) * 100 : 0;
      return {
        id: s.id,
        name: s.name,
        pct: sharePct,
        colorClass: s.color,
        raw: s.current
      };
    }).sort((a,b) => b.pct - a.pct);
  };

  const mixShare = getMixShare();

  const getAlertStyle = (type: string) => {
    switch (type) {
      case 'danger': 
        return { bg: 'bg-rose-950/40 border-rose-900 text-rose-400', label: 'CRITICAL', icon: <ShieldAlert className="w-3.5 h-3.5" /> };
      case 'warning': 
        return { bg: 'bg-amber-950/40 border-amber-900 text-amber-400', label: 'WARNING', icon: <AlertTriangle className="w-3.5 h-3.5" /> };
      case 'success': 
        return { bg: 'bg-emerald-950/40 border-emerald-900 text-emerald-400', label: 'RESOLVED', icon: <CheckCircle className="w-3.5 h-3.5" /> };
      default: 
        return { bg: 'bg-slate-900/50 border-slate-800 text-slate-300', label: 'INFO', icon: <Info className="w-3.5 h-3.5" /> };
    }
  };

  return (
    <div id="bottom-charts-section" className="grid grid-cols-1 lg:grid-cols-12 gap-5 w-full">
      {/* 1. Live Demand Curve Card */}
      <div className="lg:col-span-5 h-[230px] rounded-2xl border border-slate-800 bg-slate-950/60 p-4 shadow-xl flex flex-col justify-between border-cyan-950/40">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-md bg-slate-900 border border-slate-800 text-cyan-400">
              <History className="w-3.5 h-3.5" />
            </span>
            <div>
              <h3 className="text-xs font-semibold text-slate-100 uppercase tracking-wider font-mono">
                Line Load History
              </h3>
              <p className="text-[10px] text-slate-500">Continuous telemetry (Last 30 cycles)</p>
            </div>
          </div>
          
          <div className="flex gap-3 text-[9px] font-mono">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
              <span className="text-slate-400">Demand: {numPoints > 0 ? Math.round(points[numPoints - 1].demand).toLocaleString() : 0} MW</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
              <span className="text-slate-400">Supply: {numPoints > 0 ? Math.round(points[numPoints - 1].supply).toLocaleString() : 0} MW</span>
            </div>
          </div>
        </div>

        {/* Graphical plotting plot area */}
        <div className="flex-grow relative h-1">
          <svg className="w-full h-full" viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
            <defs>
              <linearGradient id="demand-glow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(6, 182, 212, 0.12)" />
                <stop offset="100%" stopColor="rgba(6, 182, 212, 0)" />
              </linearGradient>
              <linearGradient id="supply-glow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(245, 158, 11, 0.08)" />
                <stop offset="100%" stopColor="rgba(245, 158, 11, 0)" />
              </linearGradient>
            </defs>

            {/* Horizontal coordinate markers */}
            {([20000, 45000, 70000, 95000, 120000] as const).map((yVal, i) => {
              const { y } = getCoordinates(yVal, 0);
              return (
                <g key={yVal}>
                  <line 
                    x1={margin.left} 
                    y1={y} 
                    x2={chartWidth - margin.right} 
                    y2={y} 
                    stroke="rgba(148, 163, 184, 0.04)" 
                    strokeWidth="1" 
                  />
                  <text 
                    x={margin.left - 8} 
                    y={y + 3.5} 
                    textAnchor="end" 
                    className="fill-slate-550 text-[8.5px] font-mono"
                  >
                    {yVal / 1000}k
                  </text>
                </g>
              );
            })}

            {/* Render Areas */}
            {demandArea && <path d={demandArea} fill="url(#demand-glow)" />}
            {supplyArea && <path d={supplyArea} fill="url(#supply-glow)" />}

            {/* Render Paths lines */}
            {demandLine && (
              <path 
                d={demandLine} 
                fill="none" 
                stroke="var(--color-neon-blue)" 
                strokeWidth="2.2" 
                strokeLinecap="round" 
              />
            )}
            {supplyLine && (
              <path 
                d={supplyLine} 
                fill="none" 
                stroke="var(--color-neon-yellow)" 
                strokeWidth="1.8" 
                strokeLinecap="round" 
                strokeDasharray="1 1"
              />
            )}

            {/* Current Plot point anchors */}
            {numPoints > 0 && (
              <>
                {/* Demand tip */}
                <circle 
                  cx={getCoordinates(points[numPoints - 1].demand, numPoints - 1).x} 
                  cy={getCoordinates(points[numPoints - 1].demand, numPoints - 1).y} 
                  r="3.5" 
                  fill="#06b6d4" 
                />
                <circle 
                  cx={getCoordinates(points[numPoints - 1].demand, numPoints - 1).x} 
                  cy={getCoordinates(points[numPoints - 1].demand, numPoints - 1).y} 
                  r="7" 
                  fill="none"
                  stroke="#06b6d4"
                  strokeWidth="1"
                  className="animate-ping"
                />

                {/* Supply tip */}
                <circle 
                  cx={getCoordinates(points[numPoints - 1].supply, numPoints - 1).x} 
                  cy={getCoordinates(points[numPoints - 1].supply, numPoints - 1).y} 
                  r="3" 
                  fill="#f59e0b" 
                />
              </>
            )}
          </svg>
        </div>
      </div>

      {/* 2. Fuel Mix Breakdown Card */}
      <div className="lg:col-span-4 h-[230px] rounded-2xl border border-slate-800 bg-slate-950/60 p-4 shadow-xl flex flex-col justify-between border-cyan-950/40">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="p-1 rounded-md bg-slate-900 border border-slate-800 text-teal-400">
              <TrendingUp className="w-3.5 h-3.5" />
            </span>
            <div>
              <h3 className="text-xs font-semibold text-slate-100 uppercase tracking-wider font-mono">
                Active Energy Fuel Mix
              </h3>
              <p className="text-[10px] text-slate-500">Distribution percentages of total generation</p>
            </div>
          </div>

          {/* Combined Stacked Percentage Bar */}
          <div className="w-full h-4 bg-slate-900 rounded-full flex overflow-hidden border border-slate-950 mb-4 mt-2">
            {mixShare.map((share) => {
              if (share.pct === 0) return null;
              
              // Get color background based on color class
              const getBg = () => {
                if (share.id.includes('solar')) return 'bg-amber-400';
                if (share.id.includes('wind')) return 'bg-emerald-400';
                if (share.id.includes('hydro')) return 'bg-cyan-400';
                if (share.id.includes('nuclear')) return 'bg-purple-500';
                if (share.id.includes('gas')) return 'bg-orange-400';
                return 'bg-amber-800'; // coal
              };

              return (
                <div 
                  key={share.id}
                  style={{ width: `${share.pct}%` }}
                  className={`${getBg()} h-full transition-all duration-300 relative group`}
                  title={`${share.name}: ${share.pct.toFixed(1)}%`}
                />
              );
            })}
          </div>
        </div>

        {/* Detailed source list list breakdown grid */}
        <div className="flex-grow overflow-y-auto max-h-[110px] space-y-1.5 pr-1.5">
          {mixShare.map((share) => {
            const getDotClass = () => {
              if (share.id.includes('solar')) return 'bg-amber-400';
              if (share.id.includes('wind')) return 'bg-emerald-400';
              if (share.id.includes('hydro')) return 'bg-cyan-400';
              if (share.id.includes('nuclear')) return 'bg-purple-500';
              if (share.id.includes('gas')) return 'bg-orange-400';
              return 'bg-amber-800';
            };

            return (
              <div key={share.id} className="flex items-center justify-between text-[11px] font-mono leading-none py-1">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${getDotClass()}`} />
                  <span className="text-slate-300 capitalize">{share.name}</span>
                </div>
                <div className="flex gap-3 text-right">
                  <span className="text-slate-500">{Math.round(share.raw).toLocaleString()} MW</span>
                  <span className="text-slate-200 font-bold w-12">{share.pct.toFixed(1)}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Event Alerts Feed Row */}
      <div className="lg:col-span-3 h-[230px] rounded-2xl border border-slate-800 bg-slate-950/60 p-4 shadow-xl flex flex-col justify-between border-cyan-950/40">
        <div>
          <h3 className="text-xs font-semibold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-1.5 mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
            Live Event Feed
          </h3>
          <p className="text-[10px] text-slate-500 mb-3.5">Real-time system diagnostics & actions</p>
        </div>

        {/* List of event logs */}
        <div className="flex-grow overflow-y-auto space-y-2 max-h-[145px] pr-1 scrollbar-thin">
          {events.length === 0 ? (
            <div className="text-slate-650 text-[10px] font-mono italic text-center py-8">
              No grid events recorded yet. Ready.
            </div>
          ) : (
            events.map((ev) => {
              const theme = getAlertStyle(ev.type);
              return (
                <motion.div 
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  key={ev.id}
                  className={`p-2 rounded-xl border text-[10px] font-mono transition-all ${theme.bg}`}
                >
                  <div className="flex items-center justify-between mb-1 text-[9px]">
                    <span className="text-slate-400">{ev.time}</span>
                    <span className="font-bold flex items-center gap-1">
                      {theme.icon}
                      {theme.label}
                    </span>
                  </div>
                  <h4 className="font-semibold text-slate-100 leading-tight mb-0.5">{ev.title}</h4>
                  <p className="text-slate-300 pr-1 leading-snug">{ev.description}</p>
                </motion.div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
