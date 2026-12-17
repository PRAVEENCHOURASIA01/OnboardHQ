/**
 * Chart colours (validated with the dataviz palette checker for colour-vision
 * deficiency): indigo = active/pending, aqua = completed. Aqua is below 3:1 on
 * white, so every chart also offers a data-table view.
 */
export const SERIES = {
  active: "#4f46e5",
  completed: "#00b894",
} as const;

export const AXIS = {
  tick: { fill: "#6b7280", fontSize: 12 },
  grid: "#eceef2",
} as const;
