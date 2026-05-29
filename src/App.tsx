/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { 
  Zap, Activity, Sparkles, AlertTriangle, ShieldAlert, CheckCircle, 
  RotateCcw, Play, Pause, BookOpen, GraduationCap, Award, Info, RefreshCw
} from 'lucide-react';
import { 
  WeatherType, TimeOfDayType, ScenarioType, 
  GenerationSource, GridNode, HistoricalPoint, GridEvent 
} from './types';
import GridMap from './components/GridMap';
import EnergySources from './components/EnergySources';
import GridStatus from './components/GridStatus';
import SimulationControls from './components/SimulationControls';
import BottomCharts from './components/BottomCharts';

// Base seed values for nodes
const INITIAL_NODES: GridNode[] = [
  { id: 'renewable_solar', name: 'Ambient Solar Array', type: 'generation', x: 18, y: 15, lat: 36.7378, lng: -119.7871, status: 'normal', load: 0, maxCapacity: 30000, description: 'High-density photovoltiac bank harnessing direct solar rays. Subject to celestial daylight and overcast weather.' },
  { id: 'renewable_wind', name: 'Galecrest Wind Farm', type: 'generation', x: 62, y: 12, lat: 38.1182, lng: -121.8214, status: 'normal', load: 0, maxCapacity: 25000, description: 'Offshore rotary turbine fields capturing standard marine wind streams. High output during severe storms.' },
  { id: 'hydro_plant', name: 'BlueCanyon Hydro Dam', type: 'generation', x: 82, y: 22, lat: 39.2605, lng: -120.7092, status: 'normal', load: 0, maxCapacity: 20000, description: 'Rapid water gravity fall turbine plant. Extremely fast dispatch matching immediate peak-shaving needs.' },
  { id: 'nuclear_plant', name: 'Helios Baseload Nuclear', type: 'generation', x: 18, y: 38, lat: 38.3444, lng: -121.1200, status: 'normal', load: 0, maxCapacity: 25000, description: 'Steady zero-emission nuclear baseline load core. Slow adjustment rates requiring careful foresight.' },
  { id: 'fossil_gas', name: 'Apex Gas Turbine Stack', type: 'generation', x: 32, y: 44, lat: 38.0185, lng: -121.7618, status: 'normal', load: 0, maxCapacity: 15000, description: 'Rapid-start natural gas combustion thermal plant. Higher cost, moderate CO2, ideal for fast load-shed backups.' },
  { id: 'fossil_coal', name: 'Ironstone Thermal Coal', type: 'generation', x: 44, y: 38, lat: 37.8111, lng: -121.1902, status: 'normal', load: 0, maxCapacity: 15000, description: 'Conventional dirty thermal coal furnace. Slow, inexpensive baseline power but with severe carbon intensity.' },
  { id: 'transmission_substation', name: 'HV High-Voltage transmission', type: 'transmission', x: 50, y: 28, lat: 37.7981, lng: -121.4902, status: 'normal', load: 0, maxCapacity: 120000, description: 'Dual-line high voltage switching terminal coordinating extreme generation streams across counties.' },
  { id: 'distribution_substation', name: 'Urban Distribution Substation', type: 'distribution', x: 52, y: 41, lat: 37.9101, lng: -122.0641, status: 'normal', load: 0, maxCapacity: 110000, description: 'Local step-down stepups supplying safe commercial/domestic electricity directly to outer consumers.' },
  { id: 'consumption_industrial', name: 'Heavy Industrial Sector', type: 'consumption', x: 28, y: 52, lat: 38.0270, lng: -121.8847, status: 'normal', load: 28000, maxCapacity: 45000, description: 'Manufacturing plants, heavy steel mills and automated warehouses. Consumes high, steady constant loads.' },
  { id: 'consumption_commercial', name: 'Metropolis Commercial Downtown', type: 'consumption', x: 52, y: 50, lat: 37.7749, lng: -122.4194, status: 'normal', load: 24000, maxCapacity: 35000, description: 'Skyscraper office towers, supermarkets, central subways. Moderate dynamic load peaking around midday.' },
  { id: 'consumption_residential', name: 'Suburban Hill Estates', type: 'consumption', x: 76, y: 49, lat: 38.6857, lng: -121.0792, status: 'normal', load: 16000, maxCapacity: 28000, description: 'Suburban dwellings, schools and community grids. Fluctuating loads peaking heavily during evenings (A/C & cooking).' }
];

const INITIAL_SOURCES: GenerationSource[] = [
  { id: 'solar', name: 'Solar Energy', type: 'solar', active: true, capacity: 30000, current: 15000, target: 80, emissions: 40, cost: 20, color: 'text-amber-400' },
  { id: 'wind', name: 'Wind Turbines', type: 'wind', active: true, capacity: 25000, current: 12000, target: 70, emissions: 12, cost: 18, color: 'text-emerald-400' },
  { id: 'hydro', name: 'Cascading Hydro', type: 'hydro', active: true, capacity: 20000, current: 8000, target: 50, emissions: 24, cost: 25, color: 'text-cyan-400' },
  { id: 'nuclear', name: 'Nuclear Reactor', type: 'nuclear', active: true, capacity: 25000, current: 20000, target: 90, emissions: 8, cost: 30, color: 'text-purple-400' },
  { id: 'gas', name: 'Natural Gas Stack', type: 'gas', active: false, capacity: 15000, current: 0, target: 40, emissions: 490, cost: 68, color: 'text-orange-400' },
  { id: 'coal', name: 'Baseload Coal', type: 'coal', active: false, capacity: 15000, current: 0, target: 20, emissions: 980, cost: 35, color: 'text-yellow-600' }
];

