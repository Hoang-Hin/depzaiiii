// Generates layered DEMO placeholder SVGs (1200x1200, shared registration) for each dish.
// Output: public/assets/foods/<id>/placeholder/*.svg  — replace with real .webp assets later.
import { mkdirSync, writeFileSync } from 'node:fs';

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const r = (a, b) => a + rnd() * (b - a);
const f = (n) => Math.round(n * 10) / 10;

const wrap = (body, size = 1200) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200" width="${size}" height="${size}">${body}</svg>`;

// ---------- shared pieces ----------
function bowl(p, { light, dark, innerLight, innerDark, band, band2 }) {
  return `<defs>
<linearGradient id="${p}b" x1="0" x2="1"><stop offset="0" stop-color="${dark}"/><stop offset=".32" stop-color="${light}"/><stop offset=".55" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
<radialGradient id="${p}i" cx=".5" cy=".3" r=".75"><stop offset="0" stop-color="${innerLight}"/><stop offset="1" stop-color="${innerDark}"/></radialGradient>
</defs>
<ellipse cx="600" cy="902" rx="158" ry="28" fill="${dark}"/>
<path d="M194 560 C 204 772 380 902 600 902 C 820 902 996 772 1006 560 Z" fill="url(#${p}b)"/>
<path d="M222 640 C 290 770 430 842 600 842 C 770 842 910 770 978 640" fill="none" stroke="${band}" stroke-width="12" opacity=".85"/>
${band2 ? `<path d="M240 690 C 310 790 440 858 600 858 C 760 858 890 790 960 690" fill="none" stroke="${band2}" stroke-width="5" opacity=".7"/>` : ''}
<path d="M250 610 C 262 720 330 800 420 850" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" opacity=".18"/>
<ellipse cx="600" cy="560" rx="406" ry="134" fill="${light}"/>
<ellipse cx="600" cy="566" rx="386" ry="120" fill="url(#${p}i)"/>`;
}

function broth(p, { c1, c2, drop }) {
  let drops = '';
  for (let i = 0; i < 26; i++) {
    const a = r(0, Math.PI * 2), d = Math.sqrt(rnd());
    drops += `<ellipse cx="${f(600 + Math.cos(a) * 330 * d)}" cy="${f(580 + Math.sin(a) * 92 * d)}" rx="${f(r(5, 16))}" ry="${f(r(2, 6))}" fill="${drop}" opacity="${f(r(0.35, 0.75))}"/>`;
  }
  return `<defs><radialGradient id="${p}r" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>
<clipPath id="${p}c"><ellipse cx="600" cy="580" rx="370" ry="108"/></clipPath></defs>
<ellipse cx="600" cy="580" rx="370" ry="108" fill="url(#${p}r)"/>
<g clip-path="url(#${p}c)">${drops}<ellipse cx="470" cy="540" rx="150" ry="26" fill="#fff" opacity=".12"/></g>`;
}

function noodles(p, { color, shade, width, count }) {
  let s = '', h = '';
  for (let i = 0; i < count; i++) {
    const x1 = r(300, 900), y1 = r(520, 640), x2 = x1 + r(-260, 260), y2 = r(510, 640);
    const d = `M${f(x1)} ${f(y1)} Q ${f((x1 + x2) / 2 + r(-120, 120))} ${f(r(470, 690))} ${f(x2)} ${f(y2)}`;
    s += `<path d="${d}"/>`;
    h += `<path d="${d}" transform="translate(-2 -3)"/>`;
  }
  return `<defs><clipPath id="${p}c"><ellipse cx="600" cy="575" rx="338" ry="96"/></clipPath></defs>
<g clip-path="url(#${p}c)" fill="none" stroke-linecap="round">
<g stroke="${shade}" stroke-width="${width + 4}">${s}</g><g stroke="${color}" stroke-width="${width}">${h}</g></g>`;
}

