/** Data for the drawings used by exam items (shared by validation and the SVG components). */

export interface HouseSpot {
  id: string;
  label: string;
  /** Centre of the answer circle in the 400×260 house drawing. */
  x: number;
  y: number;
}

export const HOUSE_SPOTS: HouseSpot[] = [
  { id: "espejo", label: "el espejo", x: 168, y: 118 },
  { id: "armario", label: "el armario", x: 83, y: 128 },
  { id: "escalera", label: "la escalera", x: 252, y: 130 },
  { id: "jardin", label: "el jardín", x: 372, y: 246 },
  { id: "salon", label: "el salón", x: 78, y: 176 },
  { id: "dormitorio", label: "el dormitorio", x: 132, y: 148 },
  { id: "comedor", label: "el comedor", x: 240, y: 178 },
  { id: "balcon", label: "el balcón", x: 330, y: 140 },
  { id: "sofa", label: "el sofá", x: 106, y: 212 },
  { id: "ventana", label: "la ventana", x: 126, y: 113 },
];

export const HOUSE_IDS = new Set(HOUSE_SPOTS.map((s) => s.id));

/** Drawn (non-emoji) picture icons. */
export const SVG_ICONS = ["skirt", "sink", "washer"] as const;
