/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sun, Wind, Waves, Atom, Flame, Zap, 
  Home, Building, Factory, ShieldAlert, CheckCircle, HelpCircle
} from 'lucide-react';
import { APIProvider, Map, AdvancedMarker, useMap } from '@vis.gl/react-google-maps';
import { GridNode, GenerationSource, TimeOfDayType } from '../types';

interface GridMapProps {
  nodes: GridNode[];
  sources: GenerationSource[];
  activeNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  timeOfDay: TimeOfDayType;
  supply: number;
  demand: number;
  isBlackout: boolean;
  frequency: number;
}

// Map style configurations for the prebuilt google map (Dark tech-theme)
const DARK_MAP_STYLES: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#0b0f19" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0b0f19" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#475569" }] },
  {
    featureType: "administrative",
    elementType: "geometry",
    stylers: [{ color: "#1e293b" }]
  },
  {
    featureType: "administrative.country",
    elementType: "labels.text.fill",
    stylers: [{ color: "#94a3b8" }]
  },
  {
    featureType: "landscape",
    elementType: "geometry",
    stylers: [{ color: "#060a12" }]
  },
  {
    featureType: "poi",
    stylers: [{ visibility: "off" }]
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#1a2333" }]
  },
  {
    featureType: "road",
    elementType: "geometry.stroke",
    stylers: [{ color: "#0a0d14" }]
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#475569" }]
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#0f1c3f" }]
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#1e3a8a" }]
  }
];

const GRID_CONNECTIONS = [
  { from: 'renewable_solar', to: 'transmission_substation', srcType: 'solar' },
  { from: 'renewable_wind', to: 'transmission_substation', srcType: 'wind' },
  { from: 'hydro_plant', to: 'transmission_substation', srcType: 'hydro' },
  { from: 'nuclear_plant', to: 'transmission_substation', srcType: 'nuclear' },
  { from: 'fossil_coal', to: 'transmission_substation', srcType: 'coal' },
  { from: 'fossil_gas', to: 'transmission_substation', srcType: 'gas' },
  { from: 'transmission_substation', to: 'distribution_substation' },
  { from: 'distribution_substation', to: 'consumption_industrial' },
  { from: 'distribution_substation', to: 'consumption_commercial' },
  { from: 'distribution_substation', to: 'consumption_residential' },
];

const API_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  '';
const hasValidKey = Boolean(API_KEY) && API_KEY !== 'YOUR_API_KEY' && API_KEY.trim() !== '';

// Custom React hook to bind Google Maps Polylines with clean cleanup
interface MapPolylineProps {
  key?: string;
  fromNode: GridNode;
  toNode: GridNode;
  color: string;
  isOverloaded?: boolean;
  isActive?: boolean;
}

function GridPolyline({ fromNode, toNode, color, isOverloaded, isActive }: MapPolylineProps) {
  const map = useMap();
  const glowLineRef = useRef<google.maps.Polyline | null>(null);
  const coreLineRef = useRef<google.maps.Polyline | null>(null);

  useEffect(() => {
    if (!map || !fromNode.lat || !fromNode.lng || !toNode.lat || !toNode.lng) return;

    const path = [
      { lat: fromNode.lat, lng: fromNode.lng },
      { lat: toNode.lat, lng: toNode.lng }
    ];

    // Underlay thick glowing line
    const glowLine = new google.maps.Polyline({
      path,
      geodesic: true,
      strokeColor: color,
      strokeOpacity: isActive ? 0.30 : 0.05,
      strokeWeight: isOverloaded ? 10 : 7,
      map: map,
    });

    // Thinner sharp core line
    const coreLine = new google.maps.Polyline({
      path,
      geodesic: true,
      strokeColor: color,
      strokeOpacity: isActive ? 0.90 : 0.12,
      strokeWeight: isOverloaded ? 4.5 : 3,
      map: map,
    });

    glowLineRef.current = glowLine;
    coreLineRef.current = coreLine;

    return () => {
      glowLine.setMap(null);
      coreLine.setMap(null);
    };
  }, [map, fromNode.lat, fromNode.lng, toNode.lat, toNode.lng, color, isOverloaded, isActive]);

  return null;
}