// ---------- Pho ----------
function phoBeef(p) {
  const pos = [[470, 540, -18], [565, 515, 10], [665, 528, -8], [748, 562, 22], [610, 582, 4]];
  return `<defs><linearGradient id="${p}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C47566"/><stop offset="1" stop-color="#7D3B31"/></linearGradient></defs>` +
    pos.map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><ellipse rx="92" ry="42" fill="url(#${p}m)" stroke="#6A3028" stroke-width="3"/>
<path d="M-60 -6 C -20 -22 20 10 62 -8" stroke="#EBC0AE" stroke-width="4" fill="none" opacity=".6"/><path d="M-50 16 C -10 6 30 24 56 12" stroke="#EBC0AE" stroke-width="3" fill="none" opacity=".45"/></g>`).join('');
}
function phoHerbs() {
  const leaf = (x, y, a, s = 1) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M0 0 C 30 -34 84 -34 116 0 C 84 34 30 34 0 0 Z" fill="#4F7A3A" stroke="#3A5E2A" stroke-width="2"/><path d="M4 0 L 108 0" stroke="#86AC5E" stroke-width="3"/></g>`;
  let s = leaf(640, 470, -20) + leaf(690, 455, 25, 0.9) + leaf(620, 450, -60, 0.85) + leaf(700, 490, 60, 0.8) + leaf(580, 470, 200, 0.75);
  s += `<g transform="translate(410 505) rotate(-12)"><path d="M-70 0 A 70 44 0 0 0 70 0 Z" fill="#B9D26A" stroke="#6E8E2E" stroke-width="9"/><path d="M-50 4 L 0 30 L 50 4" stroke="#E7F0B8" stroke-width="3" fill="none"/></g>`;
  for (let i = 0; i < 16; i++) s += `<ellipse cx="${f(r(380, 820))}" cy="${f(r(500, 600))}" rx="10" ry="7" fill="none" stroke="#8DB65A" stroke-width="5"/>`;
  for (let i = 0; i < 5; i++) { const x = f(r(480, 760)), y = f(r(500, 590)); s += `<ellipse cx="${x}" cy="${y}" rx="15" ry="11" fill="#C8382B"/><ellipse cx="${x}" cy="${y}" rx="7" ry="5" fill="#F4C9A0"/>`; }
  for (let i = 0; i < 9; i++) { const x = r(470, 600), y = r(470, 520); s += `<path d="M${f(x)} ${f(y)} q ${f(r(20, 40))} ${f(r(-20, 20))} ${f(r(50, 80))} ${f(r(-10, 10))}" stroke="#F7F3E6" stroke-width="7" stroke-linecap="round" fill="none"/>`; }
  return s;
}

