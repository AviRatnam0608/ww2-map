export type Side = 'axis' | 'allied' | 'soviet' | 'finland' | 'china' | 'neutral'
export const SIDE: Record<Side, { label: string; color: string; deep: string }> = {
  axis: { label: 'Axis', color: '#c04a3f', deep: '#8f2f27' },
  allied: { label: 'Western Allies', color: '#4377b5', deep: '#28558a' },
  soviet: { label: 'Soviet Union', color: '#dd9f2c', deep: '#a06d0f' },
  finland: { label: 'Finland', color: '#4f9c90', deep: '#2c6b62' },
  china: { label: 'China', color: '#8a69ad', deep: '#5b3f7c' },
  neutral: { label: 'Neutral', color: '#b7b4aa', deep: '#77756d' },
}
/** Blend two hex colours; t = 0 gives a. */
export function mix(a: string, b: string, t: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const [x, y] = [p(a), p(b)]
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
}
