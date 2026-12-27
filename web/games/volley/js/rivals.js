// Rakipler (özgün karakterler, kodla çizilir) ve sahne temaları. Yeni rakip = yeni satır.
// lv: yapay zekâ seviyesi (ai.js LEVELS karışımı: 0 kolay .. 1 zor), theme: THEMES sırası.
// look: skin ten, shirt/pants/shoe renkleri, hat türü, beard, extra (eyepatch, shades, ponytail, hook).
export const RIVALS = [
  { name: 'Rusty', lv: 0, theme: 0, look: { portrait: 'rivalHead0', skin: '#f2c39b', shirt: '#2f8f4e', stripe: '#ffffff', pants: '#6b4a2e', shoe: '#3a2618', hat: 'beanie', hatCol: '#e2672b', hair: '#c2532a', nose: 1 } },
  { name: 'Old Finn', lv: 0.3, theme: 1, look: { portrait: 'rivalHead1', skin: '#e8b48c', shirt: '#f2c53d', pants: '#2c4b6e', shoe: '#2a2a2a', hat: 'souwester', hatCol: '#f2c53d', hair: '#e8e8e8', beard: '#efefef', nose: 1.2 } },
  { name: 'Big Barney', lv: 0.55, theme: 2, look: { portrait: 'rivalHead2', skin: '#c98a5e', shirt: '#ffffff', stripe: '#c0392b', pants: '#2d2d3a', shoe: '#1d1d1d', hat: 'bandana', hatCol: '#c0392b', hair: '#2a1a10', beard: '#2a1a10', eyepatch: 1, nose: 1.3, big: 1.12 } },
  { name: 'Marina', lv: 0.78, theme: 3, look: { portrait: 'rivalHead3', skin: '#a86b45', shirt: '#e8414f', pants: '#e8414f', shoe: '#f2f2f2', hat: 'visor', hatCol: '#ffffff', hair: '#2b1a12', ponytail: 1, shades: 1, nose: 0.8, lady: 1 } },
  { name: 'Captain Kraken', lv: 1, theme: 4, look: { portrait: 'rivalHead4', skin: '#d9a07a', shirt: '#4b2a6b', stripe: '#d9b84a', pants: '#1f1f2b', shoe: '#120d0d', hat: 'tricorn', hatCol: '#1d1420', hair: '#111111', beard: '#111111', hook: 1, nose: 1.4, big: 1.08 } },
];
// Popeye'nin gövdesi (kafa görselden gelir)
export const POPEYE = { skin: '#f4c9a0', shirt: '#22304f', collar: '#d6312f', pants: '#2b5fa8', shoe: '#2a1a10', popeye: 1, big: 1 };
// Sahne: gökyüzü, deniz, kum, ışıklar
export const THEMES = [
  { key: 'morning', sky: ['#7fc6f2', '#d7f1ff'], sea: ['#2f8fcf', '#17619c'], sand: ['#f2d79a', '#e2bd78'], sun: [0.18, 0.2, '#fff6cf'], tint: null },
  { key: 'noon', sky: ['#3f9fe6', '#bde6ff'], sea: ['#1f86c7', '#0f5891'], sand: ['#f6dea4', '#e9c47f'], sun: [0.8, 0.12, '#fffbe6'], tint: null, clouds: 1 },
  { key: 'cove', sky: ['#7d97b5', '#cfd9e2'], sea: ['#3a6f8f', '#1d4560'], sand: ['#dcc493', '#c4a56d'], sun: null, tint: '#28344a22', clouds: 2 },
  { key: 'sunset', sky: ['#ff8a5c', '#ffd27a'], sea: ['#c8664f', '#5a3f6d'], sand: ['#e9b884', '#c98f5f'], sun: [0.7, 0.42, '#ffe7a0'], tint: '#ff7a3a18' },
  { key: 'night', sky: ['#0d1630', '#2b3d6b'], sea: ['#1a2d55', '#0a1530'], sand: ['#9a8b72', '#776a55'], sun: null, moon: [0.2, 0.16], tint: '#0a1a4a40', night: 1 },
];
