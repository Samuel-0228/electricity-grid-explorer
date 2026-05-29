/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  Play, Pause, RotateCcw, ShieldAlert, Zap, Cpu,
  CloudSun, Cloud, CloudLightning, Sun, Moon, Sunrise, Sunset
} from 'lucide-react';
import { WeatherType, TimeOfDayType, ScenarioType } from '../types';

interface SimulationControlsProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  speed: number;
  onSetSpeed: (speed: number) => void;
  weather: WeatherType;
  onSetWeather: (weather: WeatherType) => void;
  timeOfDay: TimeOfDayType;
  onSetTimeOfDay: (timeOfDay: TimeOfDayType) => void;
  scenario: ScenarioType;
  onSetScenario: (scenario: ScenarioType) => void;
  demandModifier: number; // Percentage modifier -50 to 50
  onSetDemandModifier: (val: number) => void;
  onReset: () => void;
  autoBalance: boolean;
  onToggleAutoBalance: () => void;
  loadSheddingActive: boolean;
  onToggleLoadShedding: () => void;
  isBlackout: boolean;
  onTriggerBlackout: () => void;
}

export default function SimulationControls({
  isPlaying,
  onTogglePlay,
  speed,
  onSetSpeed,
  weather,
  onSetWeather,
  timeOfDay,
  onSetTimeOfDay,
  scenario,
  onSetScenario,
  demandModifier,
  onSetDemandModifier,
  onReset,
  autoBalance,
  onToggleAutoBalance,
  loadSheddingActive,
  onToggleLoadShedding,
  isBlackout,
  onTriggerBlackout
}: SimulationControlsProps) {

  const scenarios: { value: ScenarioType; label: string; desc: string }[] = [
    { value: 'normal', label: '📊 Normal Day', desc: 'Typical baseline consumption and conditions.' },
    { value: 'heatwave', label: '🔥 Summer Heatwave', desc: 'Extremely high residential A/C demand.' },
    { value: 'storm', label: '⛈️ Severe Storm', desc: 'Overcast clouds stop solar; gale winds surge output.' },
    { value: 'night_peak', label: '🌃 Night Peak Demand', desc: 'High evening consumer load with zero solar.' },
    { value: 'renewables_drop', label: '🌬️ Renewables Drop', desc: 'Unexpected calm winds and thick clouds.' }
  ];

  return (
    <div id="sim-controls-container" className="flex flex-col h-full rounded-2xl border border-slate-800 bg-slate-950/60 p-4 shadow-xl space-y-4 overflow-y-auto">
      <div>
        <span className="text-xs uppercase tracking-widest font-mono text-cyan-400 font-semibold block mb-1">
          Grid Simulator
        </span>
        <h3 className="text-lg font-display font-medium text-slate-100">
          Simulation Controls
        </h3>
      </div>

      {/* Scenario Selection dropdown */}
      <div className="space-y-1.5 p-3 rounded-xl bg-slate-900/30 border border-slate-900">
        <label className="text-[10px] font-mono uppercase text-slate-400 block">Scenario Blueprint</label>
        <select
          id="scenario-selector"
          value={scenario}
          onChange={(e) => onSetScenario(e.target.value as ScenarioType)}
          className="w-full text-xs bg-slate-950 border border-slate-800 text-slate-200 rounded-lg p-2 focus:outline-none focus:border-cyan-400 cursor-pointer"
        >
          {scenarios.map(sc => (
            <option key={sc.value} value={sc.value}>{sc.label}</option>
          ))}
        </select>
        <p className="text-[10px] text-slate-400 mt-1 pl-1 leading-normal italic">
          {scenarios.find(s => s.value === scenario)?.desc}
        </p>
      </div>

      {/* Speed & Run Deck */}
      <div className="flex gap-2.5 items-center">
        {/* Play/Pause Button */}
        <button
          id="play-pause-btn"
          onClick={onTogglePlay}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-semibold text-xs border transition-all cursor-pointer ${
            isPlaying 
              ? 'bg-amber-950/60 text-amber-400 border-amber-800 hover:bg-amber-900/40 shadow-[0_0_8px_rgba(245,158,11,0.2)]' 
              : 'bg-emerald-950/80 text-emerald-400 border-emerald-800 hover:bg-emerald-900 shadow-[0_0_8px_rgba(16,185,129,0.25)]'
          }`}
        >
          {isPlaying ? (
            <>
              <Pause className="w-4 h-4" /> Pause Sim
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-emerald-400" /> Start Sim
            </>
          )}
        </button>

        {/* Reset button */}
        <button
          id="reset-btn"
          onClick={onReset}
          className="p-2.5 rounded-xl border border-slate-800 bg-slate-900 text-slate-300 hover:text-slate-100 hover:bg-slate-850 transition-all cursor-pointer"
          title="Reset simulation parameters"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Time multipliers speed selectors */}
      <div className="space-y-1.5 p-3 rounded-xl bg-slate-900/30 border border-slate-900">
        <span className="text-[10px] font-mono uppercase text-slate-400 block mb-1">Time Multiplier Speed</span>
        <div className="grid grid-cols-4 gap-1.5">
          {([0.5, 1, 2, 4] as const).map(sp => (
            <button
              id={`speed-btn-${sp}`}
              key={sp}
              onClick={() => onSetSpeed(sp)}
              className={`py-1 rounded text-[10px] font-mono font-semibold border transition-all cursor-pointer ${
                speed === sp 
                  ? 'bg-cyan-950 text-cyan-400 border-cyan-700 shadow-[0_0_6px_rgba(6,182,212,0.15)]' 
                  : 'bg-slate-950 text-slate-400 border-slate-900 hover:bg-slate-900'
              }`}
            >
              {sp}x
            </button>
          ))}
        </div>
      </div>

      {/* Environment adjustments */}
      <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-900/20 border border-slate-900/60">
        {/* Time of day selector */}
        <div className="space-y-1">
          <label className="text-[9px] font-mono uppercase text-slate-400 block">Day Cycle</label>
          <div className="grid grid-cols-2 gap-1">
            {(['morning', 'noon', 'evening', 'night'] as const).map(t => {
              const getIcon = () => {
                if (t === 'morning') return <Sunrise className="w-3 h-3" />;
                if (t === 'noon') return <Sun className="w-3 h-3" />;
                if (t === 'evening') return <Sunset className="w-3 h-3" />;
                return <Moon className="w-3 h-3" />;
              };

              return (
                <button
                  id={`time-btn-${t}`}
                  key={t}
                  onClick={() => onSetTimeOfDay(t)}
                  className={`py-1.5 px-1 rounded text-[9px] font-mono capitalize border flex flex-col items-center gap-1 transition-all cursor-pointer ${
                    timeOfDay === t 
                      ? 'bg-amber-950/50 text-amber-400 border-amber-800 shadow-[0_0_6px_rgba(245,158,11,0.15)]' 
                      : 'bg-slate-950 text-slate-400 border-slate-900 hover:bg-slate-900'
                  }`}
                >
                  {getIcon()}
                  <span className="text-[8px]">{t}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Weather selector */}
        <div className="space-y-1">
          <label className="text-[9px] font-mono uppercase text-slate-400 block">Climate weather</label>
          <div className="grid grid-cols-1 gap-1">
            {(['sunny', 'cloudy', 'stormy'] as const).map(w => {
              const getIcon = () => {
                if (w === 'sunny') return <Sun className="w-3.5 h-3.5 text-amber-400" />;
                if (w === 'cloudy') return <Cloud className="w-3.5 h-3.5 text-slate-400" />;
                return <CloudLightning className="w-3.5 h-3.5 text-purple-400 animate-pulse" />;
              };

              return (
                <button
                  id={`weather-btn-${w}`}
                  key={w}
                  onClick={() => onSetWeather(w)}
                  className={`py-1 px-2.5 rounded text-[10px] font-mono capitalize border flex items-center gap-2 transition-all cursor-pointer ${
                    weather === w 
                      ? 'bg-slate-900 text-slate-100 border-slate-700' 
                      : 'bg-slate-950 text-slate-500 border-slate-950 hover:bg-slate-900 hover:text-slate-300'
                  }`}
                >
                  {getIcon()}
                  {w}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Manual Demand Slider */}
      <div className="space-y-2 p-3 rounded-xl bg-slate-900/30 border border-slate-900">
        <div className="flex justify-between text-[10px] font-mono">
          <span className="text-slate-400">Manual Consumer Slack</span>
          <span className={`font-semibold ${
            demandModifier > 0 ? 'text-rose-400' : demandModifier < 0 ? 'text-emerald-400' : 'text-slate-300'
          }`}>
            {demandModifier > 0 ? `+${demandModifier}%` : `${demandModifier}%`}
          </span>
        </div>
        <input
          id="demand-modifier-slider"
          type="range"
          min="-50"
          max="50"
          value={demandModifier}
          onChange={(e) => onSetDemandModifier(parseInt(e.target.value))}
          className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400 focus:outline-none"
        />
        <div className="flex justify-between text-[8px] font-mono text-slate-500 px-1">
          <span>-50% Light</span>
          <span>Standard load</span>
          <span>+50% Stressed</span>
        </div>
      </div>

      {/* EMERGENCY CONTROLS (Right Bottom) */}
      <div className="border-t border-slate-900 pt-4 space-y-3.5">
        <span className="text-xs font-mono uppercase text-rose-500 font-semibold block">
          Hazard Emergency Deck
        </span>

        {/* Auto Balance Switch */}
        <button
          id="autobalance-btn"
          onClick={onToggleAutoBalance}
          disabled={isBlackout}
          className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
            isBlackout 
              ? 'bg-slate-900/40 text-slate-500 border-slate-950 cursor-not-allowed' 
              : autoBalance 
                ? 'bg-cyan-950/80 text-cyan-400 border-cyan-800 shadow-[0_0_12px_rgba(6,182,212,0.25)] hover:bg-cyan-900/30' 
                : 'bg-slate-900 text-slate-400 border-slate-850 hover:text-slate-300 hover:bg-slate-850'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Cpu className={`w-4 h-4 ${autoBalance ? 'animate-spin' : ''}`} />
            <div className="text-left">
              <span className="text-xs font-bold block">Smart Dispatch Algorithm</span>
              <span className="text-[8px] font-mono text-slate-400 block">Dynamically matching demand fluctuations</span>
            </div>
          </div>
          <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${autoBalance ? 'bg-cyan-900 text-cyan-300 border border-cyan-700' : 'bg-slate-950 text-slate-500'}`}>
            {autoBalance ? 'AUTO ON' : 'OFF'}
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          {/* Load Shedding Controller */}
          <button
            id="loadshedding-btn"
            onClick={onToggleLoadShedding}
            disabled={isBlackout}
            className={`flex items-center justify-center flex-col gap-1 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              isBlackout 
                ? 'bg-slate-900/30 text-slate-600 border-slate-950 cursor-not-allowed' 
                : loadSheddingActive 
                  ? 'bg-rose-950/90 text-rose-400 border-rose-800 shadow-[0_0_8px_rgba(239,68,68,0.25)] hover:bg-rose-900' 
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-850 hover:text-slate-100'
            }`}
          >
            <ShieldAlert className={`w-4 h-4 ${loadSheddingActive ? 'animate-bounce' : ''}`} />
            <span className="text-[10px]">Load Shedding</span>
            <span className="text-[8px] font-mono text-slate-500 font-normal">Saves grid -20GW</span>
          </button>

          {/* Trigger outage/blackout */}
          <button
            id="simulate-blackout-btn"
            onClick={onTriggerBlackout}
            className={`flex items-center justify-center flex-col gap-1 py-1 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              isBlackout 
                ? 'bg-zinc-800 text-zinc-500 border-zinc-900 cursor-not-allowed' 
                : 'bg-rose-950 text-rose-400 border-rose-900 hover:bg-rose-900 shadow-[0_0_10px_rgba(239,68,68,0.2)]'
            }`}
          >
            <Zap className={`w-4 h-4 ${isBlackout ? '' : 'animate-pulse'}`} />
            <span className="text-[10px]">{isBlackout ? 'Grid Downed' : 'Simulate Outage'}</span>
            <span className="text-[8px] font-mono text-rose-300 font-normal">Forces manual trip</span>
          </button>
        </div>
      </div>
    </div>
  );
}
