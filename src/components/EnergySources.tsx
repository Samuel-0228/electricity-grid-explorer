/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Sun, Wind, Waves, Atom, Flame, Zap, Power, ShieldAlert, BadgeDollarSign, Leaf } from 'lucide-react';
import { GenerationSource, WeatherType, TimeOfDayType } from '../types';

interface EnergySourcesProps {
  sources: GenerationSource[];
  weather: WeatherType;
  timeOfDay: TimeOfDayType;
  onUpdateSource: (id: string, updates: Partial<GenerationSource>) => void;
  totalGeneration: number;
}

export default function EnergySources({
  sources,
  weather,
  timeOfDay,
  onUpdateSource,
  totalGeneration
}: EnergySourcesProps) {

  // Map each weather & time condition to an efficiency coefficient (0 - 1)
  const getRenewableEfficiency = (type: 'solar' | 'wind'): { factor: number; reason: string } => {
    if (type === 'solar') {
      if (timeOfDay === 'night') {
        return { factor: 0.0, reason: 'No sunlight available (Night)' };
      }
      let base = 1.0;
      if (timeOfDay === 'morning' || timeOfDay === 'evening') {
        base = 0.45;
      }
      
      if (weather === 'cloudy') {
        return { factor: base * 0.35, reason: `Throttled by overcast clouds (${timeOfDay})` };
      }
      if (weather === 'stormy') {
        return { factor: base * 0.10, reason: `Heavy storm blockage (${timeOfDay})` };
      }
      return { factor: base, reason: 'Optimal direct sunlight' };
    }

    if (type === 'wind') {
      if (weather === 'stormy') {
        return { factor: 1.0, reason: 'Gale force conditions (Extreme Output)' };
      }
      if (weather === 'cloudy') {
        return { factor: 0.75, reason: 'Fresh breeze active' };
      }
      // sunny
      return { factor: 0.35, reason: 'Calm skies, light winds' };
    }

    return { factor: 1.0, reason: 'Optimal Hydro flow rate' };
  };

  const getSourceIcon = (type: string, colorClass: string) => {
    switch (type) {
      case 'solar': return <Sun className={`w-4 h-4 ${colorClass}`} />;
      case 'wind': return <Wind className={`w-4 h-4 ${colorClass}`} />;
      case 'hydro': return <Waves className={`w-4 h-4 ${colorClass}`} />;
      case 'nuclear': return <Atom className={`w-4 h-4 ${colorClass}`} />;
      case 'gas': return <Flame className={`w-4 h-4 ${colorClass}`} />;
      case 'coal': return <Zap className={`w-4 h-4 ${colorClass}`} />;
      default: return <Zap className={`w-4 h-4 text-slate-400`} />;
    }
  };

  // Math totals for the sources card
  const getTotals = () => {
    let totalCostHr = 0;
    let totalEmissionsSum = 0;

    sources.forEach(s => {
      if (s.active) {
        totalCostHr += s.current * s.cost;
        totalEmissionsSum += s.current * s.emissions;
      }
    });

    const avgEmissions = totalGeneration > 0 ? (totalEmissionsSum / totalGeneration) : 0;

    return {
      cost: totalCostHr,
      emissions: avgEmissions
    };
  };

  const totals = getTotals();

  return (
    <div id="energy-sources-container" className="flex flex-col h-full rounded-2xl border border-slate-800 bg-slate-950/60 p-4 shadow-xl overflow-y-auto">
      <div className="mb-4">
        <span className="text-xs uppercase tracking-widest font-mono text-cyan-400 font-semibold block mb-1">
          Power Grid Core
        </span>
        <h3 className="text-lg font-display font-medium text-slate-100">
          Energy Sources
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          Toggle power generation facilities and slide throttles to supply current demand.
        </p>
      </div>

      {/* Generation Tapping sliders */}
      <div className="flex-grow space-y-4">
        {sources.map((src) => {
          let extraCapLabel = '';
          let warningMsg = '';
          
          if (src.type === 'solar' || src.type === 'wind') {
            const eff = getRenewableEfficiency(src.type);
            const effPercent = Math.round(eff.factor * 100);
            extraCapLabel = `${effPercent}% efficiency`;
            if (eff.factor < 0.4) {
              warningMsg = eff.reason;
            }
          }

          return (
            <div 
              key={src.id}
              className={`p-3.5 rounded-xl border transition-all duration-300 ${
                src.active 
                  ? 'bg-slate-900/40 border-slate-800 hover:border-slate-700/60' 
                  : 'bg-slate-950/10 border-slate-900/40 opacity-55'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-slate-950/80 border border-slate-800">
                    {getSourceIcon(src.type, src.color)}
                  </span>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-100 flex items-center gap-1.5 capitalize">
                      {src.name}
                      {extraCapLabel && (
                        <span className="text-[9px] font-mono text-cyan-400 px-1 rounded bg-cyan-950/30 border border-cyan-950">
                          {extraCapLabel}
                        </span>
                      )}
                    </h4>
                    <span className="text-[9px] font-mono text-slate-500">
                      Capacity: {src.capacity.toLocaleString()} MW
                    </span>
                  </div>
                </div>

                {/* On/Off Grid Toggle */}
                <button
                  id={`toggle-${src.id}`}
                  onClick={() => onUpdateSource(src.id, { active: !src.active })}
                  className={`flex items-center justify-center p-1.5 rounded-lg border transition-all cursor-pointer ${
                    src.active 
                      ? 'bg-emerald-950/80 text-emerald-400 border-emerald-800 hover:bg-emerald-900 shadow-[0_0_8px_rgba(16,185,129,0.2)]' 
                      : 'bg-slate-900 text-slate-500 border-slate-800 hover:text-slate-300'
                  }`}
                  title={src.active ? "Disconnect from grid" : "Connect to grid"}
                >
                  <Power className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Slider Controller */}
              {src.active && (
                <div className="space-y-1.5 mt-2">
                  <div className="flex justify-between items-center text-[10px] font-mono">
                    <span className="text-slate-400">Dispatch Throttle</span>
                    <span className="text-cyan-400 font-semibold">{src.target}%</span>
                  </div>
                  <input
                    id={`slider-${src.id}`}
                    type="range"
                    min="0"
                    max="100"
                    value={src.target}
                    onChange={(e) => onUpdateSource(src.id, { target: parseInt(e.target.value) })}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400 focus:outline-none"
                  />
                  
                  {/* Detailed metrics per source */}
                  <div className="grid grid-cols-3 gap-2 mt-4 text-[9px] font-mono text-slate-500 pt-1 border-t border-slate-950">
                    <div>
                      <span className="block">Output</span>
                      <span className="text-slate-300 font-semibold">
                        {Math.round(src.current).toLocaleString()} MW
                      </span>
                    </div>
                    <div>
                      <span className="block">Emissions</span>
                      <span className={`font-semibold ${src.emissions > 200 ? 'text-amber-500' : 'text-emerald-400'}`}>
                        {src.emissions} g/kWh
                      </span>
                    </div>
                    <div>
                      <span className="block">Fuel Cost</span>
                      <span className="text-slate-300 font-semibold">
                        ${src.cost}/MWh
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Display environmental warning if applicable */}
              {src.active && warningMsg && (
                <div className="mt-2.5 flex items-center gap-1.5 px-2 py-1 rounded bg-amber-950/20 text-amber-500 border border-amber-900/30 text-[9px] font-mono">
                  <ShieldAlert className="w-3 h-3 flex-shrink-0" />
                  <span className="truncate">{warningMsg}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Grid Footprint summary metrics */}
      <div className="border-t border-slate-800/80 pt-4 mt-4 space-y-3.5">
        <div>
          <div className="flex justify-between items-center text-xs font-mono text-slate-400 mb-1">
            <span>GRID LOAD GEN DECODER</span>
            <span className="text-emerald-400 font-bold font-mono">
              {Math.round(totalGeneration).toLocaleString()} MW
            </span>
          </div>
          <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-emerald-400 h-full transition-all duration-300"
              style={{ width: `${Math.min(100, (totalGeneration / 130000) * 100)}%` }}
            />
          </div>
        </div>

        {/* Aggregate Economic & Environmental footpaths */}
        <div className="grid grid-cols-2 gap-3.5">
          <div className="bg-slate-900/30 border border-slate-850 p-2.5 rounded-xl flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-orange-950/40 border border-orange-900/30 text-orange-400">
              <BadgeDollarSign className="w-4 h-4" />
            </span>
            <div>
              <span className="text-[9px] font-mono text-slate-500 block uppercase">Dispatch Cost</span>
              <span className="text-xs font-mono font-semibold text-slate-200 block mt-0.5">
                ${Math.round(totals.cost).toLocaleString()}/hr
              </span>
            </div>
          </div>

          <div className="bg-slate-900/30 border border-slate-850 p-2.5 rounded-xl flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-emerald-950/40 border border-emerald-900/30 text-emerald-400">
              <Leaf className="w-4 h-4" />
            </span>
            <div>
              <span className="text-[9px] font-mono text-slate-500 block uppercase">Clean Footprint</span>
              <span className="text-xs font-mono font-semibold text-slate-200 block mt-0.5 whitespace-nowrap">
                {Math.round(totals.emissions)} g CO₂/kWh
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
