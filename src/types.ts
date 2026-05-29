/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type WeatherType = 'sunny' | 'cloudy' | 'stormy';
export type TimeOfDayType = 'morning' | 'noon' | 'evening' | 'night';

export type ScenarioType = 'normal' | 'heatwave' | 'storm' | 'night_peak' | 'renewables_drop';

export interface GenerationSource {
  id: string;
  name: string;
  type: 'solar' | 'wind' | 'hydro' | 'nuclear' | 'gas' | 'coal';
  active: boolean;
  capacity: number; // Max capacity in MW
  current: number;  // Current output in MW
  target: number;   // Slider target percentage (0-100)
  emissions: number; // CO2 g/kWh
  cost: number;      // $ / MWh
  color: string;
}

export interface GridNode {
  id: string;
  name: string;
  type: 'generation' | 'transmission' | 'distribution' | 'consumption';
  x: number; // Isometric/SVG representation % coordinate
  y: number; // Isometric/SVG representation % coordinate
  lat?: number; // Real-world Latitude
  lng?: number; // Real-world Longitude
  status: 'normal' | 'overloaded' | 'offline';
  load: number; // current throughput or consumption in MW
  maxCapacity?: number;
  description: string;
}

export interface GridConnection {
  fromNodeId: string;
  toNodeId: string;
  type: 'transmission' | 'distribution';
  status: 'normal' | 'stressed' | 'tripped';
  flowRate: number; // MW flowing
}

export interface HistoricalPoint {
  time: string; // HH:MM
  demand: number;
  supply: number;
  frequency: number;
}

export interface GridEvent {
  id: string;
  time: string; // HH:MM
  type: 'info' | 'warning' | 'danger' | 'success';
  title: string;
  description: string;
  timestamp: Date;
}