export default function App() {
  // Game state parameters
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(1);
  const [simHour, setSimHour] = useState<number>(12); // start at noon
  const [simMinute, setSimMinute] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<'sim' | 'learn' | 'challenge'>('sim');

  const [weather, setWeather] = useState<WeatherType>('sunny');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDayType>('noon');
  const [scenario, setScenario] = useState<ScenarioType>('normal');
  const [demandModifier, setDemandModifier] = useState<number>(0);

  // Core Physical telemetry variables
  const [sources, setSources] = useState<GenerationSource[]>(INITIAL_SOURCES);
  const [nodes, setNodes] = useState<GridNode[]>(INITIAL_NODES);
  const [frequency, setFrequency] = useState<number>(50.00); // Hz
  const [gridHealth, setGridHealth] = useState<number>(100); // %
  const [isBlackout, setIsBlackout] = useState<boolean>(false);
  const [autoBalance, setAutoBalance] = useState<boolean>(false);
  const [loadSheddingActive, setLoadSheddingActive] = useState<boolean>(false);
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);

  // Historical sliding stats & feeds
  const [history, setHistory] = useState<HistoricalPoint[]>([]);
  const [events, setEvents] = useState<GridEvent[]>([]);

  // Challenge specifics
  const [activeChallenge, setActiveChallenge] = useState<'heatwave' | 'green' | 'storm' | null>(null);
  const [challengeObjectiveText, setChallengeObjectiveText] = useState<string>('');
  const [challengeProgressText, setChallengeProgressText] = useState<string>('');
  const [challengeStatus, setChallengeStatus] = useState<'idle' | 'running' | 'completed' | 'failed'>('idle');
  const [challengeTimer, setChallengeTimer] = useState<number>(0);

  const prevIsPlaying = useRef<boolean>(isPlaying);

  // Helper to log a system alert
  const addEvent = (title: string, description: string, type: 'info' | 'warning' | 'danger' | 'success') => {
    const pad = (n: number) => n.toString().padStart(2, '0');
    const timeString = `${pad(simHour)}:${pad(simMinute)}`;
    
    setEvents(prev => {
      const isDuplicate = prev.some(e => e.title === title && e.time === timeString);
      if (isDuplicate) return prev; // Avoid message flooding on rapid ticks

      const newEvent: GridEvent = {
        id: Math.random().toString(),
        time: timeString,
        type,
        title,
        description,
        timestamp: new Date()
      };
      return [newEvent, ...prev.slice(0, 19)]; // Keep last 20 events
    });
  };

  // Seeding initial history on load
  useEffect(() => {
    const seedHistory: HistoricalPoint[] = [];
    for (let i = 20; i > 0; i--) {
      const h = (12 - Math.floor(i / 2)) % 24;
      seedHistory.push({
        time: `${h.toString().padStart(2, '0')}:00`,
        demand: 65000 + Math.sin(i * 0.5) * 8000,
        supply: 66000 + Math.sin(i * 0.5) * 8000,
        frequency: 50.0 + Math.cos(i * 0.5) * 0.05
      });
    }
    setHistory(seedHistory);
    addEvent('🛡️ Grid Synchronized', 'Dispatch matrix established. Standard operational governors active.', 'info');
  }, []);

  // Update Environment Day Cycle depending on Simulated Clock
  useEffect(() => {
    if (simHour >= 5 && simHour < 9) {
      setTimeOfDay('morning');
    } else if (simHour >= 9 && simHour < 17) {
      if (timeOfDay !== 'noon' && scenario === 'normal') {
        setWeather('sunny'); // sunny by default at noon
      }
      setTimeOfDay('noon');
    } else if (simHour >= 17 && simHour < 21) {
      setTimeOfDay('evening');
    } else {
      setTimeOfDay('night');
    }
  }, [simHour]);

  // Adjust climate & params according to chosen Scenarios
  useEffect(() => {
    switch (scenario) {
      case 'heatwave':
        setWeather('sunny');
        setDemandModifier(25);
        addEvent('⚠️ Extreme Heatwave Wave Active', 'A/C demands peaking across residential clusters. Supply buffer strained.', 'warning');
        break;
      case 'storm':
        setWeather('stormy');
        setDemandModifier(5);
        addEvent('⛈️ Thermal Storm Warning', 'Subzero clouds stopping solar absorption. Off-shore turbines spinning at safety caps.', 'danger');
        break;
      case 'night_peak':
        setSimHour(20);
        setSimMinute(0);
        setWeather('cloudy');
        setDemandModifier(15);
        addEvent('🌃 Evening Peak Sequence', 'Darkening skies. Residential cooking and light bulbs demand massive ramp capacities.', 'info');
        break;
      case 'renewables_drop':
        setWeather('cloudy');
        setDemandModifier(0);
        addEvent('🌬️ Sudden Renewable Drop', 'Global calm winds. Wind generator capacity plummeted below 10%.', 'danger');
        break;
      default:
        // normal
        setDemandModifier(0);
        addEvent('📊 Baseline Restored', 'Standard grids returning to normal consumer patterns.', 'success');
        break;
    }
  }, [scenario]);

  const handleUpdateSource = (id: string, updates: Partial<GenerationSource>) => {
    if (isBlackout && updates.active === true) {
      return; // can't activate plant in blackout unless grid is recovered
    }

    setSources(prev => prev.map(s => {
      if (s.id === id) {
        // Enforce boundary values
        const updated = { ...s, ...updates };
        if (updated.target !== undefined) {
          updated.target = Math.max(0, Math.min(100, updated.target));
        }
        return updated;
      }
      return s;
    }));
  };

  // Reset function
  const handleReset = () => {
    setSources(INITIAL_SOURCES);
    setNodes(INITIAL_NODES);
    setFrequency(50.00);
    setGridHealth(100);
    setIsBlackout(false);
    setAutoBalance(false);
    setLoadSheddingActive(false);
    setScenario('normal');
    setWeather('sunny');
    setSimHour(12);
    setSimMinute(0);
    setActiveNodeId(null);
    setActiveChallenge(null);
    setChallengeStatus('idle');
    setEvents([]);
    addEvent('🔄 System Hard Rebooted', 'Rotor breakers synchronized. Telemetries baseline zeroed.', 'success');
  };

  // Trigger Outage outlier
  const handleTriggerBlackout = () => {
    if (isBlackout) return;
    setIsBlackout(true);
    setGridHealth(0);
    setFrequency(0.00);
    setAutoBalance(false);
    setLoadSheddingActive(false);
    setSources(prev => prev.map(s => ({ ...s, current: 0 })));
    addEvent('🚨 MANUAL BREAKER COLLAPSE', 'Cascading breaker failure. Complete domestic and industrial blackout reported.', 'danger');
  };

  // Try to repair blackout system
  const handleRecoverGrid = () => {
    setIsBlackout(false);
    setGridHealth(50);
    setFrequency(50.00);
    
    // Connect Baseload plants to start restarting restart sequence
    setSources(prev => prev.map(s => {
      if (s.type === 'nuclear' || s.type === 'coal') {
        return { ...s, active: true, target: 40, current: s.capacity * 0.4 };
      }
      return s;
    }));

    addEvent('🛡️ BLACKSTART ACTIVE', 'Baseload plants firing grid blackstart sequences. Raising voltage slowly.', 'success');
  };

  // PHYSICS CORE TICK SIMULATOR
  useEffect(() => {
    if (!isPlaying) return;

    const intervalVal = setInterval(() => {
      // 1. Advance Clock time
      setSimMinute(prev => {
        let m = prev + 15 * speed; // advance in chunks depending on speeds selected
        if (m >= 60) {
          setSimHour(h => (h + 1) % 24);
          m = m % 60;
        }
        return m;
      });

      // 2. Fetch environmental efficiencies for Solar/Wind 
      let solarEff = 1.0;
      if (timeOfDay === 'night') {
        solarEff = 0.0;
      } else if (timeOfDay === 'morning' || timeOfDay === 'evening') {
        solarEff = 0.4;
      }

      if (weather === 'cloudy') {
        solarEff *= 0.35;
      } else if (weather === 'stormy') {
        solarEff *= 0.10;
      }

      let windEff = 0.4; // tranquil
      if (weather === 'cloudy') {
        windEff = 0.75;
      } else if (weather === 'stormy') {
        windEff = 1.0; // severe gales
      }

      if (scenario === 'renewables_drop') {
        windEff = 0.08;
        solarEff = 0.10;
      }

      // 3. Update plant actual current outputs based on RAMP limit parameters
      let computedTotalSupply = 0;
      let totalEmissionsSum = 0;

      setSources(oldSources => {
        const nextSources = oldSources.map(s => {
          if (!s.active || isBlackout) {
            // ramp back down to zero
            const rampDownSpeed = s.capacity * 0.25; // relatively rapid shutdown
            const curr = Math.max(0, s.current - rampDownSpeed);
            return { ...s, current: curr };
          }

          // Calculate absolute possible limit based on ecology weather factors
          let capLimit = s.capacity;
          if (s.type === 'solar') capLimit = s.capacity * solarEff;
          if (s.type === 'wind') capLimit = s.capacity * windEff;

          // Target capacity based on slider target percentile
          const targetLimitLevel = capLimit * (s.target / 100);

          // Baseload generators coal & nuclear are slow to adjust
          let nextActual = s.current;
          if (s.type === 'nuclear') {
            const rampStep = s.capacity * 0.035; // nuclear ramps up/down very slowly
            if (nextActual < targetLimitLevel) {
              nextActual = Math.min(targetLimitLevel, nextActual + rampStep);
            } else if (nextActual > targetLimitLevel) {
              nextActual = Math.max(targetLimitLevel, nextActual - rampStep);
            }
          } else if (s.type === 'coal') {
            const rampStep = s.capacity * 0.06; // coal ramps moderately slow
            if (nextActual < targetLimitLevel) {
              nextActual = Math.min(targetLimitLevel, nextActual + rampStep);
            } else if (nextActual > targetLimitLevel) {
              nextActual = Math.max(targetLimitLevel, nextActual - rampStep);
            }
          } else {
            // Gas, Solar, Wind, Hydro have immediate high responsiveness (can ramp 20% to 100% per tick)
            const rampStep = s.capacity * 0.25;
            if (nextActual < targetLimitLevel) {
              nextActual = Math.min(targetLimitLevel, nextActual + rampStep);
            } else if (nextActual > targetLimitLevel) {
              nextActual = Math.max(targetLimitLevel, nextActual - rampStep);
            }
          }

          return { ...s, current: nextActual };
        });

        // Sum active outputs
        nextSources.forEach(s => {
          computedTotalSupply += s.current;
          totalEmissionsSum += s.current * s.emissions;
        });

        return nextSources;
      });

      // 4. Calculate actual user demand
      // Base hump curves representing morning (8am) and evening (7pm) surges
      const hDec = simHour + simMinute / 60;
      const baselineHump = 52000 + 
        16000 * Math.exp(-Math.pow((hDec - 12) / 4.5, 2)) + // commerce peak
        22000 * Math.exp(-Math.pow((hDec - 19) / 3.0, 2)) + // evening dome
        5000 * Math.sin(hDec * (Math.PI / 12)); // slow background ripple

      let finalDemand = baselineHump;

      // Adjust with manual user modifier slider (+/- 50%)
      finalDemand *= (1 + demandModifier / 100);

      // Apply load shedding relief reduction if activated (-20GW)
      if (loadSheddingActive && !isBlackout) {
        finalDemand = Math.max(25000, finalDemand - 20000);
      }

      // Add slight domestic random noise walk (+/- 800MW)
      finalDemand += (Math.random() - 0.5) * 1600;

      // 5. Automatic balancing controller dispatching
      if (autoBalance && !isBlackout) {
        setSources(oldSources => {
          // Calculate needed supply variance
          let activeCurrentSum = 0;
          oldSources.forEach(s => { activeCurrentSum += s.current; });

          const deltaMW = finalDemand - activeCurrentSum;

          if (Math.abs(deltaMW) > 800) {
            // Adjust Gas turbine target first (peak responsive plant)
            const gasIdx = oldSources.findIndex(s => s.type === 'gas');
            const hydroIdx = oldSources.findIndex(s => s.type === 'hydro');

            const nextSourcesCopy = [...oldSources];

            if (deltaMW > 0) {
              // need more generation!
              if (gasIdx !== -1 && nextSourcesCopy[gasIdx].active && nextSourcesCopy[gasIdx].target < 100) {
                const gasRoom = 100 - nextSourcesCopy[gasIdx].target;
                const gasNeeded = Math.min(gasRoom, (deltaMW / nextSourcesCopy[gasIdx].capacity) * 100);
                nextSourcesCopy[gasIdx].target += Math.round(gasNeeded);
              } else if (hydroIdx !== -1 && nextSourcesCopy[hydroIdx].active && nextSourcesCopy[hydroIdx].target < 100) {
                const hydroRoom = 100 - nextSourcesCopy[hydroIdx].target;
                const hydroNeeded = Math.min(hydroRoom, (deltaMW / nextSourcesCopy[hydroIdx].capacity) * 100);
                nextSourcesCopy[hydroIdx].target += Math.round(hydroNeeded);
              }
            } else {
              // too much generation! cut back on Gas and then Hydro
              if (gasIdx !== -1 && nextSourcesCopy[gasIdx].active && nextSourcesCopy[gasIdx].target > 0) {
                const gasCut = Math.min(nextSourcesCopy[gasIdx].target, (Math.abs(deltaMW) / nextSourcesCopy[gasIdx].capacity) * 100);
                nextSourcesCopy[gasIdx].target -= Math.round(gasCut);
              } else if (hydroIdx !== -1 && nextSourcesCopy[hydroIdx].active && nextSourcesCopy[hydroIdx].target > 0) {
                const hydroCut = Math.min(nextSourcesCopy[hydroIdx].target, (Math.abs(deltaMW) / nextSourcesCopy[hydroIdx].capacity) * 100);
                nextSourcesCopy[hydroIdx].target -= Math.round(hydroCut);
              }
            }
            return nextSourcesCopy;
          }
          return oldSources;
        });
      }

      // 6. CALCULATE FREQUENCY FLUCTUATIONS & ROTATIONAL INERTIA DYNAMICS
      setFrequency(prevFreq => {
        if (isBlackout) return 0;
        
        // Load gap drives grid rotor acceleration/deceleration
        const diffMW = computedTotalSupply - finalDemand;
        
        // Inertia damping coefficient
        const alpha = 0.00000085; 
        const governorRegulator = 0.075; // restoring speed force towards 50.00Hz

        let nextFreq = prevFreq + (diffMW * alpha) - (prevFreq - 50.0) * governorRegulator;

        // Keep bounds safe
        if (nextFreq < 45.0) nextFreq = 45.0;
        if (nextFreq > 55.0) nextFreq = 55.0;

        // Out of safety limit triggers alerts
        if (nextFreq < 49.6 && prevFreq >= 49.6) {
          addEvent('⚠️ Frequency Drop', 'Severe grid loading decelerating backup rotors below 49.6Hz.', 'warning');
        } else if (nextFreq > 50.4 && prevFreq <= 50.4) {
          addEvent('⚠️ Frequency Surge', 'Excess active supply spinning rotor shafts above 50.4Hz.', 'warning');
        }

        // Complete collapse parameters
        if (nextFreq < 48.5 || nextFreq > 51.5) {
          setIsBlackout(true);
          setGridHealth(0);
          addEvent('🚨 CASCADE CORE BLACKOUT', 'Rotational governors breached 48.5Hz limits! Emergency trip breakers triggered to slide shafts.', 'danger');
          return 0;
        }

        return nextFreq;
      });

      // 7. Calculate Grid Health index
      setGridHealth(oldHealth => {
        if (isBlackout) return 0;

        const supplyRatio = computedTotalSupply / (finalDemand || 1);
        const freqDrift = Math.abs(frequency - 50.0);

        let strain = 0;
        if (supplyRatio < 0.94) strain += (0.94 - supplyRatio) * 15; // insufficient power lowers health
        if (supplyRatio > 1.15) strain += (supplyRatio - 1.15) * 8; // excess heat
        if (freqDrift > 0.3) strain += (freqDrift - 0.3) * 22; // rotor wobble

        // Overloaded sub-lines strain grid health
        const transmissionLineOverloaded = computedTotalSupply > 94000;
        if (transmissionLineOverloaded) strain += 2.5;

        let nextHealth = oldHealth;
        if (strain > 0) {
          nextHealth = Math.max(0, oldHealth - strain);
          if (nextHealth < 40 && oldHealth >= 40) {
            addEvent('🚨 GRID ANOMALY Strain', 'Operational health plummeted below 40%. Extreme structural risk!', 'danger');
          }
        } else {
          nextHealth = Math.min(100, oldHealth + 0.8); // slow regeneration
        }

        if (nextHealth <= 0) {
          setIsBlackout(true);
          addEvent('🚨 STRUCTURAL HEALTH INSOLVENCY', 'Cascade component fire, substations shorted. Outage active.', 'danger');
          return 0;
        }

        return nextHealth;
      });

      // 8. Distribute node load rates
      setNodes(prevNodes => prevNodes.map(n => {
        if (isBlackout) {
          return { ...n, load: 0, status: n.type === 'consumption' ? 'offline' : 'normal' };
        }

        if (n.type === 'generation') {
          // find active generator
          const srcId = n.id.replace('renewable_', '').replace('_plant', '').replace('fossil_', '');
          const src = sources.find(s => s.type === srcId);
          return {
            ...n,
            load: src ? src.current : 0,
            status: src && !src.active ? 'offline' : 'normal'
          };
        }

        if (n.id === 'transmission_substation') {
          const transLoad = computedTotalSupply * 0.985;
          return {
            ...n,
            load: transLoad,
            status: transLoad > 95000 ? 'overloaded' : 'normal'
          };
        }

        if (n.id === 'distribution_substation') {
          return {
            ...n,
            load: computedTotalSupply * 0.958,
            status: computedTotalSupply > 105000 ? 'overloaded' : 'normal'
          };
        }

        // Consumption zones load distribution
        if (n.id === 'consumption_industrial') {
          const baseRatio = finalDemand * 0.38;
          return { ...n, load: baseRatio, status: 'normal' };
        }
        if (n.id === 'consumption_commercial') {
          const baseRatio = finalDemand * 0.34;
          return { ...n, load: baseRatio, status: computedTotalSupply < finalDemand ? 'overloaded' : 'normal' };
        }
        if (n.id === 'consumption_residential') {
          const baseRatio = finalDemand * 0.28;
          return { ...n, load: baseRatio, status: 'normal' };
        }

        return n;
      }));

      // 9. Append historical line records
      const pad = (n: number) => n.toString().padStart(2, '0');
      const timeLabel = `${pad(simHour)}:${pad(simMinute)}`;
      setHistory(prev => [...prev.slice(-49), {
        time: timeLabel,
        demand: finalDemand,
        supply: computedTotalSupply,
        frequency
      }]);

      // 10. Core Challenge Progress Validator
      if (activeChallenge && challengeStatus === 'running') {
        setChallengeTimer(t => t + 1);
        
        const currentScore = Math.round(gridHealth);
        const currentMargin = finalDemand > 0 ? ((computedTotalSupply - finalDemand) / finalDemand) * 100 : 0;
        
        if (activeChallenge === 'heatwave') {
          // Objective: maintain grid stable for 12 cycles without any blackouts while scenario is heatwave
          setChallengeProgressText(`Sustained: ${challengeTimer} / 15 cycles`);
          if (isBlackout || gridHealth < 40) {
            setChallengeStatus('failed');
            addEvent('❌ Challenge Failed', 'Heatwave load broke components. Try auto-balance or manual gas dispatch backups!', 'danger');
          } else if (challengeTimer >= 15) {
            setChallengeStatus('completed');
            addEvent('🏆 Challenge Completed', 'Awesome! You successfully negotiated the summer heating peak demand spikes.', 'success');
          }
        } else if (activeChallenge === 'green') {
          // Objective: Clean Energy mix > 70% with stable loop
          let cleanSum = 0;
          sources.forEach(s => {
            if (s.active && (s.type === 'solar' || s.type === 'wind' || s.type === 'hydro' || s.type === 'nuclear')) {
              cleanSum += s.current;
            }
          });
          const cleanPct = computedTotalSupply > 0 ? (cleanSum / computedTotalSupply) * 100 : 0;
          setChallengeProgressText(`Clean Mix: ${Math.round(cleanPct)}% (Target >= 70% for 10 cycles, Current Cycle: ${challengeTimer}/10)`);
          
          if (cleanPct < 70 || isBlackout) {
            // reset timer if they slip below 70
            setChallengeTimer(0);
          } else if (challengeTimer >= 10) {
            setChallengeStatus('completed');
            addEvent('🏆 Challenge Completed', 'Superb! Grid successfully operating on pure carbon-free baseline currents.', 'success');
          }
        } else if (activeChallenge === 'storm') {
          // Objective: Weather stormy, disable gas/coal completely and stabilize grid with wind/hydro/nuclear.
          const fuelIsActive = sources.some(s => (s.type === 'gas' || s.type === 'coal') && s.active && s.current > 0);
          setChallengeProgressText(`Zero-fossil compliance duration: ${challengeTimer}/12 cycles`);
          
          if (fuelIsActive || isBlackout) {
            setChallengeTimer(0);
          } else if (challengeTimer >= 12) {
            setChallengeStatus('completed');
            addEvent('🏆 Challenge Completed', 'Clean storm management achieved. Zero fossil emissions generated during crisis.', 'success');
          }
        }
      }

    }, 1000);

    return () => clearInterval(intervalVal);
  }, [isPlaying, speed, simHour, simMinute, weather, timeOfDay, scenario, demandModifier, sources, frequency, gridHealth, isBlackout, autoBalance, loadSheddingActive, activeChallenge, challengeStatus, challengeTimer]);

  // Challenge Start Trigger
  const handleStartChallenge = (type: 'heatwave' | 'green' | 'storm') => {
    handleReset();
    setActiveChallenge(type);
    setChallengeStatus('running');
    setChallengeTimer(0);
    setActiveTab('sim');

    if (type === 'heatwave') {
      setScenario('heatwave');
      setWeather('sunny');
      setAutoBalance(false);
      setChallengeObjectiveText('Survive the Summer Heatwave: Maintain grid operation for 15 cycles without triggers of blackouts or critical drops in line health (Health must stay above 40%). Auto-balance is disabled!');
      // Disconnect Gas turbine at beginning so user has to configure manually
      setSources(s => s.map(src => src.type === 'gas' ? { ...src, active: false } : src));
    } else if (type === 'green') {
      setScenario('normal');
      setAutoBalance(true);
      setChallengeObjectiveText('Pure Green Transition: Achieve at least 70% of total active generation from carbon-free sources (Solar, Wind, Hydro, Nuclear) and sustain this for 10 continuous cycles under stable frequencies.');
    } else if (type === 'storm') {
      setScenario('storm');
      setWeather('stormy');
      setAutoBalance(false);
      setChallengeObjectiveText('The Calm Storm: Stabilize the grid for 12 continuous simulation cycles during a heavy overcast storm with zero active Fossil Fuels (Coal & Natural Gas plants must remain disconnected).');
      // de-active fossil
      setSources(s => s.map(src => (src.type === 'gas' || src.type === 'coal') ? { ...src, active: false } : src));
    }
  };

  const totals = sources.reduce((acc, s) => {
    if (s.active) {
      acc.supply += s.current;
      acc.emissions += s.current * s.emissions;
    }
    return acc;
  }, { supply: 0, emissions: 0 });

  const currentDemand = nodes.reduce((acc, n) => {
    if (n.type === 'consumption') {
      acc += n.load;
    }
    return acc;
  }, 0);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-150 flex flex-col antialiased">
      {/* HEADER BAR */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 z-25 sticky top-0">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.4)]">
            <Zap className="w-5 h-5 fill-slate-950" />
          </div>
          <div>
            <h1 className="text-xl font-display font-bold text-slate-50 tracking-tight">
              Electricity Grid Explorer
            </h1>
            <p className="text-xs text-emerald-400 font-mono -mt-0.5 flex items-center gap-1">
              <Sparkles className="w-3 h-3 animate-pulse" /> Energy as a living organism.
            </p>
          </div>
        </div>

        {/* TOP LEVEL NAVIGATION ROW */}
        <div className="flex items-center gap-2">
          <button 
            id="nav-sim-tab"
            onClick={() => setActiveTab('sim')}
            className={`py-1.5 px-4 rounded-lg font-mono text-xs border transition-all cursor-pointer ${
              activeTab === 'sim' 
                ? 'bg-cyan-950 text-cyan-400 border-cyan-850 shadow-[0_0_8px_rgba(6,182,212,0.15)]' 
                : 'bg-slate-900 text-slate-400 border-transparent hover:text-slate-300'
            }`}
          >
            Dashboard
          </button>
          
          <button 
            id="nav-learn-tab"
            onClick={() => setActiveTab('learn')}
            className={`py-1.5 px-4 rounded-lg font-mono text-xs border transition-all cursor-pointer ${
              activeTab === 'learn' 
                ? 'bg-cyan-950 text-cyan-400 border-cyan-850 shadow-[0_0_8px_rgba(6,182,212,0.15)]' 
                : 'bg-slate-900 text-slate-400 border-transparent hover:text-slate-300'
            }`}
          >
            Learn & Tutorial
          </button>

          <button 
            id="nav-challenge-tab"
            onClick={() => setActiveTab('challenge')}
            className={`py-1.5 px-4 rounded-lg font-mono text-xs border transition-all cursor-pointer ${
              activeTab === 'challenge' 
                ? 'bg-cyan-950 text-cyan-400 border-cyan-850 shadow-[0_0_8px_rgba(6,182,212,0.15)]' 
                : 'bg-slate-900 text-slate-400 border-transparent hover:text-slate-300 font-semibold'
            }`}
          >
            Challenges
          </button>
        </div>
      </header>

      {/* PRIMARY MODULE SLATS */}
      <main className="flex-grow p-4 md:p-6 max-w-[1700px] w-full mx-auto space-y-6">
        {/* Dynamic Mission HUD during Challenges */}
        {activeChallenge && challengeStatus === 'running' && (
          <div className="p-4 rounded-2xl bg-cyan-950/20 border border-cyan-800/60 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 animate-pulse">
            <div className="flex items-start gap-3">
              <span className="p-2.5 rounded-xl bg-cyan-900/40 border border-cyan-700/50 text-cyan-400">
                <Award className="w-5 h-5" />
              </span>
              <div>
                <h4 className="text-xs font-mono font-bold uppercase text-cyan-400">Active Grid Challenge Deck</h4>
                <p className="text-xs text-slate-200 mt-0.5 leading-snug">{challengeObjectiveText}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4 text-center md:text-right flex-shrink-0 bg-slate-900/60 p-3 rounded-xl border border-slate-800/80 min-w-[180px]">
              <div className="flex-1">
                <span className="text-[9px] font-mono text-slate-400 block uppercase">Mission Progress</span>
                <span className="text-xs font-mono font-bold text-cyan-400 mt-1 block">
                  {challengeProgressText}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Challenge Victory Alert */}
        {activeChallenge && challengeStatus === 'completed' && (
          <div className="p-5 rounded-2xl bg-emerald-950/60 border border-emerald-800 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <span className="p-3 rounded-2xl bg-emerald-900/60 border border-emerald-700 text-emerald-400">
                <CheckCircle className="w-6 h-6" />
              </span>
              <div>
                <h4 className="text-sm font-display font-bold text-slate-100 flex items-center gap-2">
                  VICTORY ACHIEVED!
                  <span className="text-[10px] bg-emerald-900 border border-emerald-700 text-emerald-400 px-1.5 py-0.5 rounded font-mono font-bold">CHALLENGE SOLVED</span>
                </h4>
                <p className="text-xs text-slate-350 mt-1 leading-snug">
                  Excellent operational dispatching! You met and resolved all grid parameters, frequencies, and tolerances successfully.
                </p>
              </div>
            </div>

            <button 
              id="close-success-btn"
              onClick={handleReset}
              className="py-2 px-4 rounded-lg bg-emerald-800 text-slate-100 hover:bg-emerald-700 text-xs font-mono font-bold cursor-pointer transition-all flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Start New Simulation
            </button>
          </div>
        )}

        {/* Challenge Failure Alert */}
        {activeChallenge && challengeStatus === 'failed' && (
          <div className="p-5 rounded-2xl bg-rose-950/60 border border-rose-800 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <span className="p-3 rounded-2xl bg-rose-900/60 border border-rose-700 text-rose-400">
                <Info className="w-6 h-6 animate-pulse" />
              </span>
              <div>
                <h4 className="text-sm font-display font-bold text-slate-100 flex items-center gap-2">
                  MISSION DEFEAT & CASCADE TRIP
                  <span className="text-[10px] bg-rose-900 border border-rose-700 text-rose-400 px-1.5 py-0.5 rounded font-mono font-bold">FAILED</span>
                </h4>
                <p className="text-xs text-slate-350 mt-1 leading-snug">
                  The cumulative thermal load or frequency instability collapsed safety breakers before targets expired. Let's study nuclear/hydro ramp times!
                </p>
              </div>
            </div>

            <button 
              id="retry-challenge-btn"
              onClick={() => handleStartChallenge(activeChallenge)}
              className="py-2 px-4 rounded-lg bg-rose-900 text-slate-100 hover:bg-rose-800 text-xs font-mono font-bold cursor-pointer transition-all flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5 animate-spin" strokeWidth={3} /> Retry Mission Challenge
            </button>
          </div>
        )}

        {/* TAB 1: OPERATIONAL GRID SIMULATOR */}
        {activeTab === 'sim' && (
          <div className="space-y-6">
            {/* BLACKOUT ANOMALY BANNER */}
            {isBlackout && (
              <div className="p-6 rounded-2xl bg-rose-950/70 border border-rose-900 shadow-[0_0_30px_rgba(239,68,68,0.2)] flex flex-col items-center justify-center text-center gap-4 animate-flicker">
                <ShieldAlert className="w-12 h-12 text-rose-500 animate-bounce" />
                <div>
                  <h3 className="text-lg font-display font-black text-slate-50 uppercase tracking-widest">
                    ⚠️ CRITICAL CORROSION: COMBINED GRID UNCOUPLING
                  </h3>
                  <p className="text-xs text-rose-350 max-w-[650px] leading-snug mt-1 mx-auto">
                    Voltages dropped to zero. Transmission thermal governors have tripped to avoid total stator meltdown. Grid blackstart generator routing required immediately.
                  </p>
                </div>
                <div className="flex gap-2.5">
                  <button
                    id="blackstart-recover-btn"
                    onClick={handleRecoverGrid}
                    className="py-2.5 px-6 rounded-xl bg-rose-800 hover:bg-rose-700 border border-rose-700 hover:border-rose-600 text-xs font-mono font-bold text-slate-100 cursor-pointer shadow-lg hover:shadow-rose-900 transition-all flex items-center gap-1.5"
                  >
                    ⚡ Execute Blackstart Recovery
                  </button>
                  <button
                    id="sim-reset-black-btn"
                    onClick={handleReset}
                    className="py-2.5 px-5 rounded-xl bg-slate-900 hover:bg-slate-850 border border-slate-800 text-xs font-mono font-semibold text-slate-350 cursor-pointer transition-all"
                  >
                    Reset parameters
                  </button>
                </div>
              </div>
            )}

            {/* THREE ZONE CONFIGURATION FRAME */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* ZONE 1: LEFT PANEL (Energy source controls) */}
              <div className="lg:col-span-3">
                <EnergySources 
                  sources={sources}
                  weather={weather}
                  timeOfDay={timeOfDay}
                  onUpdateSource={handleUpdateSource}
                  totalGeneration={totals.supply}
                />
              </div>

              {/* ZONE 2 & 3: CENTER (Grid Visualization Map) */}
              <div className="lg:col-span-6 flex flex-col">
                <GridMap 
                  nodes={nodes}
                  sources={sources}
                  activeNodeId={activeNodeId}
                  onSelectNode={setActiveNodeId}
                  timeOfDay={timeOfDay}
                  supply={totals.supply}
                  demand={currentDemand}
                  isBlackout={isBlackout}
                  frequency={frequency}
                />
              </div>

              {/* ZONE 4: RIGHT PANEL (Status indicators + Simulation control panels) */}
              <div className="lg:col-span-3 flex flex-col gap-6">
                <div>
                  <GridStatus 
                    supply={totals.supply}
                    demand={currentDemand}
                    frequency={frequency}
                    isBlackout={isBlackout}
                    stabilityScore={Math.round(gridHealth * 0.95 + (10 - Math.abs(frequency-50)*20)*0.5)}
                    gridHealth={Math.round(gridHealth)}
                  />
                </div>
                <div className="flex-grow">
                  <SimulationControls 
                    isPlaying={isPlaying}
                    onTogglePlay={() => setIsPlaying(!isPlaying)}
                    speed={speed}
                    onSetSpeed={setSpeed}
                    weather={weather}
                    onSetWeather={setWeather}
                    timeOfDay={timeOfDay}
                    onSetTimeOfDay={setTimeOfDay}
                    scenario={scenario}
                    onSetScenario={setScenario}
                    demandModifier={demandModifier}
                    onSetDemandModifier={setDemandModifier}
                    onReset={handleReset}
                    autoBalance={autoBalance}
                    onToggleAutoBalance={() => setAutoBalance(!autoBalance)}
                    loadSheddingActive={loadSheddingActive}
                    onToggleLoadShedding={() => setLoadSheddingActive(!loadSheddingActive)}
                    isBlackout={isBlackout}
                    onTriggerBlackout={handleTriggerBlackout}
                  />
                </div>
              </div>
            </div>

            {/* ZONE 5: BOTTOM CHARTS SECTION */}
            <BottomCharts 
              history={history}
              events={events}
              sources={sources}
              totalGeneration={totals.supply}
            />
          </div>
        )}

        {/* TAB 2: LEARN AND TUTORIAL OVERVIEW */}
        {activeTab === 'learn' && (
          <div className="max-w-4xl mx-auto rounded-2xl border border-slate-800 bg-slate-950/40 p-6 md:p-8 space-y-8 shadow-2xl">
            <div>
              <span className="text-xs uppercase tracking-widest font-mono text-cyan-400 font-bold block mb-1">Grid School</span>
              <h2 className="text-2xl font-display font-medium text-slate-100 flex items-center gap-2">
                <GraduationCap className="w-6 h-6 text-amber-500" />
                The Physics of Power Grid Dispatching
              </h2>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
                Modern electricity grids are complex balancing acts. Because electricity cannot be easily stored in huge volumes, every single watt consumed by home appliances, commercial centers, and factories must be generated in real-time.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-4 rounded-xl border border-slate-900 bg-slate-900/10 space-y-2.5">
                <span className="p-1 text-purple-400 rounded-md bg-purple-950/20 text-xs font-mono font-bold">1. BASELOAD GENERATION</span>
                <h3 className="text-sm font-semibold text-slate-100">Steady, Unyielding Giants</h3>
                <p className="text-xs text-slate-350 leading-relaxed">
                  Factories require reliable, constant currents. Baseload generators, primarily <strong>Nuclear Reactor COREs</strong> and heavy **Base Coal Furnaces**, provide huge gigawatts of stable energy. However, their boilers are physically massive, which means they are extremely slow to ramp up or down (it takes hours to adjust their output targets Safely).
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-900 bg-slate-900/10 space-y-2.5">
                <span className="p-1 text-orange-400 rounded-md bg-orange-950/20 text-xs font-mono font-bold">2. PEAK-SHAVING PLUGINS</span>
                <h3 className="text-sm font-semibold text-slate-100">Speedy First-Responders</h3>
                <p className="text-xs text-slate-350 leading-relaxed">
                  When everyone turns on their air conditioning at noon, demand surges rapidly. To prevent grid collapses, dispatchers turn on <strong>Aerogas Combustion Stack Turbines</strong> and <strong>Reservoir Hydro Dam gates</strong>. These units are highly responsive, ramping to maximum output in seconds to shave the heavy peaks.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-display font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-900 pb-2">
                <Activity className="w-4 h-4 text-cyan-500" />
                How Grid Frequency Governs Imbalance (The 50.00 Hz Target)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-8 text-xs text-slate-300 space-y-3 leading-relaxed">
                  <p>
                    Across the grid, massive heavy steel generator shafts in turbines spin in perfect sync. This synchronization creates alternating current matching <strong>50.00 Hz</strong> exactly.
                  </p>
                  <p>
                    If the total customer load **Demand is higher than supply**, the electromagnetic drag strains the rotating shafts, slowing them down — and the **Frequency drops below 50.00 Hz**. If the frequency drifts below <strong>48.5 Hz</strong>, the turbine blades will physically bend and shatter under wobble, triggering catastrophic outage safeguards to protect the heavy equipment.
                  </p>
                  <p>
                    Conversely, if **Supply is higher than demand**, the excess physical energy accelerates the rotors, pushing the frequency above 50.00 Hz. Constant adjustments are necessary to keep the system stable!
                  </p>
                </div>

                <div className="md:col-span-4 bg-slate-900/80 p-4 rounded-xl border border-slate-800 text-center font-mono">
                  <span className="text-[9px] text-slate-500 uppercase block">Grid Load Frequency Matrix</span>
                  <div className="my-3 flex items-center justify-center gap-2">
                    <span className="text-xs text-rose-400">Demand &gt; Supply</span>
                    <span className="text-[10px] text-slate-400">➡️</span>
                    <span className="text-sm font-bold text-rose-400">Rotor Deceleration (Hz ⬇)</span>
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-xs text-amber-400">Supply &gt; Demand</span>
                    <span className="text-[10px] text-slate-400">➡️</span>
                    <span className="text-sm font-bold text-amber-400">Rotor Acceleration (Hz ⬆)</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-900">
              <button 
                id="view-sim-now-btn"
                onClick={() => { setActiveTab('sim'); }}
                className="py-2.5 px-6 rounded-lg bg-cyan-700 hover:bg-cyan-600 font-mono text-xs font-bold text-slate-100 cursor-pointer transition-all"
              >
                Launch Live Simulator Now
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: CHALLENGE DECK */}
        {activeTab === 'challenge' && (
          <div className="max-w-4xl mx-auto rounded-2xl border border-slate-800 bg-slate-950/40 p-6 md:p-8 space-y-8 shadow-2xl">
            <div>
              <span className="text-xs uppercase tracking-widest font-mono text-cyan-400 font-bold block mb-1">Crisis Simulations</span>
              <h2 className="text-2xl font-display font-medium text-slate-100 flex items-center gap-2">
                <Award className="w-6 h-6 text-amber-500" />
                Operational Grid Mission Deck
              </h2>
              <p className="text-xs text-slate-450 mt-1">
                Select a mission scenario below to test your abilities under realistic grid stress. The simulator will load preset environmental limitations.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {/* Mission 1 */}
              <div className="p-5 rounded-2xl bg-slate-900/30 border border-slate-850 hover:border-slate-800 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2 max-w-[550px]">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-amber-950 text-amber-400 border border-amber-800">AMBER DIFFICULTY</span>
                    <h3 className="text-sm font-bold text-slate-100">🔥 Mission 1: Survive the Summer Heatwave</h3>
                  </div>
                  <p className="text-xs text-slate-350 leading-relaxed text-slate-200">
                    Air conditioning usage is spiking. You must dispatch Natural gas turbines manually to match peaks. <strong>Auto-balance dispatcher is disabled</strong>! Maintain line health above 40% for 15.cycles without triggering a safety lockout collapse.
                  </p>
                </div>
                <button
                  id="start-challenge-heatwave"
                  onClick={() => handleStartChallenge('heatwave')}
                  className="py-2.5 px-5 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 font-mono text-xs font-bold transition-all cursor-pointer shadow-lg hover:shadow-amber-550/20"
                >
                  Initiate Mission
                </button>
              </div>

              {/* Mission 2 */}
              <div className="p-5 rounded-2xl bg-slate-900/30 border border-slate-850 hover:border-slate-800 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2 max-w-[550px]">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-emerald-950 text-emerald-400 border border-emerald-800">GREEN DECK</span>
                    <h3 className="text-sm font-bold text-slate-100">🔌 Mission 2: Pure Green Grid Transition</h3>
                  </div>
                  <p className="text-xs text-slate-350 leading-relaxed text-slate-200">
                    A carbon tax has been declared. Power the entire city using <strong>70% clean renewable energy</strong> (Solar, Wind, Hydro, and Nuclear) and hold this clean mix for 10 consecutive ticks while maintaining steady operational frequencies.
                  </p>
                </div>
                <button
                  id="start-challenge-green"
                  onClick={() => handleStartChallenge('green')}
                  className="py-2.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-mono text-xs font-bold transition-all cursor-pointer shadow-lg hover:shadow-emerald-550/20"
                >
                  Initiate Mission
                </button>
              </div>

              {/* Mission 3 */}
              <div className="p-5 rounded-2xl bg-slate-900/30 border border-slate-850 hover:border-slate-800 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2 max-w-[550px]">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-rose-950 text-rose-400 border border-rose-800">CRITICAL CRISIS</span>
                    <h3 className="text-sm font-bold text-slate-100">⛈️ Mission 3: The Calm Overcast Storm</h3>
                  </div>
                  <p className="text-xs text-slate-350 leading-relaxed text-slate-200">
                    A cold overcast storm blocked solar arrays entirely. Natural Gas and Baseload Coal plants are completely offline due to environmental caps. Balance the grid solely using Offshore Wind, fast Hydro reservoirs & Nuclear baseload loops for 12 cycles.
                  </p>
                </div>
                <button
                  id="start-challenge-storm"
                  onClick={() => handleStartChallenge('storm')}
                  className="py-2.5 px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-slate-950 font-mono text-xs font-bold transition-all cursor-pointer shadow-lg hover:shadow-rose-550/20"
                >
                  Initiate Mission
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* COMPACT FOOTER FOOTNOTE */}
      <footer className="border-t border-slate-950 bg-slate-950/80 backdrop-blur-md py-4 text-center text-[10px] font-mono text-slate-600 mt-auto">
        Electricity Grid Explorer © 2026. Certified Synced Matrix Command Center. No Telemetries or Logs unrequested.
      </footer>
    </div>
  );
}
