// Flat landscape illustrations drawn per destination, so the app needs no photos or image API.
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const SKIES = [
  ['#fde2c8', '#f6b38f'], ['#cfe7f7', '#9cc9ea'],
  ['#ffd7b0', '#ff9a6b'], ['#bfe3ff', '#7cc0f2'], ['#ffe4c7', '#f7b0a1'], ['#d9e8ff', '#a9c4f5'],
  ['#ffe9a8', '#ffb36b'], ['#c9f0ea', '#8fd3cf'],
];

const GROUP = {
  mountains: 'peaks', snow: 'peaks', monastery: 'peaks',
  hills: 'hills', tea: 'hills', forest: 'hills', meadow: 'hills', grassland: 'hills', rice: 'hills', falls: 'hills', mangrove: 'hills',
  beach: 'sea', island: 'sea', cliff: 'sea', bay: 'sea',
  desert: 'desert', saltflat: 'desert',
  lake: 'lake', river: 'lake', backwaters: 'lake',
  city: 'city', skyline: 'city',
  fort: 'monument', palace: 'monument', monument: 'monument', temple: 'monument', ruins: 'monument', cave: 'monument',
};

export function art(dest, { night = false } = {}) {
  const h = hash(dest.id);
  const [s1, s2] = night ? ['#1d2440', '#3a3f6b'] : SKIES[h % SKIES.length];
  const kind = dest.art;
  const g = GROUP[kind] || 'hills';
  const sunX = 60 + (h % 260), sunY = 50 + (h % 30);
  let body = '';
  const sun = `<circle cx="${sunX}" cy="${sunY}" r="22" fill="${night ? '#f4f1d0' : '#fff3d6'}" opacity=".95"/>`;

  if (g === 'peaks') {
    const pal = [['#9fb4d6', '#6f8bb5', '#4b6894'], ['#b7a6d9', '#8a78bd', '#5f4f97'], ['#a8c3c0', '#6f9b98', '#456f6d'], ['#c4b0a0', '#9a7f6b', '#6b5444']][h % 4];
    const ridge = (base, amp, n, seed) => { let d = `M0 ${base}`; for (let i = 0; i <= n; i++) { const x = Math.round(i * 400 / n); const y = base - ((seed >> (i % 12)) % amp) - (i % 2 ? amp * 0.15 : amp * 0.55); d += ` L${x} ${Math.round(y)}`; } return d + ' L400 240 L0 240Z'; };
    const peakX = 120 + (h % 160), peakY = 60 + (h % 30);
    body = `
      <path d="M0 200 L${peakX - 110} ${peakY + 60} L${peakX - 40} ${peakY + 90} L${peakX} ${peakY} L${peakX + 70} ${peakY + 80} L${peakX + 140} ${peakY + 40} L400 170 L400 240 L0 240Z" fill="${pal[0]}"/>
      <path d="M${peakX} ${peakY} L${peakX - 18} ${peakY + 24} L${peakX - 6} ${peakY + 21} L${peakX + 2} ${peakY + 30} L${peakX + 10} ${peakY + 20} L${peakX + 20} ${peakY + 26}Z" fill="#fff"/>
      <path d="M${peakX + 140} ${peakY + 40} L${peakX + 126} ${peakY + 58} L${peakX + 138} ${peakY + 56} L${peakX + 146} ${peakY + 62} L${peakX + 154} ${peakY + 52}Z" fill="#fff"/>
      <path d="${ridge(205, 60, 6, h)}" fill="${pal[1]}"/>
      <path d="M0 228 C80 205 160 220 240 210 C310 202 360 214 400 208 L400 240 L0 240Z" fill="${pal[2]}"/>
      ${kind === 'monastery' ? '<g fill="#c8553d"><rect x="250" y="186" width="44" height="22"/><path d="M244 188 L272 172 L300 188Z" fill="#7a2e20"/><rect x="268" y="194" width="8" height="14" fill="#f3d9a4"/></g>' : ''}
      ${kind === 'snow' ? '<path d="M0 222 C90 210 170 226 260 214 C330 206 370 216 400 212 L400 240 L0 240Z" fill="#f4f7fb"/>' + Array.from({ length: 5 }, (_, i) => `<path d="M${40 + i * 80 + (h % 20)} 214 l8 -22 l8 22z" fill="#2f5d4a"/>`).join('') : ''}`;
  } else if (g === 'hills') {
    const green = [['#7fb77e', '#5e9d63', '#3f7f4a'], ['#9cc47a', '#75a85a', '#4e8240'], ['#86b79b', '#5f9a7a', '#3e7a5c']][h % 3];
    body = `
      <path d="M0 160 C60 120 130 130 200 150 C270 170 330 120 400 135 L400 240 L0 240Z" fill="${green[0]}"/>
      <path d="M0 190 C80 160 150 175 220 185 C290 195 340 165 400 175 L400 240 L0 240Z" fill="${green[1]}"/>
      <path d="M0 220 C90 205 180 215 260 208 C320 203 370 212 400 210 L400 240 L0 240Z" fill="${green[2]}"/>
      ${kind === 'tea' || kind === 'rice' ? Array.from({ length: 6 }, (_, i) => `<path d="M0 ${172 + i * 9} C100 ${160 + i * 9} 200 ${178 + i * 9} 400 ${165 + i * 9}" stroke="#bfe0a6" stroke-width="2" fill="none" opacity=".55"/>`).join('') : ''}
      ${kind === 'falls' ? '<path d="M228 100 L244 100 L250 200 L222 200Z" fill="#e8f6ff"/><path d="M180 100 C200 80 260 80 290 100 L290 112 L180 112Z" fill="#4f8a55"/>' : ''}
      ${['forest', 'mangrove', 'grassland', 'meadow', 'hills', 'falls'].includes(kind) ? Array.from({ length: 9 }, (_, i) => { const x = 20 + ((h >> i) % 40) + i * 42, y = 190 + ((h >> (i + 2)) % 18); return `<path d="M${x} ${y} l9 -26 l9 26z" fill="#2f6b3c"/>`; }).join('') : ''}
      ${kind === 'meadow' ? Array.from({ length: 14 }, (_, i) => `<circle cx="${14 + i * 28}" cy="${214 + (i % 3) * 6}" r="3" fill="${['#ffd166', '#ef476f', '#fff'][i % 3]}"/>`).join('') : ''}`;
  } else if (g === 'sea') {
    body = `
      <rect y="140" width="400" height="100" fill="#3fa7c9"/>
      <path d="M0 150 C60 146 120 154 200 150 C280 146 340 154 400 150 L400 160 L0 160Z" fill="#7fd0e6" opacity=".7"/>
      ${kind === 'bay' ? '<path d="M60 140 C64 100 84 96 92 140Z M250 140 C256 90 282 88 290 140Z M300 140 C304 112 318 110 322 140Z" fill="#4f7d64"/>' : ''}
      ${kind === 'cliff' ? '<path d="M0 120 L120 112 L150 140 L160 240 L0 240Z" fill="#b5523b"/><path d="M0 112 L120 104 L124 114 L0 122Z" fill="#5e9d63"/>' : ''}
      <path d="M0 205 C90 190 210 200 400 188 L400 240 L0 240Z" fill="#f2d7a6"/>
      <g transform="translate(${kind === 'cliff' ? 300 : 70} 120)"><path d="M10 92 C14 60 18 34 30 10" stroke="#7a5230" stroke-width="5" fill="none"/>
      <path d="M30 10 C14 6 2 14 -6 24 M30 10 C46 2 60 8 66 18 M30 10 C20 -6 34 -12 44 -6 M30 10 C40 18 52 30 50 40 M30 10 C18 20 10 32 12 40" stroke="#2f7d4a" stroke-width="6" fill="none" stroke-linecap="round"/></g>
      ${kind === 'island' ? '<ellipse cx="290" cy="150" rx="46" ry="9" fill="#e9cf9a"/><path d="M280 150 C282 136 286 130 292 126" stroke="#7a5230" stroke-width="3" fill="none"/>' : ''}`;
  } else if (g === 'desert') {
    body = kind === 'saltflat'
      ? `<rect y="150" width="400" height="90" fill="#f4f1ea"/><path d="M0 150 L400 150" stroke="#d8d2c4"/>${Array.from({ length: 8 }, (_, i) => `<path d="M${i * 60} 240 L${180 + i * 6} 150" stroke="#e2dccf" stroke-width="1.5"/>`).join('')}`
      : `<path d="M0 170 C80 140 140 160 210 150 C280 140 330 160 400 150 L400 240 L0 240Z" fill="#f0b76c"/>
         <path d="M0 200 C90 175 170 205 250 185 C320 170 370 190 400 185 L400 240 L0 240Z" fill="#e39a4a"/>
         <g fill="#6b4a2b" transform="translate(250 168)"><path d="M0 18 C4 4 14 2 20 10 C24 0 34 0 36 10 L44 10 L42 18 L40 30 L36 30 L36 20 L10 20 L8 30 L4 30Z"/></g>`;
  } else if (g === 'lake') {
    body = `
      <path d="M0 150 C70 120 140 135 210 125 C280 115 340 135 400 128 L400 240 L0 240Z" fill="#6e9b7c"/>
      <rect y="168" width="400" height="72" fill="#5aa6c8"/>
      <path d="M40 186 L120 186 M200 200 L300 200 M80 214 L180 214" stroke="#b9e2f2" stroke-width="2"/>
      ${kind === 'backwaters' ? '<path d="M160 180 L250 180 L240 194 L170 194Z" fill="#6b4a2b"/><path d="M175 180 C190 164 220 164 235 180Z" fill="#c69c5d"/>' : ''}
      ${kind === 'lake' ? '<path d="M290 168 C292 150 300 148 304 168Z" fill="#fff"/><rect x="296" y="168" width="3" height="10" fill="#6b4a2b"/>' : ''}
      ${kind === 'river' ? '<path d="M120 168 L120 150 L170 150 L170 168 M110 150 L180 150 L145 132Z" fill="#e3a35a"/>' : ''}`;
  } else if (g === 'city') {
    const b = [[20, 120, 40], [64, 90, 34], [102, 130, 50], [156, 70, 30], [190, 110, 44], [238, 85, 36], [278, 125, 48], [330, 95, 30], [364, 140, 36]];
    body = `<rect y="200" width="400" height="40" fill="#46506b"/>
      ${b.map(([x, y, w], i) => `<rect x="${x}" y="${y}" width="${w}" height="${200 - y}" fill="${i % 2 ? '#56607e' : '#6a7392'}"/>`).join('')}
      ${kind === 'skyline' ? '<path d="M196 200 L200 20 L204 200Z" fill="#3c4560"/>' : ''}
      ${b.flatMap(([x, y, w]) => Array.from({ length: 4 }, (_, j) => `<rect x="${x + 6}" y="${y + 12 + j * 18}" width="6" height="6" fill="#ffe7a8" opacity=".8"/>`)).join('')}`;
  } else {
    const shapes = {
      fort: '<path d="M70 200 L70 130 L90 130 L90 120 L100 120 L100 130 L130 130 L130 110 L150 110 L150 130 L250 130 L250 110 L270 110 L270 130 L310 130 L310 120 L320 120 L320 130 L330 130 L330 200Z" fill="#c8794a"/>',
      palace: '<path d="M80 200 L80 140 L320 140 L320 200Z" fill="#f1e3c8"/><path d="M180 140 C180 100 220 100 220 140Z M100 140 C100 118 124 118 124 140Z M276 140 C276 118 300 118 300 140Z" fill="#e7c98f"/>',
      monument: '<path d="M110 200 L110 150 L290 150 L290 200Z" fill="#f6f1e7"/><path d="M160 150 C160 90 240 90 240 150Z" fill="#fbf8f1"/><path d="M200 80 L200 92" stroke="#e5dccb" stroke-width="3"/><rect x="96" y="110" width="8" height="90" fill="#f6f1e7"/><rect x="296" y="110" width="8" height="90" fill="#f6f1e7"/>',
      temple: '<path d="M160 200 L170 120 L200 80 L230 120 L240 200Z" fill="#c9824f"/><path d="M120 200 L128 150 L150 130 L172 150 L180 200Z M220 200 L228 150 L250 130 L272 150 L280 200Z" fill="#b8703f"/>',
      ruins: '<circle cx="120" cy="178" r="26" fill="#c99b6a"/><circle cx="300" cy="182" r="20" fill="#b98a5a"/><path d="M170 200 L170 140 L240 140 L240 200 M182 140 L182 200 M196 140 L196 200 M212 140 L212 200 M228 140 L228 200" stroke="#9e7246" stroke-width="7" fill="none"/>',
      cave: '<path d="M0 120 C120 100 280 100 400 120 L400 240 L0 240Z" fill="#a8734a"/><path d="M110 200 C110 150 150 140 170 140 C190 140 230 150 230 200Z M260 200 C260 170 280 160 300 160 C320 160 336 170 336 200Z" fill="#4a2f1d"/>',
    };
    body = `<path d="M0 200 C100 190 300 190 400 200 L400 240 L0 240Z" fill="#c9a06e"/>${shapes[kind] || shapes.fort}`;
  }
  return `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs><linearGradient id="s${h}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient></defs>
    <rect width="400" height="240" fill="url(#s${h})"/>${sun}${body}</svg>`;
}