// ---------- Beef noodles ----------
function bnBeef(p) {
  const pos = [[480, 540, -10], [590, 515, 14], [700, 535, -6], [640, 590, 8], [520, 595, -20]];
  return `<defs><linearGradient id="${p}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9A5534"/><stop offset="1" stop-color="#4E2414"/></linearGradient></defs>` +
    pos.map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-62" y="-44" width="124" height="88" rx="30" fill="url(#${p}m)" stroke="#3B1A0E" stroke-width="3"/>
<path d="M-40 -10 C -10 -26 20 -2 44 -18" stroke="#D8B08A" stroke-width="8" fill="none" opacity=".55" stroke-linecap="round"/><ellipse cx="-20" cy="-26" rx="26" ry="8" fill="#fff" opacity=".14"/></g>`).join('');
}
function bnGreens() {
  const choy = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0 C 40 -18 100 -18 130 0 C 100 14 40 14 0 0 Z" fill="#EEF2DC" stroke="#C9D3A8" stroke-width="2"/><path d="M110 0 C 150 -60 250 -64 280 -6 C 250 50 150 50 110 0 Z" fill="#4E8A3A" stroke="#3A6A2A" stroke-width="3"/><path d="M120 0 L 270 -6" stroke="#9CC27A" stroke-width="3"/></g>`;
  let s = choy(330, 520, -8) + choy(370, 575, 12);
  for (let i = 0; i < 22; i++) s += `<ellipse cx="${f(r(520, 840))}" cy="${f(r(480, 610))}" rx="${f(r(7, 11))}" ry="${f(r(5, 8))}" fill="#7DBA4E" stroke="#4E8A2E" stroke-width="2"/>`;
  for (let i = 0; i < 8; i++) s += `<path d="M${f(r(720, 800))} ${f(r(500, 560))} l ${f(r(10, 26))} ${f(r(-8, 8))} l ${f(r(-6, 6))} ${f(r(10, 18))} z" fill="#4B5E2A"/>`;
  return s;
}

// ---------- Xiaolongbao ----------
const XLB = [[430, 585], [770, 585], [600, 668]];
function steamer(p) {
  let slats = '';
  for (let x = 230; x <= 970; x += 46) slats += `<path d="M${x} ${615 + Math.abs(600 - x) * -0.1} L ${x} ${780 + (1 - Math.abs(600 - x) / 380) * 60}" stroke="#7A5A2E" stroke-width="3" opacity=".45"/>`;
  let holes = '';
  for (let i = 0; i < 40; i++) { const a = r(0, Math.PI * 2), d = Math.sqrt(rnd()); holes += `<circle cx="${f(600 + Math.cos(a) * 320 * d)}" cy="${f(612 + Math.sin(a) * 100 * d)}" r="5" fill="#CFC5A2"/>`; }
  return `<defs><linearGradient id="${p}s" x1="0" x2="1"><stop offset="0" stop-color="#8E6A36"/><stop offset=".35" stop-color="#D2AD6E"/><stop offset=".6" stop-color="#C9A262"/><stop offset="1" stop-color="#7E5C2C"/></linearGradient></defs>
<ellipse cx="600" cy="850" rx="340" ry="40" fill="#5E4420" opacity=".55"/>
<path d="M190 610 L 196 770 C 230 860 420 900 600 900 C 780 900 970 860 1004 770 L 1010 610 Z" fill="url(#${p}s)"/>
${slats}
<path d="M196 700 C 300 790 450 820 600 820 C 750 820 900 790 1004 700" stroke="#6E4F24" stroke-width="10" fill="none" opacity=".7"/>
<ellipse cx="600" cy="610" rx="410" ry="142" fill="#E2C38A" stroke="#9C7840" stroke-width="6"/>
<ellipse cx="600" cy="614" rx="380" ry="124" fill="#B8955A"/>
<ellipse cx="600" cy="616" rx="344" ry="108" fill="#E9E2C8"/>${holes}`;
}
function xlbSoup() {
  return XLB.map(([x, y]) => `<ellipse cx="${x}" cy="${y + 22}" rx="112" ry="36" fill="#D99A32" opacity=".9"/><ellipse cx="${x}" cy="${y + 16}" rx="92" ry="24" fill="#F1C25E" opacity=".9"/><ellipse cx="${x - 30}" cy="${y + 10}" rx="34" ry="7" fill="#fff" opacity=".35"/>`).join('');
}
function xlbFilling(p) {
  return `<defs><radialGradient id="${p}f" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#D79D88"/><stop offset="1" stop-color="#8E4F3E"/></radialGradient></defs>` +
    XLB.map(([x, y]) => {
      let bits = '';
      for (let i = 0; i < 6; i++) bits += `<circle cx="${f(x + r(-48, 48))}" cy="${f(y - 18 + r(-30, 26))}" r="${f(r(3, 6))}" fill="${i % 2 ? '#E9C46A' : '#6F8F3A'}"/>`;
      return `<ellipse cx="${x}" cy="${y - 16}" rx="80" ry="60" fill="url(#${p}f)" stroke="#7A3E30" stroke-width="3"/>${bits}`;
    }).join('');
}
function xlbWrapper(p) {
  return `<defs><radialGradient id="${p}w" cx=".42" cy=".3" r=".8"><stop offset="0" stop-color="#FFFCF4"/><stop offset=".7" stop-color="#EFE5D0"/><stop offset="1" stop-color="#D9CBAE"/></radialGradient></defs>` +
    XLB.map(([x, y]) => {
      const top = y - 128;
      let pleats = '';
      for (let i = 0; i < 11; i++) {
        const t = -1 + (2 * i) / 10, ex = x + t * 118, ey = y + 26 - (1 - Math.abs(t)) * 4 - Math.abs(t) * 50;
        pleats += `<path d="M${x} ${top + 8} Q ${f(x + t * 70)} ${f(top + 30)} ${f(ex)} ${f(ey)}" stroke="#D3C3A2" stroke-width="4" fill="none"/>`;
      }
      return `<path d="M${x - 126} ${y + 30} C ${x - 134} ${y - 70} ${x - 60} ${y - 122} ${x} ${top} C ${x + 60} ${y - 122} ${x + 134} ${y - 70} ${x + 126} ${y + 30} C ${x + 80} ${y + 58} ${x - 80} ${y + 58} ${x - 126} ${y + 30} Z" fill="url(#${p}w)" stroke="#CDBD9B" stroke-width="3" opacity=".97"/>${pleats}
<ellipse cx="${x}" cy="${top + 6}" rx="16" ry="10" fill="#F4ECDA" stroke="#CDBD9B" stroke-width="3"/><ellipse cx="${x - 50}" cy="${y - 40}" rx="26" ry="40" fill="#fff" opacity=".35" transform="rotate(20 ${x - 50} ${y - 40})"/>`;
    }).join('');
}

const dishes = {
  pho: {
    bowl: (p) => bowl(p, { light: '#F4EFE4', dark: '#C9BFAB', innerLight: '#E6DDCB', innerDark: '#B5AA94', band: '#87956C', band2: '#354B36' }),
    broth: (p) => broth(p, { c1: '#E7B868', c2: '#B4782E', drop: '#F7D88A' }),
    noodles: (p) => noodles(p, { color: '#F7F2E4', shade: '#CFC3A6', width: 11, count: 46 }),
    beef: phoBeef,
    herbs: phoHerbs,
  },
  'beef-noodles': {
    bowl: (p) => bowl(p, { light: '#6A4434', dark: '#2E1E17', innerLight: '#5A3C2E', innerDark: '#2A1A13', band: '#DC9B4D', band2: '#F8EBDD' }),
    broth: (p) => broth(p, { c1: '#A8461F', c2: '#5A1E0E', drop: '#E8822F' }),
    noodles: (p) => noodles(p, { color: '#EED9A0', shade: '#BC9F62', width: 17, count: 32 }),
    beef: bnBeef,
    greens: bnGreens,
  },
  xiaolongbao: {
    steamer,
    soup: xlbSoup,
    filling: xlbFilling,
    wrapper: xlbWrapper,
  },
};

for (const [id, layers] of Object.entries(dishes)) {
  const dir = `public/assets/foods/${id}/placeholder`;
  mkdirSync(dir, { recursive: true });
  const bodies = [];
  for (const [layer, fn] of Object.entries(layers)) {
    seed = 11 + layer.length * 97 + id.length * 13; // deterministic per layer
    const body = fn(`${layer}-`);
    bodies.push(body);
    writeFileSync(`${dir}/${layer}.svg`, wrap(body));
  }
  writeFileSync(`${dir}/complete.svg`, wrap(bodies.join('\n')));
  writeFileSync(`${dir}/thumbnail.svg`, wrap(bodies.join('\n'), 320));
}
console.log('placeholders written');
