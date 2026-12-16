import zonalValues from '../data/zonal-values.json';

// BIR zonal values by barangay, shared by the full page and its preview on the
// home page. Where they come from is noted in src/pages/ZonalValues.tsx.
export type Barangay = {
  name: string;
  lots: {
    place: string;
    commercial: number | null;
    residential: number | null;
  }[];
  farm: Record<string, number>;
};
export const BARANGAYS = zonalValues as Barangay[];
