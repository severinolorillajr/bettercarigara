import data from '../data/hazard-map.json';

// Places and hazard levels shared by /services/disaster-preparedness/hazard-map
// and its preview on the home page. How the data was made is noted in
// src/pages/HazardMap.tsx.
export type HazardKey = 'flood' | 'landslide' | 'surge';
export type PlaceType = 'emergency' | 'health' | 'school' | 'hall';
export type Place = Record<HazardKey, number> & {
  name: string;
  type: PlaceType;
  lat: number;
  lon: number;
};
export const PLACES = data.facilities as Place[];
export const BOUNDS = data.bounds as [[number, number], [number, number]];
export const BOUNDARY = data.boundary as [number, number][][];

export const LEVELS = ['None mapped', 'Low', 'Medium', 'High'];
// Must match the colors drawn into public/hazards/*.webp.
export const COLORS = ['#e5e7eb', '#f7d154', '#f0801f', '#a81313'];
