/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import { 
  Zap, Activity, Heart, ShieldAlert, CheckCircle, Flame, 
  HelpCircle, Sparkles, TrendingUp
} from 'lucide-react';

interface GridStatusProps {
  supply: number;
  demand: number;
  frequency: number;
  isBlackout: boolean;
  stabilityScore: number;
  gridHealth: number;
}

export default function GridStatus({
  supply,
  demand,
  frequency,
  isBlackout,
  stabilityScore,
  gridHealth
}: GridStatusProps) {
  // Compute reserve margin percentage
  const reserveMargin = demand > 0 ? ((supply - demand) / demand) * 100 : 0;

  // Stability evaluations
  const getStabilityExplanation = () => {
    if (isBlackout) return { label: 'CRITICAL FAILURE', color: 'text-rose-500', desc: 'Grid is currently collapsed.' };
    if (stabilityScore > 90) return { label: 'PERFECT ACCORD', color: 'text-emerald-400', desc: 'Frequency locked with excellent margin reserves.' };
    if (stabilityScore > 75) return { label: 'STABLE RUNTIME', color: 'text-cyan-400', desc: 'Supply perfectly aligns with current demands.' };
    if (stabilityScore > 45) return { label: 'STRESSED LOAD', color: 'text-amber-400', desc: 'Minor frequency deviations detected.' };
    return { label: 'GRID INSTABILITY', color: 'text-rose-400 animate-pulse', desc: 'High risk of cascade thermal blackout!' };
  };

  const explanation = getStabilityExplanation();

  // Gauge values mapping
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (stabilityScore / 100) * circumference;

  return (
    <div id="grid-status-container" className="flex flex-col h-full rounded-2xl border border-slate-800 bg-slate-950/60 p-4 shadow-xl">
      <div className="mb-3.5">
        <span className="text-xs uppercase tracking-widest font-mono text-cyan-400 font-semibold block mb-1">
          Telemetry Station
        </span>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-display font-medium text-slate-100">
            Grid Status
          </h3>
          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
            isBlackout 
              ? 'bg-rose-950 text-rose-400 border border-rose-800' 
              : gridHealth > 75 
                ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' 
                : 'bg-amber-950 text-amber-400 border border-amber-800'
          }`}>
            {isBlackout ? 'BLACKOUT' : gridHealth > 75 ? 'STABLE' : 'WARNING'}
          </span>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {/* Frequency telemetry widget */}
        <div className="bg-slate-900/40 border border-slate-850 p-2.5 rounded-xl">
          <div className="flex items-center gap-1.5 text-slate-500 mb-1">
            <Activity className="w-3.5 h-3.5 text-cyan-500" />
            <span className="text-[10px] uppercase font-mono tracking-wider">Frequency</span>
          </div>
          <p className={`text-lg font-mono font-bold tracking-tight ${
            isBlackout 
              ? 'text-slate-600' 
              : Math.abs(frequency - 50.0) < 0.1 
                ? 'text-emerald-400' 
                : Math.abs(frequency - 50.0) < 0.35 
                  ? 'text-amber-400' 
                  : 'text-rose-400 animate-pulse'
          }`}>
            {isBlackout ? '0.00 Hz' : `${frequency.toFixed(2)} Hz`}
          </p>
          <span className="text-[8px] font-mono text-slate-500">Target: 50.00 Hz</span>
        </div>

        {/* Reserve margin telemetry widget */}
        <div className="bg-slate-900/40 border border-slate-850 p-2.5 rounded-xl">
          <div className="flex items-center gap-1.5 text-slate-500 mb-1">
            <TrendingUp className="w-3.5 h-3.5 text-amber-500" />
            <span className="text-[10px] uppercase font-mono tracking-wider">Reserve Margin</span>
          </div>
          <p className={`text-lg font-mono font-bold tracking-tight ${
            isBlackout 
              ? 'text-slate-600' 
              : reserveMargin < 2 
                ? 'text-rose-500' 
                : reserveMargin < 7 
                  ? 'text-amber-400' 
                  : 'text-emerald-400'
          }`}>
            {isBlackout ? '0.0%' : `${reserveMargin.toFixed(1)}%`}
          </p>
          <span className="text-[8px] font-mono text-slate-500">Safeguard &gt; 10%</span>
        </div>
      </div>

      {/* CIRCULAR STABILITY GAUGE AND SCORE */}
      <div className="bg-slate-900/20 border border-slate-900 rounded-xl p-3 flex items-center justify-between gap-4 mb-4">
        {/* Radial Progress Gauge */}
        <div className="relative w-24 h-24 flex-shrink-0">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
            {/* Background Circle */}
            <circle
              cx="60"
              cy="60"
              r={radius}
              className="stroke-slate-800 fill-none"
              strokeWidth="10"
            />
            {/* Active value circle with motion transition */}
            <motion.circle
              cx="60"
              cy="60"
              r={radius}
              className="fill-none"
              stroke={
                isBlackout 
                  ? '#334155' 
                  : stabilityScore > 80 
                    ? '#10b981' // Green
                    : stabilityScore > 50 
                      ? '#f59e0b' // Yellow
                      : '#ef4444' // Red
              }
              strokeWidth="10"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xl font-mono font-bold text-slate-100">
              {isBlackout ? 0 : stabilityScore}
            </span>
            <span className="text-[9px] font-mono hover:text-cyan-400 text-slate-500 cursor-help">/ 100</span>
          </div>
        </div>

        {/* Explain indicators */}
        <div className="flex-grow space-y-1">
          <div className="flex items-center gap-1.5">
            <span className={`text-xs font-mono font-bold uppercase transition-colors ${explanation.color}`}>
              {explanation.label}
            </span>
          </div>
          <p className="text-[10px] text-slate-300 leading-snug">
            {explanation.desc}
          </p>
          
          <div className="pt-1.5 flex flex-wrap gap-1.5 text-[8px] font-mono text-slate-400">
            <span className={`px-1 rounded border ${Math.abs(frequency - 50) < 0.2 ? 'bg-emerald-950/20 border-emerald-900 text-emerald-400' : 'bg-rose-950/20 border-rose-900 text-rose-400'}`}>
              Freq range: 49.5 - 50.5 Hz
            </span>
            <span className={`px-1 rounded border ${reserveMargin > 10 ? 'bg-emerald-950/20 border-emerald-900 text-emerald-400' : 'bg-rose-950/20 border-rose-900 text-rose-400'}`}>
              Margin &gt; 10%
            </span>
          </div>
        </div>
      </div>

      {/* Grid Health bar */}
      <div className="bg-slate-900/30 border border-slate-900 p-3 rounded-xl mb-3.5 space-y-1.5">
        <div className="flex justify-between items-center text-[10px] font-mono">
          <span className="text-slate-400 flex items-center gap-1">
            <Heart className="w-3.5 h-3.5 text-rose-500 animate-[pulse_2s_infinite]" /> Grid Operational Health
          </span>
          <span className={`font-bold ${
            isBlackout 
              ? 'text-slate-600' 
              : gridHealth > 80 
                ? 'text-emerald-400' 
                : gridHealth > 45 
                  ? 'text-amber-400' 
                  : 'text-rose-400 animate-pulse'
          }`}>{isBlackout ? '0%' : `${gridHealth}%`}</span>
        </div>
        <div className="w-full bg-slate-950 h-2.5 rounded-full border border-slate-800/80 overflow-hidden">
          <motion.div 
            className={`h-full transition-all duration-300 ${
              isBlackout 
                ? 'bg-slate-800' 
                : gridHealth > 80 
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400' 
                  : gridHealth > 45 
                    ? 'bg-gradient-to-r from-yellow-500 to-amber-500' 
                    : 'bg-gradient-to-r from-red-600 to-rose-500 animate-pulse'
            }`}
            animate={{ width: isBlackout ? '0%' : `${gridHealth}%` }}
          />
        </div>
      </div>

      {/* POWER FLOW STATISTICAL LEDGER */}
      <div className="border border-slate-800 bg-slate-950/40 p-3 rounded-xl flex-grow flex flex-col justify-between">
        <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-2">
          Real-Time Power Flow Ledger
        </span>
        
        <div className="space-y-2">
          {/* Generation ledger row */}
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-400 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-yellow-500" />
              Power Generation
            </span>
            <span className="text-slate-100 font-bold">{Math.round(supply).toLocaleString()} MW</span>
          </div>

          <div className="flex justify-center my-0.5">
            <span className="text-[9px] text-slate-500 hover:text-slate-300 cursor-pointer">⬇ High Voltage Transmission Cables</span>
          </div>

          {/* Transmission ledger row */}
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-400 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
              High Voltage Transmission
            </span>
            <span className="text-slate-100 font-bold">
              {isBlackout ? '0' : Math.round(supply * 0.985).toLocaleString()} MW
            </span>
          </div>

          <div className="flex justify-center my-0.5">
            <span className="text-[9px] text-slate-500 hover:text-slate-300 cursor-pointer">⬇ Local Distribution Substations</span>
          </div>

          {/* Distribution ledger row */}
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-400 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
              Local Grid Distribution
            </span>
            <span className="text-slate-100 font-bold">
              {isBlackout ? '0' : Math.round(supply * 0.958).toLocaleString()} MW
            </span>
          </div>

          <div className="flex justify-center my-0.5">
            <span className="text-[9px] text-slate-500 hover:text-slate-300 cursor-pointer">⬇ Consumer Outlets</span>
          </div>

          {/* Final demand consumption ledger row */}
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-400 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Grid Consumption
            </span>
            <span className="text-slate-100 font-bold">{Math.round(demand).toLocaleString()} MW</span>
          </div>
        </div>

        <div className="mt-2.5 pt-2 border-t border-slate-900 text-[8.5px] font-mono text-slate-500 flex justify-between">
          <span>Heat Dissipation losses: ~3.8%</span>
          <span className="text-emerald-500 font-semibold text-right">Optimised loop</span>
        </div>
      </div>
    </div>
  );
}
