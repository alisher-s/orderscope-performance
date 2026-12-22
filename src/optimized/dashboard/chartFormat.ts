// Module-level, so the chart props stay referentially stable between renders.
export const thousands = (value: number): string => `${Math.round(value / 1000)}k`;
export const LINE_MARGIN = { top: 8, right: 16, bottom: 0, left: 8 };
export const BAR_MARGIN = { top: 0, right: 16, bottom: 0, left: 30 };