export default function GridMap({
  nodes,
  sources,
  activeNodeId,
  onSelectNode,
  timeOfDay,
  supply,
  demand,
  isBlackout,
  frequency
}: GridMapProps) {
  const [hoveredNode, setHoveredNode] = useState<GridNode | null>(null);
  const [mapType, setMapType] = useState<'schematic' | 'geographic'>('schematic');
  const [geoMapMode, setGeoMapMode] = useState<'dark' | 'hybrid' | 'terrain'>('dark');

  // Time of Day filter overlay
  const getTimeBgOverlay = () => {
    switch (timeOfDay) {
      case 'morning':
        return 'rgba(234, 179, 8, 0.05)'; // Warm yellow amber tint
      case 'noon':
        return 'rgba(255, 255, 255, 0)'; // Clear daylight
      case 'evening':
        return 'rgba(249, 115, 22, 0.08)'; // Golden sunset orange tint
      case 'night':
        return 'rgba(15, 23, 42, 0.35)'; // Dark midnight blue overlay
      default:
        return 'rgba(0, 0, 0, 0)';
    }
  };

  const getSourceIcon = (type: string) => {
    switch (type) {
      case 'solar': return <Sun className="w-5 h-5 text-amber-400" />;
      case 'wind': return <Wind className="w-5 h-5 text-emerald-400" />;
      case 'hydro': return <Waves className="w-5 h-5 text-cyan-400" />;
      case 'nuclear': return <Atom className="w-5 h-5 text-purple-400" />;
      case 'gas': return <Flame className="w-5 h-5 text-orange-400" />;
      case 'coal': return <Zap className="w-5 h-5 text-yellow-600" />;
      default: return <Zap className="w-5 h-5 text-slate-400" />;
    }
  };

  const getNodeIcon = (node: GridNode) => {
    if (node.type === 'generation') {
      const src = sources.find(s => node.id.includes(s.type));
      return src ? getSourceIcon(src.type) : <Zap className="w-5 h-5" />;
    }
    switch (node.id) {
      case 'transmission_substation':
        return <Zap className="w-5 h-5 text-yellow-500" />;
      case 'distribution_substation':
        return <Zap className="w-5 h-5 text-sky-400" />;
      case 'consumption_industrial':
        return <Factory className="w-5 h-5 text-violet-400" />;
      case 'consumption_commercial':
        return <Building className="w-5 h-5 text-indigo-400" />;
      case 'consumption_residential':
        return <Home className="w-5 h-5 text-emerald-400" />;
      default:
        return <Zap className="w-5 h-5" />;
    }
  };

  // Safe color markers
  const getNodeStateBorderColor = (node: GridNode) => {
    if (isBlackout && node.type === 'consumption') return 'border-slate-800';
    if (node.status === 'overloaded') return 'border-rose-500 shadow-[0_0_12px_rgba(239,68,68,0.5)]';
    if (node.status === 'offline') return 'border-slate-700';
    
    switch (node.type) {
      case 'generation': return 'border-yellow-500/80';
      case 'transmission': return 'border-orange-500/80';
      case 'distribution': return 'border-sky-500/80';
      case 'consumption': return 'border-emerald-500/80';
    }
  };

  // Compute energy balance state to color the lines
  const getFlowAnimationClass = () => {
    if (isBlackout) return 'flow-anim-tripped';
    const ratio = supply / (demand || 1);
    if (ratio < 0.9) return 'flow-anim-slow animate-flicker';
    if (ratio > 1.25) return 'flow-anim-fast';
    return 'flow-anim-medium';
  };

  const getFlowStrokeColor = (isOverloadedLine = false) => {
    if (isBlackout) return '#1e293b'; 
    const ratio = supply / (demand || 1);
    if (isOverloadedLine || ratio < 0.9) return '#ef4444'; // Red alarm
    if (ratio > 1.25) return '#f59e0b'; // energetic yellow
    return '#06b6d4'; // clean neon blue
  };

  // Node details finder
  const activeNode = nodes.find(n => n.id === activeNodeId);

  // --- RENDER FALLBACK: NO KEY MAP OVERLAY SPLASH
  if (mapType === 'geographic' && !hasValidKey) {
    return (
      <div id="grid-map-container" className="relative flex flex-col h-full rounded-2xl border border-slate-800 bg-slate-950/60 overflow-hidden shadow-2xl">
        {/* Header toolbar */}
        <div className="absolute top-4 left-4 z-10 flex flex-col pointer-events-none">
          <span className="text-xs uppercase tracking-widest font-mono text-cyan-400 font-semibold mb-1">
            Geographic Map Mode
          </span>
          <h3 className="text-lg font-display font-medium text-slate-100 flex items-center gap-2">
            Real-world Grid Synced Map
          </h3>
        </div>

        <div className="absolute top-4 right-4 z-10 flex items-center gap-2 font-mono text-xs">
          <button
            onClick={() => setMapType('schematic')}
            className="px-3 py-1.5 rounded-lg border bg-cyan-950/80 text-cyan-400 border-cyan-800 shadow-[0_0_8px_rgba(6,182,212,0.25)] flex items-center gap-1.5 cursor-pointer transition-all hover:bg-cyan-900"
          >
            ← Back to Schematic
          </button>
        </div>

        {/* Splash screen styled card */}
        <div className="flex-grow flex items-center justify-center min-h-[450px] lg:min-h-[500px] p-6 lg:p-12 text-center bg-slate-950/90 relative z-0">
          <div className="max-w-md w-full bg-slate-900/80 border border-slate-800 rounded-2xl p-6 lg:p-8 backdrop-blur-md shadow-2xl flex flex-col items-center">
            <div className="p-3.5 bg-cyan-950/60 text-cyan-400 rounded-2xl border border-cyan-800 mb-4 animate-[pulse_2s_infinite]">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h4 className="text-base font-display font-bold text-slate-100 mb-2">Google Maps API Key Required</h4>
            <p className="text-xs text-slate-300 leading-relaxed mb-6">
              Connect Google Maps to overlay high-voltage transmission lines, active power generation plants, and consumer sectors onto a real geographic layer.
            </p>

            <div className="w-full text-left space-y-3.5 font-mono text-xs bg-slate-950/80 border border-slate-900 rounded-xl p-4 mb-6">
              <div className="flex items-start gap-2.5">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800 flex items-center justify-center font-bold text-[10px]">1</span>
                <div>
                  <a 
                    href="https://console.cloud.google.com/google/maps-apis/start?utm_campaign=gmp-code-assist-ais" 
                    target="_blank" 
                    rel="noopener" 
                    className="text-cyan-400 hover:text-cyan-300 underline font-semibold transition-colors"
                  >
                    Obtain a Google Maps API Key
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800 flex items-center justify-center font-bold text-[10px]">2</span>
                <div className="text-slate-300 leading-normal">
                  Click the <strong className="text-slate-100">Settings</strong> (⚙️ gear icon, top-right of the chat panel).
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800 flex items-center justify-center font-bold text-[10px]">3</span>
                <div className="text-slate-300 leading-normal">
                  Select <strong className="text-slate-100">Secrets</strong>, then enter name <code className="text-cyan-400 px-1 py-0.5 rounded border border-cyan-900">GOOGLE_MAPS_PLATFORM_KEY</code>.
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800 flex items-center justify-center font-bold text-[10px]/[10px]">4</span>
                <div className="text-slate-300 leading-normal">
                  Paste your API key value, press <strong className="text-slate-100">Enter</strong>, and wait seconds for the auto-rebuild.
                </div>
              </div>
            </div>

            <p className="text-[10px] text-slate-400 leading-snug">
              The platform updates instantly without page reloading!
            </p>
          </div>
        </div>

        {/* Footer info bar */}
        <div className="border-t border-slate-800/80 p-4 bg-slate-950/80 backdrop-blur-lg">
          <div className="flex items-center gap-2 text-xs text-slate-400 py-2 font-mono">
            <HelpCircle className="w-4 h-4 text-cyan-500 animate-[bounce_2.5s_infinite]" />
            Return to Schematic mode to run the power grid simulation locally.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id="grid-map-container" className="relative flex flex-col h-full rounded-2xl border border-slate-800 bg-slate-950/60 overflow-hidden shadow-2xl">
      {/* Title Header */}
      <div className="absolute top-4 left-4 z-10 flex flex-col pointer-events-none">
        <span className="text-xs uppercase tracking-widest font-mono text-cyan-400 font-semibold mb-1">
          {mapType === 'schematic' ? 'Interactive Blueprint' : 'Geographic Grid'}
        </span>
        <h3 className="text-lg font-display font-medium text-slate-100 flex items-center gap-2">
          {mapType === 'schematic' ? 'Grid Synced Matrix' : 'Live California Grid'}
          {isBlackout ? (
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-rose-950 text-rose-400 border border-rose-800 flex items-center gap-1">
              <ShieldAlert className="w-3 h-3 animate-pulse" /> GRID BLACKOUT
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950 text-emerald-400 border border-emerald-800 flex items-center gap-1">
              <CheckCircle className="w-3 h-3" /> STABLE LOOP
            </span>
          )}
        </h3>
      </div>

      {/* Floating View Toggles */}
      <div className="absolute top-4 right-4 z-10 flex flex-wrap items-center justify-end gap-2 font-mono text-xs">
        {/* Toggle Controls Wrap */}
        <div className="flex items-center rounded-lg bg-slate-900/95 border border-slate-800 p-0.5 shadow-xl">
          <button
            onClick={() => setMapType('schematic')}
            className={`px-3 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 ${
              mapType === 'schematic'
                ? 'bg-slate-800 text-cyan-400 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Schematic
          </button>
          
          <button
            onClick={() => setMapType('geographic')}
            className={`px-3 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 ${
              mapType === 'geographic'
                ? 'bg-slate-800 text-cyan-400 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Geographic
          </button>
        </div>

        {/* Google Maps View Modes if visible */}
        {mapType === 'geographic' && hasValidKey && (
          <div className="flex items-center rounded-lg bg-slate-900/95 border border-slate-800 p-0.5 shadow-xl">
            <button
              onClick={() => setGeoMapMode('dark')}
              className={`px-2 py-1 rounded text-[10px] transition-all cursor-pointer ${
                geoMapMode === 'dark' ? 'bg-slate-800 text-cyan-300 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Dark Team
            </button>
            <button
              onClick={() => setGeoMapMode('hybrid')}
              className={`px-2 py-1 rounded text-[10px] transition-all cursor-pointer ${
                geoMapMode === 'hybrid' ? 'bg-slate-800 text-cyan-300 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Satellite
            </button>
            <button
              onClick={() => setGeoMapMode('terrain')}
              className={`px-2 py-1 rounded text-[10px] transition-all cursor-pointer ${
                geoMapMode === 'terrain' ? 'bg-slate-800 text-cyan-300 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Terrain
            </button>
          </div>
        )}
      </div>

      {/* Time of Day overlay */}
      <div 
        className="absolute inset-0 transition-all duration-1000 pointer-events-none z-[1]"
        style={{ backgroundColor: getTimeBgOverlay() }}
      />

      {/* Map Content Body Area */}
      <div className="relative w-full flex-grow min-h-[450px] lg:min-h-[500px]">
        {mapType === 'schematic' ? (
          /* SCHEMATIC BLUEPRINT VIEW (SVG Canvas) */
          <svg 
            viewBox="0 0 1000 640" 
            className="w-full h-full select-none"
            style={{ width: '100%', height: '100%', display: 'block' }}
          >
            {/* Subtle Grid Matrix Wallpaper/Skins */}
            <defs>
              <pattern id="grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(148, 163, 184, 0.03)" strokeWidth="1" />
              </pattern>
              <radialGradient id="sun-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(245, 158, 11, 0.15)" />
                <stop offset="100%" stopColor="rgba(245, 158, 11, 0)" />
              </radialGradient>
              <radialGradient id="center-map-glow" cx="50%" cy="50%" r="60%">
                <stop offset="0%" stopColor="rgba(6, 182, 212, 0.04)" />
                <stop offset="100%" stopColor="rgba(11, 15, 20, 0)" />
              </radialGradient>
            </defs>

            {/* Grid Blueprint & Center Glow */}
            <rect width="100%" height="100%" fill="url(#grid-pattern)" />
            <circle cx="500" cy="320" r="400" fill="url(#center-map-glow)" />

            {/* Landscape Isometric Terrain */}
            <g opacity="0.12" fill="none" stroke="#64748b" strokeWidth="1">
              <path d="M100,280 L200,200 L350,220 L450,140 L600,160 L750,120 L900,180" />
              <path d="M50,380 L180,300 L280,310 L400,220 L550,250 L680,180 L850,240" />
              <path d="M80,180 Q 200,80 320,180 T 560,180 T 800,180" strokeDasharray="3 3"/>
            </g>

            {/* Isometric Land Mass base curves */}
            <g fill="rgba(15, 23, 42, 0.6)" stroke="rgba(148, 163, 184, 0.07)" strokeWidth="1.5">
              {/* Left Peak (Solar/Coal area) */}
              <path d="M 80 260 L 280 180 L 480 300 L 280 380 Z" />
              {/* Right Peak (Hydro/Wind area) */}
              <path d="M 520 180 L 720 110 L 920 230 L 720 300 Z" />
              {/* Center Grid Core Zone */}
              <path d="M 200 400 L 500 240 L 800 400 L 500 560 Z" />
              {/* Bottom Consumption Zone (City blocks boundary) */}
              <path d="M 150 490 L 500 310 L 850 490 L 500 630 Z" />
            </g>

            {/* HYDRO WATER RESERVOIR & DAM VISUAL (Top Right) */}
            <g transform="translate(730, 150)">
              <path d="M 0 30 L 80 -10 L 100 10 L 20 50 Z" fill="rgba(30, 41, 59, 0.9)" stroke="rgba(6, 182, 212, 0.3)" />
              {!isBlackout && (
                <motion.path 
                  d="M 21 44 L 21 70 M 35 37 L 35 64 M 49 30 L 49 57 M 63 23 L 63 50" 
                  stroke="#22d3ee" 
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  opacity="0.8"
                  animate={{ strokeDashoffset: [0, 12] }}
                  transition={{ repeat: Infinity, ease: "linear", duration: 0.8 }}
                  style={{ strokeDasharray: "4 4" }}
                />
              )}
              <ellipse cx="40" cy="72" rx="40" ry="10" fill="rgba(6, 182, 212, 0.15)" stroke="rgba(6,182,212,0.4)" />
            </g>

            {/* WIND TURBINE ANIMATIONS (Top Center) */}
            <g transform="translate(620,  120)" className="text-slate-500">
              {/* Turbine 1 */}
              <line x1="0" y1="40" x2="0" y2="0" stroke="#94a3b8" strokeWidth="2.5" />
              <g transform="translate(0, 0)">
                <motion.g
                  animate={{ rotate: isBlackout ? 12 : [0, 360] }}
                  transition={{ 
                    repeat: Infinity, 
                    ease: "linear", 
                    duration: timeOfDay === 'night' ? 4 : 2.5 
                  }}
                >
                  <circle cx="0" cy="0" r="2.5" fill="#f1f5f9" />
                  <line x1="0" y1="0" x2="0" y2="-18" stroke="#f1f5f9" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="0" y1="0" x2="15" y2="10" stroke="#f1f5f9" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="0" y1="0" x2="-15" y2="10" stroke="#f1f5f9" strokeWidth="1.5" strokeLinecap="round" />
                </motion.g>
              </g>

              {/* Turbine 2 */}
              <g transform="translate(45, -15)">
                <line x1="0" y1="35" x2="0" y2="0" stroke="#94a3b8" strokeWidth="2" />
                <motion.g
                  animate={{ rotate: isBlackout ? 45 : [0, 360] }}
                  transition={{ 
                    repeat: Infinity, 
                    ease: "linear", 
                    duration: timeOfDay === 'night' ? 5 : 3 
                  }}
                >
                  <circle cx="0" cy="0" r="2" fill="#f1f5f9" />
                  <line x1="0" y1="0" x2="0" y2="-15" stroke="#f1f5f9" strokeWidth="1.2" />
                  <line x1="0" y1="0" x2="13" y2="8" stroke="#f1f5f9" strokeWidth="1.2" />
                  <line x1="0" y1="0" x2="-13" y2="8" stroke="#f1f5f9" strokeWidth="1.2" />
                </motion.g>
              </g>
            </g>

            {/* HISTORIC SMOKE / STEAM PIPES (Coal Thermal Stack Power Plant Top Left) */}
            <g transform="translate(250, 190)">
              <rect x="0" y="10" width="8" height="30" fill="#475569" rx="1" />
              <rect x="15" y="0" width="8" height="40" fill="#334155" rx="1" />
              <circle cx="19" cy="2" r="1.5" fill="#f87171" className="animate-pulse" />
              <circle cx="4" cy="12" r="1.5" fill="#f87171" className="animate-pulse" />
              
              {!isBlackout && (
                <>
                  <motion.circle 
                    cx="19" cy="-5" r="4" fill="rgba(148,163,184,0.3)" 
                    animate={{ y: [-5, -30], x: [19, 24], scale: [1, 2], opacity: [0.6, 0] }}
                    transition={{ repeat: Infinity, duration: 2.5 }}
                  />
                  <motion.circle 
                    cx="4" cy="5" r="3" fill="rgba(148,163,184,0.2)" 
                    animate={{ y: [5, -15], x: [4, -1], scale: [1, 1.8], opacity: [0.5, 0] }}
                    transition={{ repeat: Infinity, duration: 1.8, delay: 0.6 }}
                  />
                </>
              )}
            </g>

            {/* SOLAR PANEL MATRIX (Top Left Side panel drawings) */}
            <g transform="translate(140, 130)" opacity={timeOfDay === 'night' ? 0.25 : 0.85}>
              <path d="M 0 10 L 15 5 L 25 15 L 10 20 Z" fill="#1e293b" stroke="#38bdf8" strokeWidth="0.5" />
              <path d="M 30 5 L 45 0 L 55 10 L 40 15 Z" fill="#1e293b" stroke="#38bdf8" strokeWidth="0.5" />
              <path d="M 12 25 L 27 20 L 37 30 L 22 35 Z" fill="#1e293b" stroke="#38bdf8" strokeWidth="0.5" />
              <path d="M 42 20 L 57 15 L 67 25 L 52 30 Z" fill="#1e293b" stroke="#38bdf8" strokeWidth="0.5" />
            </g>

            {/* INDUSTRIAL SMOKESTACKS (Consumption Bottom-Left) */}
            <g transform="translate(230, 480)">
              <path d="M0,40 L15,10 L30,40 Z" fill="rgba(71, 85, 105, 0.5)" stroke="rgba(251, 191, 36, 0.1)" />
              <rect x="12" y="30" width="20" height="15" fill="rgba(51, 65, 85, 0.4)" />
              <circle cx="22" cy="38" r="4" fill="none" stroke="#64748b" strokeWidth="1" strokeDasharray="2 1" className={isBlackout ? "" : "animate-[spin_4s_linear_infinite]"} />
            </g>

            {/* COMMERCIAL TOWERS (Skyscrapers bottom center) */}
            <g transform="translate(490, 440)">
              <rect x="-30" y="0" width="22" height="60" fill="rgba(30, 41, 59, 0.8)" stroke="rgba(255,255,255,0.06)" rx="1" />
              <g opacity={isBlackout ? 0.05 : 0.75} fill={supply < demand ? "#f43f5e" : "#eab308"}>
                <rect x="-26" y="8" width="4" height="6" rx="0.5" className={supply < demand ? "animate-flicker" : ""} />
                <rect x="-18" y="8" width="4" height="6" rx="0.5" />
                <rect x="-26" y="18" width="4" height="6" rx="0.5" />
                <rect x="-18" y="18" width="4" height="6" rx="0.5" />
                <rect x="-26" y="28" width="4" height="6" rx="0.5" />
                <rect x="-18" y="28" width="4" height="6" rx="0.5" />
                <rect x="-26" y="38" width="4" height="6" rx="0.5" />
                <rect x="-18" y="38" width="4" height="6" rx="0.5" />
                <rect x="-26" y="48" width="4" height="6" rx="0.5" />
                <rect x="-18" y="48" width="4" height="6" rx="0.5" />
              </g>
              <path d="M -19 -2 L -19 -15" stroke="#f43f5e" strokeWidth="1" opacity={isBlackout ? 0.1 : 1} />
              <circle cx="-19" cy="-15" r="1.5" fill="#f43f5e" className="animate-pulse" />

              <rect x="5" y="-20" width="28" height="85" fill="rgba(15, 23, 42, 0.9)" stroke="rgba(255,255,255,0.08)" rx="1.5" />
              <g opacity={isBlackout ? 0.05 : 0.85} fill={supply < demand ? "#f43f5e" : "#38bdf8"}>
                <rect x="10" y="-12" width="6" height="6" rx="0.5" />
                <rect x="21" y="-12" width="6" height="6" rx="0.5" />
                <rect x="10" y="-1" width="6" height="6" rx="0.5" />
                <rect x="21" y="-1" width="6" height="6" rx="0.5" />
                <rect x="10" y="10" width="6" height="6" rx="0.5" />
                <rect x="21" y="10" width="6" height="6" rx="0.5" />
                <rect x="10" y="21" width="6" height="6" rx="0.5" />
                <rect x="21" y="21" width="6" height="6" rx="0.5" />
                <rect x="10" y="32" width="6" height="6" rx="0.5" />
                <rect x="21" y="32" width="6" height="6" rx="0.5" />
                <rect x="10" y="43" width="6" height="6" rx="0.5" />
                <rect x="21" y="43" width="6" height="6" rx="0.5" />
                <rect x="10" y="54" width="6" height="6" rx="0.5" />
                <rect x="21" y="54" width="6" height="6" rx="0.5" />
              </g>
            </g>

            {/* SUBURBAN RESIDENTIAL HOMES (Bottom Right) */}
            <g transform="translate(730, 470)" opacity={isBlackout ? 0.2 : 1}>
              <g transform="translate(0, 0)">
                <polygon points="15,0 0,12 30,12" fill="#ef4444" />
                <rect x="3" y="12" width="24" height="15" fill="#e2e8f0" />
                <rect x="12" y="17" width="6" height="10" fill="#78350f" />
                <rect x="6" y="15" width="4" height="4" fill="#fbbf24" stroke="#d97706" strokeWidth="0.5" />
              </g>
              <g transform="translate(38, 15)">
                <polygon points="12,0 0,10 24,10" fill="#2563eb" />
                <rect x="2" y="10" width="20" height="12" fill="#cbd5e1" />
                <rect x="6" y="13" width="4" height="4" fill="#fbbf24" />
                <rect x="14" y="13" width="4" height="4" fill="#fbbf24" />
              </g>
              <circle cx="-12" cy="20" r="7" fill="#10b981" opacity="0.4" />
              <line x1="-12" y1="20" x2="-12" y2="28" stroke="#78350f" strokeWidth="1.5" />
            </g>

            {/* TRANSMISSION TOWER DESIGNS */}
            <g transform="translate(485, 250)" stroke="#64748b" strokeWidth="1.5" fill="none">
              <line x1="15" y1="60" x2="15" y2="10" />
              <line x1="5" y1="60" x2="15" y2="10" />
              <line x1="25" y1="60" x2="15" y2="10" />
              <line x1="-5" y1="22" x2="35" y2="22" />
              <line x1="-10" y1="36" x2="40" y2="36" />
              <line x1="10" y1="50" x2="20" y2="36" />
              <line x1="20" y1="50" x2="10" y2="36" />
              <line x1="10" y1="36" x2="20" y2="22" />
              <line x1="20" y1="36" x2="10" y2="22" />
              <line x1="11" y1="22" x2="15" y2="10" />
              <line x1="19" y1="22" x2="15" y2="10" />
              <line x1="15" y1="10" x2="15" y2="2" stroke="#eab308" strokeWidth="1" />
              <circle cx="15" cy="2" r="1.5" fill="#f59e0b" className="animate-ping" />
            </g>

            {/* GRID CONNECTIVITY PATHWAYS */}
            <g fill="none">
              <path id="path-solar-trans" d="M 220 155 Q 350 160 500 285" stroke="rgba(148, 163, 184, 0.15)" strokeWidth="4" />
              <path d="M 220 155 Q 350 160 500 285" stroke={getFlowStrokeColor()} strokeWidth="3" className={getFlowAnimationClass()} strokeDasharray="5 15" opacity={sources.find(s=>s.type==='solar')?.active ? 1 : 0.1} />

              <path id="path-wind-trans" d="M 615 145 Q 560 210 500 285" stroke="rgba(148, 163, 184, 0.15)" strokeWidth="4" />
              <path d="M 615 145 Q 560 210 500 285" stroke={getFlowStrokeColor()} strokeWidth="3" className={getFlowAnimationClass()} strokeDasharray="5 15" opacity={sources.find(s=>s.type==='wind')?.active ? 1 : 0.1} />

              <path id="path-hydro-trans" d="M 820 220 Q 660 260 500 285" stroke="rgba(148, 163, 184, 0.15)" strokeWidth="4" />
              <path d="M 820 220 Q 660 260 500 285" stroke={getFlowStrokeColor()} strokeWidth="3" className={getFlowAnimationClass()} strokeDasharray="5 15" opacity={sources.find(s=>s.type==='hydro')?.active ? 1 : 0.1} />

              <path id="path-nuclear-trans" d="M 180 380 Q 320 330 500 285" stroke="rgba(148, 163, 184, 0.15)" strokeWidth="4" />
              <path d="M 180 380 Q 320 330 500 285" stroke={getFlowStrokeColor()} strokeWidth="3" className={getFlowAnimationClass()} strokeDasharray="5 15" opacity={sources.find(s=>s.type==='nuclear')?.active ? 1 : 0.1} />

              <path id="path-coal-trans" d="M 320 440 Q 420 360 500 285" stroke="rgba(148, 163, 184, 0.15)" strokeWidth="4" />
              <path d="M 320 440 Q 420 360 500 285" stroke={getFlowStrokeColor()} strokeWidth="3" className={getFlowAnimationClass()} strokeDasharray="5 15" opacity={sources.find(s=>s.type==='coal')?.active || sources.find(s=>s.type==='gas')?.active ? 1 : 0.1} />

              <path id="path-trans-dist" d="M 500 285 L 520 410" stroke="rgba(148, 163, 184, 0.2)" strokeWidth="7" strokeLinecap="round" />
              <path d="M 500 285 L 520 410" stroke={getFlowStrokeColor(supply > 92000)} strokeWidth="5.5" className={getFlowAnimationClass()} strokeDasharray="8 16" />

              <path d="M 520 410 Q 390 470 280 520" stroke="rgba(148, 163, 184, 0.15)" strokeWidth="4.5" />
              <path d="M 520 410 Q 390 470 280 520" stroke={getFlowStrokeColor()} strokeWidth="3.2" className={getFlowAnimationClass()} strokeDasharray="4 14" opacity={isBlackout ? 0.05 : 1} />

              <path d="M 520 410 L 520 500" stroke="rgba(148, 163, 184, 0.15)" strokeWidth="4.5" />
              <path d="M 520 410 L 520 500" stroke={getFlowStrokeColor()} strokeWidth="3.2" className={getFlowAnimationClass()} strokeDasharray="4 14" opacity={isBlackout ? 0.05 : 1} />

              <path d="M 520 410 Q 640 450 760 490" stroke="rgba(148, 163, 184, 0.15)" strokeWidth="4.5" />
              <path d="M 520 410 Q 640 450 760 490" stroke={getFlowStrokeColor()} strokeWidth="3.2" className={getFlowAnimationClass()} strokeDasharray="4 14" opacity={isBlackout ? 0.05 : 1} />
            </g>

            {/* INTERACTIVE SCHEMATIC NODES */}
            {nodes.map((node) => {
              const isSelected = node.id === activeNodeId;
              const isHovered = hoveredNode?.id === node.id;
              
              const xVal = node.x * 10;
              const yVal = node.y * 6.4;

              return (
                <g 
                  key={node.id} 
                  transform={`translate(${xVal}, ${yVal})`}
                  className="cursor-pointer"
                  onClick={() => onSelectNode(isSelected ? null : node.id)}
                  onMouseEnter={() => setHoveredNode(node)}
                  onMouseLeave={() => setHoveredNode(null)}
                >
                  <AnimatePresence>
                    {(isSelected || isHovered) && (
                      <motion.circle
                        cx="0"
                        cy="0"
                        r="26"
                        fill="none"
                        stroke={node.status === 'overloaded' ? '#f43f5e' : '#22d3ee'}
                        strokeWidth="1.5"
                        initial={{ scale: 0.6, opacity: 1 }}
                        animate={{ scale: [0.8, 1.4, 0.8], opacity: [1, 0.3, 1] }}
                        exit={{ opacity: 0 }}
                        transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                      />
                    )}
                  </AnimatePresence>

                  <circle 
                    cx="0"
                    cy="0"
                    r="18"
                    className={`transition-all duration-300 ${
                      isSelected 
                        ? 'fill-cyan-950/90 stroke-cyan-400 stroke-2 shadow-[0_0_15px_rgba(34,211,238,0.5)]' 
                        : isHovered 
                          ? 'fill-slate-900/90 stroke-slate-300 stroke-1.5' 
                          : 'fill-slate-950/80 stroke-slate-700 stroke-1'
                    }`}
                  />

                  <circle 
                    cx="12"
                    cy="-12"
                    r="4"
                    className={`${
                      isBlackout && node.type === 'consumption'
                        ? 'fill-slate-700'
                        : node.status === 'overloaded'
                          ? 'fill-rose-500 animate-ping'
                          : node.status === 'offline'
                            ? 'fill-slate-600'
                            : 'fill-emerald-400'
                    }`}
                  />
                  
                  <circle 
                    cx="12"
                    cy="-12"
                    r="3.5"
                    className={`${
                      isBlackout && node.type === 'consumption'
                        ? 'fill-slate-700'
                        : node.status === 'overloaded'
                          ? 'fill-rose-500'
                          : node.status === 'offline'
                            ? 'fill-slate-600'
                            : 'fill-emerald-400'
                    }`}
                  />

                  <g transform="translate(-10, -10)" className="text-slate-300 scale-[0.85] pointer-events-none">
                    {getNodeIcon(node)}
                  </g>

                  <text
                    x="0"
                    y="28"
                    textAnchor="middle"
                    className={`text-[10px] font-mono tracking-wide transition-colors ${
                      isSelected ? 'fill-cyan-400 font-bold' : 'fill-slate-300'
                    }`}
                    style={{ textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}
                  >
                    {node.name}
                  </text>
                </g>
              );
            })}

            {/* Cloud Details */}
            {timeOfDay !== 'night' && (
              <g opacity={timeOfDay === 'evening' ? 0.3 : 0.65}>
                <motion.g
                  initial={{ x: -100 }}
                  animate={{ x: 1100 }}
                  transition={{ repeat: Infinity, duration: 60, ease: "linear" }}
                >
                  <path d="M 50 80 Q 60 70 75 75 Q 85 65 100 70 Q 115 65 125 75 Q 135 80 120 90 L 60 90 Z" fill="rgba(255,255,255,0.06)" />
                  <path d="M 400 50 Q 415 35 435 40 Q 450 25 470 30 Q 490 25 500 40 Q 515 45 495 60 L 415 60 Z" fill="rgba(255,255,255,0.04)" />
                </motion.g>
              </g>
            )}
          </svg>
        ) : (
          /* PREBUILT GEOGRAPHIC MAP VIEW (Google Maps with Overlays) */
          <APIProvider apiKey={API_KEY} version="weekly">
            <div className="w-full h-full min-h-[450px] lg:min-h-[500px]">
              <Map
                defaultCenter={{ lat: 38.15, lng: -121.2 }}
                defaultZoom={8}
                mapId="GRID_EXPLORER_MAP"
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                gestureHandling="cooperative"
                style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }}
                options={{
                  disableDefaultUI: true,
                  zoomControl: true,
                  styles: geoMapMode === 'dark' ? DARK_MAP_STYLES : undefined,
                }}
                mapTypeId={
                  geoMapMode === 'hybrid'
                    ? 'hybrid'
                    : geoMapMode === 'terrain'
                      ? 'terrain'
                      : 'roadmap'
                }
              >
                {/* Flow lines over the map */}
                {GRID_CONNECTIONS.map((conn, index) => {
                  const fromNode = nodes.find(n => n.id === conn.from);
                  const toNode = nodes.find(n => n.id === conn.to);
                  if (!fromNode || !toNode) return null;

                  // High Voltage or distribution loading check
                  const isOverloaded = fromNode.id === 'transmission_substation' 
                    ? (supply > 95000) 
                    : fromNode.id === 'distribution_substation' 
                      ? (supply > 105000) 
                      : fromNode.status === 'overloaded';

                  const isActive = conn.srcType 
                    ? (sources.find(s => s.type === conn.srcType)?.active && !isBlackout)
                    : !isBlackout;

                  const lineColor = isBlackout
                    ? '#334155' 
                    : isOverloaded
                      ? '#ef4444' 
                      : supply / (demand || 1) > 1.25
                        ? '#f59e0b' 
                        : '#22d3ee'; 

                  return (
                    <GridPolyline 
                      key={`geo-conn-${conn.from}-${conn.to}-${index}`}
                      fromNode={fromNode}
                      toNode={toNode}
                      color={lineColor}
                      isOverloaded={isOverloaded}
                      isActive={isActive}
                    />
                  );
                })}

                {/* Markers over Google Maps */}
                {nodes.map((node) => {
                  const isSelected = node.id === activeNodeId;
                  const isHovered = hoveredNode?.id === node.id;

                  return (
                    <AdvancedMarker
                      key={`geo-marker-${node.id}`}
                      position={{ lat: node.lat!, lng: node.lng! }}
                      onClick={() => onSelectNode(isSelected ? null : node.id)}
                    >
                      <div 
                        className="relative flex flex-col items-center select-none cursor-pointer"
                        style={{ transform: 'translate(0, -50%)' }} // shift alignment perfectly centered
                        onMouseEnter={() => setHoveredNode(node)}
                        onMouseLeave={() => setHoveredNode(null)}
                      >
                        {/* Orbit Pulse Ring */}
                        {(isSelected || isHovered) && (
                          <div 
                            className={`absolute rounded-full w-10 h-10 border animate-ping opacity-60 pointer-events-none -mt-3.5 ${
                              node.status === 'overloaded' ? 'border-rose-500' : 'border-cyan-400'
                            }`}
                          />
                        )}

                        {/* Round cyber grid icon container */}
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 relative ${
                          isSelected 
                            ? 'bg-cyan-950/95 border-2 border-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.5)] scale-110' 
                            : 'bg-slate-950/90 border border-slate-700 hover:border-slate-350 text-slate-300 hover:text-white'
                        }`}>
                          <span className="scale-[0.8]">
                            {getNodeIcon(node)}
                          </span>

                          {/* Beacon node status pill dot */}
                          <span className={`absolute top-0 right-0 w-2.5 h-2.5 rounded-full border border-slate-950 ${
                            isBlackout && node.type === 'consumption'
                              ? 'bg-slate-700'
                              : node.status === 'overloaded'
                                ? 'bg-rose-500 animate-pulse'
                                : node.status === 'offline'
                                  ? 'bg-slate-600'
                                  : 'bg-emerald-400'
                          }`} />
                        </div>

                        {/* Title text tag */}
                        <span className={`text-[10px] font-mono tracking-wide mt-1 whitespace-nowrap px-1.5 py-0.5 rounded bg-slate-950/95 border border-slate-800/80 shadow-2xl ${
                          isSelected ? 'text-cyan-400 font-bold' : 'text-slate-200 font-medium'
                        }`} style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}>
                          {node.name}
                        </span>
                      </div>
                    </AdvancedMarker>
                  );
                })}
              </Map>
            </div>
          </APIProvider>
        )}

        {/* Floating Tooltip details if an element is hovered */}
        <AnimatePresence>
          {hoveredNode && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.12 }}
              className="absolute pointer-events-none z-20 px-3 py-2.5 rounded-xl bg-slate-900/95 border border-slate-700/80 shadow-2xl backdrop-blur-md max-w-[240px]"
              style={{
                left: mapType === 'schematic' ? `${hoveredNode.x}%` : '50%',
                top: mapType === 'schematic' ? `${hoveredNode.y - 12}%` : '50%',
                transform: mapType === 'schematic' ? 'translate(-50%, -100%)' : 'translate(-50%, -50%)'
              }}
            >
              <div className="flex items-center gap-2 mb-1.5">
                <span className={`p-1 rounded bg-slate-800 border ${getNodeStateBorderColor(hoveredNode)}`}>
                  {getNodeIcon(hoveredNode)}
                </span>
                <div>
                  <h4 className="text-xs font-semibold text-slate-100">{hoveredNode.name}</h4>
                  <span className="text-[9px] text-slate-400 font-mono capitalize">{hoveredNode.type} Node</span>
                </div>
              </div>
              <p className="text-[10px] text-slate-350 leading-normal my-1">{hoveredNode.description}</p>
              
              <div className="grid grid-cols-2 gap-2 mt-2 pt-1.5 border-t border-slate-800 text-[10px] font-mono">
                <div>
                  <span className="text-slate-400 block text-[9px]">Current Feed</span>
                  <span className={`font-semibold ${
                    hoveredNode.status === 'overloaded' ? 'text-rose-400' : 'text-slate-200'
                  }`}>
                    {hoveredNode.load.toLocaleString()} MW
                  </span>
                </div>
                {hoveredNode.maxCapacity && (
                  <div>
                    <span className="text-slate-400 block text-[9px]">Max Limit</span>
                    <span className="text-slate-300 font-semibold">{hoveredNode.maxCapacity.toLocaleString()} MW</span>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* FOOTER INSPECTOR ACCORDION SECTION */}
      <div className="border-t border-slate-800/80 p-4 bg-slate-950/80 backdrop-blur-lg">
        <AnimatePresence mode="wait">
          {activeNode ? (
            <motion.div 
              key={`inspector-${activeNode.id}`}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.12 }}
              className="flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start md:items-center gap-3">
                <div className={`p-3 rounded-xl bg-slate-900 border ${getNodeStateBorderColor(activeNode)}`}>
                  {getNodeIcon(activeNode)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-display font-medium text-slate-100">{activeNode.name}</h4>
                    <span className="text-[10px] font-mono uppercase bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700">
                      {activeNode.type}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 max-w-[600px] leading-relaxed">{activeNode.description}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-6 bg-slate-900/40 p-3 rounded-xl border border-slate-800/60 min-w-[200px]">
                <div className="flex-1 text-center border-r border-slate-800/80">
                  <span className="text-[9px] font-mono text-slate-400 block uppercase">Operational Status</span>
                  <span className={`text-xs font-mono font-bold mt-1 inline-block ${
                    isBlackout && activeNode.type === 'consumption'
                      ? 'text-rose-400'
                      : activeNode.status === 'overloaded'
                        ? 'text-rose-400 animate-pulse'
                        : activeNode.status === 'offline'
                          ? 'text-slate-400'
                          : 'text-emerald-400'
                  }`}>
                    {isBlackout && activeNode.type === 'consumption'
                      ? 'BLACKED OUT'
                      : activeNode.status === 'overloaded'
                        ? 'OVERLOAD STRESS'
                        : activeNode.status === 'offline'
                          ? 'OFFLINE'
                          : 'OPERATIONAL'}
                  </span>
                </div>
                <div className="flex-1 text-center">
                  <span className="text-[9px] font-mono text-slate-400 block uppercase">Active Power</span>
                  <span className="text-sm font-mono font-semibold text-cyan-400 block mt-1">
                    {activeNode.load.toLocaleString()} MW
                  </span>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="empty-inspector"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2.5 text-xs text-slate-400 py-2.5 font-mono"
            >
              <HelpCircle className="w-4 h-4 text-cyan-500 animate-[bounce_2.5s_infinite]" />
              Hover to preview or click any grid node for localized system diagnostic data and limits.
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
