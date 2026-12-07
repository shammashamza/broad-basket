import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('public/assets');
fs.mkdirSync(path.join(ROOT, 'products'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'editorial'), { recursive: true });

function defs(accent = '#fff7e9') {
  return `
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="4" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
    <filter id="shadow" x="-60%" y="-60%" width="220%" height="220%">
      <feDropShadow dx="0" dy="26" stdDeviation="28" flood-color="#332018" flood-opacity="0.22"/>
    </filter>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="42"/>
    </filter>
    <radialGradient id="glow" cx="50%" cy="38%" r="68%">
      <stop offset="0" stop-color="${accent}" stop-opacity="0.62"/>
      <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>`;
}

function frame(inner, { from, to, accent = '#fff7e9', viewBox = '0 0 900 1120' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${from}"/>
        <stop offset="1" stop-color="${to}"/>
      </linearGradient>
      ${defs(accent)}
    </defs>
    <rect width="100%" height="100%" fill="url(#bg)"/>
    <rect width="100%" height="100%" fill="url(#glow)"/>
    ${inner}
    <rect width="100%" height="100%" filter="url(#grain)" opacity="0.09" style="mix-blend-mode:multiply"/>
    <rect x="22" y="22" width="856" height="1076" fill="none" stroke="${accent}" stroke-opacity="0.22" stroke-width="1.2"/>
  </svg>`;
}

function sparkle(x, y, size = 14, color = '#fff8e8', opacity = 0.9) {
  return `<path d="M${x} ${y - size} L${x + size * 0.26} ${y - size * 0.26} L${x + size} ${y} L${x + size * 0.26} ${y + size * 0.26} L${x} ${y + size} L${x - size * 0.26} ${y + size * 0.26} L${x - size} ${y} L${x - size * 0.26} ${y - size * 0.26} Z" fill="${color}" opacity="${opacity}"/>`;
}

const assets = {};

/* ---------------- Kids' toys ---------------- */

assets['cloud-bunny'] = frame(`
  <circle cx="670" cy="250" r="220" fill="#fff8ea" opacity="0.3" filter="url(#soft)"/>
  <path d="M80 900 Q220 840 900 890" stroke="#d79f87" stroke-width="2" opacity="0.35" fill="none"/>
  <g filter="url(#shadow)">
    <ellipse cx="458" cy="898" rx="245" ry="45" fill="#7b4d3d" opacity="0.26"/>
    <path d="M315 690 q-20 170 140 170 q165 0 140 -170 z" fill="#f8e9d7"/>
    <ellipse cx="360" cy="850" rx="93" ry="44" fill="#f8e9d7"/>
    <ellipse cx="550" cy="850" rx="93" ry="44" fill="#f8e9d7"/>
    <ellipse cx="460" cy="590" rx="185" ry="175" fill="#fbf0e2"/>
    <ellipse cx="330" cy="395" rx="56" ry="170" transform="rotate(-12 330 395)" fill="#fbf0e2"/>
    <ellipse cx="590" cy="395" rx="56" ry="170" transform="rotate(12 590 395)" fill="#fbf0e2"/>
    <ellipse cx="330" cy="395" rx="27" ry="130" transform="rotate(-12 330 395)" fill="#efc4bb"/>
    <ellipse cx="590" cy="395" rx="27" ry="130" transform="rotate(12 590 395)" fill="#efc4bb"/>
    <ellipse cx="395" cy="560" rx="18" ry="24" fill="#332b27"/>
    <ellipse cx="525" cy="560" rx="18" ry="24" fill="#332b27"/>
    <circle cx="400" cy="552" r="6" fill="#fff"/>
    <circle cx="530" cy="552" r="6" fill="#fff"/>
    <ellipse cx="450" cy="620" rx="22" ry="15" fill="#e9968d"/>
    <path d="M455 642 q-14 18 -34 8 M455 642 q14 18 34 8" stroke="#5b4036" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="345" cy="615" r="22" fill="#f3b3a9" opacity="0.7"/>
    <circle cx="565" cy="615" r="22" fill="#f3b3a9" opacity="0.7"/>
    <path d="M355 738 q104 45 210 0" stroke="#ecd1bb" stroke-width="5" fill="none" opacity="0.8"/>
    <path d="M515 700 q50 30 24 78 q-20 36 -70 30" stroke="#c8a78d" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M430 365 q30 -22 60 0" stroke="#d9b69e" stroke-width="4" fill="none"/>
  </g>
  ${sparkle(700, 430, 18, '#f7bf6b', 0.92)}
  ${sparkle(188, 520, 11, '#f7bf6b', 0.8)}
  ${sparkle(742, 660, 9, '#fff8e8', 0.8)}
  <path d="M145 690 q70 -30 120 12" stroke="#f5d9c4" stroke-width="3" fill="none" opacity="0.5"/>
`, { from: '#b9dce6', to: '#7cb5c6', accent: '#fff6df' });

assets['rainbow-stacker'] = frame(`
  <path d="M120 910 Q450 830 790 910" fill="none" stroke="#b75d48" stroke-opacity="0.26" stroke-width="3"/>
  <circle cx="700" cy="250" r="170" fill="#ffe5b8" opacity="0.4" filter="url(#soft)"/>
  <g filter="url(#shadow)">
    <path d="M185 850 Q185 500 450 500 Q715 500 715 850 Z" fill="#e86f58"/>
    <path d="M240 850 Q240 555 450 555 Q660 555 660 850 Z" fill="#f39b6d"/>
    <path d="M293 850 Q293 610 450 610 Q607 610 607 850 Z" fill="#f6c861"/>
    <path d="M344 850 Q344 663 450 663 Q556 663 556 850 Z" fill="#b8d9ad"/>
    <path d="M393 850 Q393 714 450 714 Q507 714 507 850 Z" fill="#8ec7da"/>
    <path d="M432 850 Q432 760 450 760 Q468 760 468 850 Z" fill="#b499d6"/>
    <rect x="150" y="842" width="600" height="42" rx="21" fill="#f2d7b0"/>
    <path d="M150 824 h600" stroke="#c99c69" stroke-width="4" opacity="0.45"/>
    <ellipse cx="450" cy="930" rx="300" ry="30" fill="#773c2d" opacity="0.2"/>
  </g>
  <g fill="#fff3df" opacity="0.8">
    <circle cx="168" cy="295" r="8"/><circle cx="230" cy="235" r="5"/><circle cx="750" cy="430" r="6"/>
  </g>
  <path d="M102 760 q60 -50 120 -8" stroke="#ffd9b8" stroke-width="3" fill="none" opacity="0.55"/>
`, { from: '#f7d7bf', to: '#e9a682', accent: '#fff5e1' });

assets['play-kitchen'] = frame(`
  <circle cx="270" cy="270" r="210" fill="#fff6d7" opacity="0.5" filter="url(#soft)"/>
  <path d="M0 900 H900" stroke="#4c7868" stroke-opacity="0.35" stroke-width="3"/>
  <g filter="url(#shadow)">
    <ellipse cx="460" cy="916" rx="260" ry="35" fill="#345347" opacity="0.24"/>
    <rect x="210" y="340" width="480" height="540" rx="28" fill="#f5e6cc"/>
    <rect x="210" y="620" width="480" height="260" rx="22" fill="#e9a57f"/>
    <rect x="245" y="660" width="180" height="178" rx="12" fill="#f7e9d2"/>
    <rect x="475" y="660" width="180" height="178" rx="12" fill="#f7e9d2"/>
    <circle cx="335" cy="705" r="10" fill="#b1654d"/>
    <circle cx="335" cy="705" r="4" fill="#f7e9d2"/>
    <circle cx="565" cy="705" r="10" fill="#b1654d"/>
    <circle cx="565" cy="705" r="4" fill="#f7e9d2"/>
    <path d="M300 820 h70 M535 820 h60" stroke="#b1654d" stroke-width="6" stroke-linecap="round" opacity="0.55"/>
    <rect x="250" y="385" width="400" height="190" rx="16" fill="#b9d8c4"/>
    <rect x="275" y="410" width="145" height="110" rx="10" fill="#5f8c77"/>
    <path d="M448 420 q20 -30 40 0 M510 420 q20 -30 40 0" stroke="#f7e9d2" stroke-width="6" fill="none" opacity="0.7"/>
    <rect x="445" y="465" width="170" height="80" rx="8" fill="#dceee2"/>
    <circle cx="493" cy="505" r="13" fill="#e77d63"/>
    <circle cx="555" cy="505" r="13" fill="#e77d63"/>
    <path d="M300 285 q0 -90 90 -90 h260 q80 0 80 90" fill="none" stroke="#f5e6cc" stroke-width="30"/>
    <path d="M360 260 h190" stroke="#d7c0a0" stroke-width="2" opacity="0.6"/>
    <rect x="360" y="420" width="46" height="8" rx="4" fill="#e77d63"/>
  </g>
  <g filter="url(#shadow)">
    <path d="M690 700 q-20 120 20 180 h-70 q40 -60 20 -180z" fill="#f0c96b"/>
    <ellipse cx="690" cy="700" rx="35" ry="10" fill="#9e7732"/>
    <path d="M730 620 q-50 -100 10 -170" fill="none" stroke="#f7e9d2" stroke-width="3"/>
    <ellipse cx="770" cy="500" rx="54" ry="18" transform="rotate(-35 770 500)" fill="#7ba58f"/>
    <ellipse cx="710" cy="440" rx="38" ry="14" transform="rotate(22 710 440)" fill="#5f8c77"/>
  </g>
  <g opacity="0.8">
    <path d="M128 820 q-20 -100 30 -170" fill="none" stroke="#f7e9d2" stroke-width="2"/>
    <circle cx="170" cy="630" r="38" fill="none" stroke="#f7e9d2" stroke-width="8" opacity="0.6"/>
  </g>
`, { from: '#b7ddcd', to: '#75ae99', accent: '#fff8df' });

assets['dino-set'] = frame(`
  <circle cx="650" cy="300" r="230" fill="#f7e5a8" opacity="0.3" filter="url(#soft)"/>
  <path d="M0 900 H900" stroke="#355744" stroke-width="3" opacity="0.4"/>
  <g filter="url(#shadow)">
    <path d="M130 820 q-10 -170 100 -210 q70 -25 120 24 l40 48 q60 10 60 55 q0 45 -70 48 l-30 35 q-6 40 -50 40 q-30 0 -30 -30 l-10 -25 q-60 -3 -70 -35 l-30 50 q-15 20 -35 15 q-25 -8 -15 -35 z" fill="#7eae8b"/>
    <path d="M260 610 q10 -70 80 -60" fill="none" stroke="#5e8b6c" stroke-width="5"/>
    <circle cx="345" cy="650" r="5" fill="#1f2e26"/>
    <path d="M320 800 q15 16 30 0" stroke="#44614d" stroke-width="4" fill="none"/>
    <ellipse cx="220" cy="815" rx="24" ry="10" fill="#5f8f6d" opacity="0.6"/>
  </g>
  <g filter="url(#shadow)">
    <path d="M500 790 q0 -190 120 -190 q120 0 120 190 q0 50 -55 50 h-45 l-25 -50 l-25 50 h-35 q-55 0 -55 -50 z" fill="#e6a55e"/>
    <path d="M620 780 q-10 -80 10 -150" stroke="#b9753e" stroke-width="4" fill="none" opacity="0.45"/>
    <circle cx="660" cy="690" r="5" fill="#3f2d1f"/>
    <path d="M670 735 q20 15 40 0" stroke="#b9753e" stroke-width="3" fill="none"/>
    <path d="M540 650 q-20 -50 10 -80 q20 50 40 40 q0 -40 30 -60 q20 60 20 100" fill="#8cb470"/>
  </g>
  <g filter="url(#shadow)">
    <path d="M530 530 q-60 -110 50 -130 q100 -20 100 60 q0 70 -50 100 z" fill="#8ab7cf"/>
    <path d="M565 450 q30 -80 90 -90 q-10 65 -55 95" fill="#6f9db8"/>
    <circle cx="625" cy="480" r="5" fill="#263640"/>
    <path d="M600 510 q20 10 32 -4" stroke="#4b6e80" stroke-width="3" fill="none"/>
  </g>
  <path d="M70 700 q50 -40 100 0 q-50 30 -100 0z" fill="#f0d27b" opacity="0.6"/>
  <path d="M760 870 q-30 -80 20 -130" stroke="#f2e3bb" stroke-width="3" fill="none"/>
  <ellipse cx="790" cy="700" rx="20" ry="50" transform="rotate(30 790 700)" fill="#6d9475"/>
  ${sparkle(180, 360, 12, '#f8e7b6', 0.8)}
  ${sparkle(770, 470, 9, '#fff4d2', 0.7)}
`, { from: '#7c9e83', to: '#42654f', accent: '#fff2cc' });

assets['moon-projector'] = frame(`
  <circle cx="470" cy="440" r="320" fill="#f8e3a3" opacity="0.12" filter="url(#soft)"/>
  <g opacity="0.85">
    ${sparkle(220, 300, 12, '#f4dda2', 0.8)}
    ${sparkle(705, 245, 18, '#f4dda2', 0.9)}
    ${sparkle(745, 590, 10, '#f4dda2', 0.65)}
    ${sparkle(170, 610, 8, '#f4dda2', 0.6)}
    <circle cx="325" cy="200" r="4" fill="#f8e8bb" opacity="0.7"/>
    <circle cx="620" cy="370" r="3" fill="#f8e8bb" opacity="0.7"/>
    <circle cx="270" cy="430" r="3" fill="#f8e8bb" opacity="0.5"/>
  </g>
  <g filter="url(#shadow)">
    <ellipse cx="455" cy="910" rx="200" ry="32" fill="#070a17" opacity="0.65"/>
    <path d="M455 620 q-165 10 -165 140 q0 130 165 130 q165 0 165 -130 q0 -130 -165 -140z" fill="#f4dfaa"/>
    <path d="M470 650 q-110 0 -145 75 q80 20 160 -20 q70 -35 90 -60 q-50 -8 -105 5z" fill="#d8bd7d" opacity="0.55"/>
    <path d="M380 870 q-50 -20 -50 -65 q0 -60 55 -80" fill="none" stroke="#cfb478" stroke-width="8" opacity="0.35"/>
    <path d="M455 620 v-40" stroke="#cdb06f" stroke-width="8"/>
    <circle cx="455" cy="570" r="13" fill="#f8e7bd"/>
    <path d="M390 890 h130" stroke="#c9ab69" stroke-width="6" opacity="0.45"/>
  </g>
  <path d="M310 780 q50 -120 150 -160" fill="none" stroke="#f8e7bd" stroke-width="2" opacity="0.25"/>
  <path d="M580 760 q60 90 130 130" fill="none" stroke="#f8e7bd" stroke-width="2" opacity="0.2"/>
  <g fill="#f8e7bd" opacity="0.35">
    <circle cx="640" cy="800" r="12"/><circle cx="680" cy="830" r="6"/><circle cx="715" cy="790" r="4"/>
  </g>
`, { from: '#1e2746', to: '#0b0d1d', accent: '#f5dda0' });

/* ---------------- Clothing ---------------- */

assets['saffron-dress'] = frame(`
  <path d="M150 900 V400 Q150 210 450 210 Q750 210 750 400 V900" fill="#f0c8a8" opacity="0.16"/>
  <path d="M150 900 V400 Q150 210 450 210 Q750 210 750 400 V900" fill="none" stroke="#ffe0c1" stroke-opacity="0.3" stroke-width="2"/>
  <path d="M0 902 H900" stroke="#6e3325" stroke-width="2" opacity="0.35"/>
  <g filter="url(#shadow)">
    <path d="M450 290 v-64" stroke="#3f2b25" stroke-width="4"/>
    <path d="M400 206 q50 -50 100 0" fill="none" stroke="#3f2b25" stroke-width="4"/>
    <path d="M395 300 q-80 30 -95 120 l35 70 q30 20 55 15 l-20 300 q-35 80 80 80 q115 0 80 -80 l-20 -300 q25 5 55 -15 l35 -70 q-15 -90 -95 -120 q-30 55 -110 0z" fill="url(#dress)"/>
    <defs>
      <linearGradient id="dress" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#e9a36e"/>
        <stop offset="0.5" stop-color="#d67d4f"/>
        <stop offset="1" stop-color="#a94837"/>
      </linearGradient>
    </defs>
    <path d="M370 470 q80 55 160 0" fill="none" stroke="#f3c39a" stroke-width="6" opacity="0.5"/>
    <path d="M385 490 q-30 50 -15 100 l45 40 l-10 260" fill="none" stroke="#f3c39a" stroke-width="4" opacity="0.3"/>
    <path d="M515 490 q30 50 15 100 l-45 40 l10 260" fill="none" stroke="#6e2d25" stroke-width="4" opacity="0.25"/>
    <path d="M390 820 q65 45 120 0" fill="none" stroke="#f2c39f" stroke-width="3" opacity="0.5"/>
  </g>
  <g opacity="0.45">
    <path d="M190 760 q-60 -120 20 -210" fill="none" stroke="#ffe0c1" stroke-width="2"/>
    <ellipse cx="205" cy="530" rx="25" ry="50" transform="rotate(-25 205 530)" fill="#7d4c3a"/>
  </g>
  ${sparkle(700, 400, 10, '#ffe6c8', 0.75)}
  ${sparkle(230, 310, 8, '#ffe6c8', 0.6)}
`, { from: '#cf8b68', to: '#8c4634', accent: '#ffe9d2' });

assets['petal-dress'] = frame(`
  <circle cx="690" cy="260" r="210" fill="#ffe3dd" opacity="0.3" filter="url(#soft)"/>
  <path d="M0 900 H900" stroke="#9e5568" stroke-width="2" opacity="0.28"/>
  <g filter="url(#shadow)">
    <path d="M450 270 v-52" stroke="#5a3b42" stroke-width="4"/>
    <path d="M410 198 q40 -42 80 0" fill="none" stroke="#5a3b42" stroke-width="4"/>
    <path d="M390 300 q-90 25 -100 105 l45 55 q20 10 40 0 l-25 120 l-70 255 q-25 70 50 80 q120 20 240 0 q75 -10 50 -80 l-70 -255 l-25 -120 q20 10 40 0 l45 -55 q-10 -80 -100 -105 q-30 50 -120 0z" fill="url(#petal)"/>
    <defs>
      <linearGradient id="petal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f9c8d0"/>
        <stop offset="0.55" stop-color="#ee8fa4"/>
        <stop offset="1" stop-color="#c45a74"/>
      </linearGradient>
    </defs>
    <path d="M355 430 q95 70 190 0" fill="none" stroke="#ffdce2" stroke-width="7" opacity="0.7"/>
    <path d="M340 520 q110 50 220 0 M310 650 q140 60 280 0 M300 760 q150 50 300 0" fill="none" stroke="#ffd9df" stroke-width="3" opacity="0.35"/>
    <path d="M430 390 q20 50 -5 100" fill="none" stroke="#c65a75" stroke-width="4" opacity="0.4"/>
    <path d="M470 390 q-20 50 5 100" fill="none" stroke="#c65a75" stroke-width="4" opacity="0.4"/>
    <path d="M450 520 l-35 50 l35 30 l35 -30 z" fill="#ffd1da" opacity="0.8"/>
    <circle cx="450" cy="530" r="8" fill="#d16880"/>
  </g>
  <g fill="#ffe8e9" opacity="0.8">
    <circle cx="180" cy="380" r="6"/><circle cx="740" cy="610" r="8"/><circle cx="200" cy="700" r="4"/>
  </g>
  <g transform="translate(160 760) rotate(-18)">
    <path d="M0 0 q45 -45 90 0 q-45 55 -90 0z" fill="#f5b8c4" opacity="0.7"/>
    <path d="M45 0 q-5 40 10 70" stroke="#f5b8c4" stroke-width="3" fill="none" opacity="0.7"/>
  </g>
`, { from: '#f7dfe2', to: '#e6a3b0', accent: '#fff4ee' });

assets['cloud-cardigan'] = frame(`
  <circle cx="230" cy="300" r="210" fill="#fff8e4" opacity="0.36" filter="url(#soft)"/>
  <path d="M0 900 H900" stroke="#51788a" stroke-width="2" opacity="0.3"/>
  <g filter="url(#shadow)">
    <path d="M310 330 q40 -50 100 -50 h80 q60 0 100 50 l95 120 q30 40 -5 65 l-55 38 v255 q0 45 -45 45 h-290 q-45 0 -45 -45 v-255 l-55 -38 q-35 -25 -5 -65z" fill="#eef4f3"/>
    <path d="M450 300 v500" stroke="#c8d8d7" stroke-width="3" opacity="0.7"/>
    <path d="M330 378 q-30 60 15 90 v300 h-70 v-280 l-40 -28z" fill="#dfeceb"/>
    <path d="M570 378 q30 60 -15 90 v300 h70 v-280 l40 -28z" fill="#dfeceb"/>
    <path d="M300 420 q-25 30 -10 65 M600 420 q25 30 10 65" fill="none" stroke="#b7cecd" stroke-width="4" opacity="0.6"/>
    <circle cx="450" cy="410" r="8" fill="#d7b57a"/><circle cx="450" cy="470" r="8" fill="#d7b57a"/><circle cx="450" cy="530" r="8" fill="#d7b57a"/><circle cx="450" cy="590" r="8" fill="#d7b57a"/>
    <path d="M355 610 q-5 40 35 40 h40 l-5 50 h-100 v-70z" fill="#e3efee"/>
    <path d="M545 610 q5 40 -35 40 h-40 l5 50 h100 v-70z" fill="#e3efee"/>
    <path d="M360 805 q90 22 180 0" stroke="#c8d8d7" stroke-width="7" fill="none"/>
    <path d="M320 808 q-5 28 -25 38 M580 808 q5 28 25 38" stroke="#b7cecd" stroke-width="3" fill="none" opacity="0.5"/>
  </g>
  <g opacity="0.5" stroke="#fdf7e8" fill="none">
    <path d="M160 520 q60 -90 100 -40" stroke-width="3"/>
    <path d="M720 360 q40 80 -10 130" stroke-width="2"/>
  </g>
  ${sparkle(740, 270, 10, '#fff9e8', 0.75)}
`, { from: '#a9c9d1', to: '#6e9dad', accent: '#fff9e8' });

assets['mini-jacket'] = frame(`
  <circle cx="670" cy="260" r="200" fill="#f8e6bd" opacity="0.3" filter="url(#soft)"/>
  <path d="M0 900 H900" stroke="#3f4f38" stroke-width="2" opacity="0.3"/>
  <g filter="url(#shadow)">
    <path d="M290 360 q30 -100 160 -100 q130 0 160 100 l55 130 -30 45 v280 q0 45 -45 45 h-280 q-45 0 -45 -45 v-280 l-30 -45z" fill="#7b8a63"/>
    <path d="M450 280 v520" stroke="#5e6d4b" stroke-width="4"/>
    <path d="M340 330 q55 -40 110 -35 v170 l-80 -35 q30 -55 -30 -100z" fill="#8f9c77"/>
    <path d="M560 330 q-55 -40 -110 -35 v170 l80 -35 q-30 -55 30 -100z" fill="#8f9c77"/>
    <path d="M450 300 v520" stroke="#d7c89e" stroke-width="8" opacity="0.8"/>
    <path d="M333 570 q-10 50 30 50 h55 l-10 60 h-80z" fill="#6d7b56"/>
    <path d="M567 570 q10 50 -30 50 h-55 l10 60 h80z" fill="#6d7b56"/>
    <path d="M350 830 q100 30 200 0" stroke="#5b6b49" stroke-width="3" opacity="0.5"/>
    <path d="M450 300 q-20 30 0 55 M450 390 q-20 30 0 55 M450 480 q-20 30 0 55" fill="none" stroke="#4e5c3c" stroke-width="3"/>
    <circle cx="470" cy="450" r="6" fill="#c8b377"/>
  </g>
  <g opacity="0.6" fill="#f3e3b6">
    <path d="M200 700 q40 -50 80 -10 q-40 30 -80 10z"/>
    <path d="M720 760 q30 -60 70 -30 q-30 40 -70 30z"/>
  </g>
  ${sparkle(700, 420, 8, '#f7e8c3', 0.7)}
`, { from: '#c4c9a7', to: '#88906d', accent: '#fff5d9' });

assets['linen-set'] = frame(`
  <path d="M140 900 V360 Q140 190 450 190 Q760 190 760 360 V900" fill="#f6e6cc" opacity="0.3"/>
  <path d="M140 900 V360 Q140 190 450 190 Q760 190 760 360 V900" fill="none" stroke="#fff1d9" stroke-opacity="0.4" stroke-width="2"/>
  <path d="M0 902 H900" stroke="#7b5b3c" stroke-width="2" opacity="0.35"/>
  <g filter="url(#shadow)">
    <path d="M290 290 h190 v-50" stroke="#4a3a2d" stroke-width="4" fill="none"/>
    <path d="M260 380 q0 -70 65 -70 h120 q65 0 65 70 l-20 250 q-10 35 -50 35 h-110 q-40 0 -50 -35z" fill="#f4e4cb"/>
    <path d="M300 315 q30 -20 60 0 l-15 85 q-20 15 -35 0z" fill="#e8d3b4"/>
    <path d="M410 315 q30 -20 60 0 l-10 85 q-20 15 -35 0z" fill="#e8d3b4"/>
    <path d="M330 470 q50 20 100 0" stroke="#d6bd9a" stroke-width="3" fill="none"/>
    <path d="M335 680 h190 v150 q0 40 -40 40 h-110 q-40 0 -40 -40z" fill="#e7d0af"/>
    <path d="M430 680 v190" stroke="#d2b791" stroke-width="3" opacity="0.5"/>
    <path d="M335 720 h190" stroke="#fff5e1" stroke-width="4" opacity="0.6"/>
  </g>
  <g filter="url(#shadow)">
    <path d="M640 300 q-40 20 -80 0 v-40 q40 20 80 0z" fill="#c9a877"/>
    <path d="M620 280 q10 -50 50 -70" fill="none" stroke="#4c3a2a" stroke-width="3"/>
    <ellipse cx="670" cy="210" rx="22" ry="50" transform="rotate(25 670 210)" fill="#7f916f"/>
  </g>
  <path d="M180 700 q-30 -80 15 -150" stroke="#fff1d9" stroke-width="2" fill="none" opacity="0.45"/>
  ${sparkle(720, 820, 9, '#fff2d8', 0.6)}
`, { from: '#d8bb94', to: '#aa815a', accent: '#fff3dd' });

/* ---------------- Fancy jewellery ---------------- */

assets['pearl-drops'] = frame(`
  <circle cx="450" cy="500" r="310" fill="#ffe2d8" opacity="0.25" filter="url(#soft)"/>
  <path d="M0 900 H900" stroke="#8f3f46" stroke-width="2" opacity="0.25"/>
  <g filter="url(#shadow)">
    <path d="M330 290 q0 -50 50 -50 q50 0 50 50 q0 40 -30 60" fill="none" stroke="#c6954b" stroke-width="12"/>
    <path d="M396 350 q0 90 -36 150 q-20 35 10 60" fill="none" stroke="#d8ad65" stroke-width="4"/>
    <ellipse cx="372" cy="590" rx="40" ry="54" fill="#f4e7d8"/>
    <ellipse cx="360" cy="572" rx="10" ry="16" fill="#fffaf0" opacity="0.8"/>
    <path d="M520 290 q0 -50 50 -50 q50 0 50 50 q0 40 -30 60" fill="none" stroke="#c6954b" stroke-width="12"/>
    <path d="M586 350 q0 90 -36 150 q-20 35 10 60" fill="none" stroke="#d8ad65" stroke-width="4"/>
    <ellipse cx="562" cy="590" rx="40" ry="54" fill="#f4e7d8"/>
    <ellipse cx="550" cy="572" rx="10" ry="16" fill="#fffaf0" opacity="0.8"/>
    <circle cx="380" cy="270" r="6" fill="#f5d28d"/>
    <circle cx="570" cy="270" r="6" fill="#f5d28d"/>
  </g>
  <g opacity="0.55" fill="none" stroke="#b77a5b">
    <path d="M180 680 q50 -90 140 -70" stroke-width="2"/>
    <path d="M700 330 q40 80 0 150" stroke-width="2"/>
  </g>
  ${sparkle(700, 720, 16, '#fff6dd', 0.9)}
  ${sparkle(210, 410, 9, '#fff6dd', 0.7)}
  ${sparkle(680, 210, 8, '#fff6dd', 0.6)}
`, { from: '#eab7b3', to: '#c87878', accent: '#fff9e8' });

assets['aurora-necklace'] = frame(`
  <defs>
    <linearGradient id="aurora" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f3d7ff"/>
      <stop offset="0.45" stop-color="#a9c7f5"/>
      <stop offset="1" stop-color="#7fd7c7"/>
    </linearGradient>
    <radialGradient id="crystal" cx="35%" cy="28%" r="75%">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="0.35" stop-color="#e3d3ff"/>
      <stop offset="1" stop-color="#8d9fe3"/>
    </radialGradient>
  </defs>
  <circle cx="450" cy="460" r="330" fill="#bca9e5" opacity="0.2" filter="url(#soft)"/>
  <g filter="url(#shadow)">
    <path d="M250 300 q200 330 400 0" fill="none" stroke="#d6b87b" stroke-width="4"/>
    <path d="M275 315 q175 285 350 0" fill="none" stroke="#efdcae" stroke-width="2" opacity="0.7"/>
    <path d="M448 595 l-44 48 l46 118 l46 -118z" fill="url(#crystal)" stroke="#f7ecff" stroke-width="2"/>
    <path d="M404 643 h92 M450 600 v150" stroke="#ffffff" stroke-width="2" opacity="0.55"/>
    <path d="M450 595 q-20 -28 0 -45 q20 17 0 45z" fill="#e7d29a"/>
    <circle cx="450" cy="590" r="7" fill="#f0d38e"/>
    <circle cx="320" cy="390" r="4" fill="#e7d29a"/>
    <circle cx="580" cy="390" r="4" fill="#e7d29a"/>
  </g>
  <g opacity="0.8">
    ${sparkle(300, 250, 12, '#f5e6c5', 0.8)}
    ${sparkle(650, 300, 16, '#f5e6c5', 0.75)}
    ${sparkle(690, 600, 9, '#f5e6c5', 0.6)}
    <circle cx="210" cy="480" r="5" fill="#f5e6c5" opacity="0.6"/>
  </g>
  <path d="M120 780 q100 -80 190 -20" stroke="#d9c9ef" stroke-width="2" fill="none" opacity="0.4"/>
`, { from: '#6d629b', to: '#34304f', accent: '#f3e7ff' });

assets['gold-bloom-ring'] = frame(`
  <circle cx="450" cy="500" r="300" fill="#ffe5b8" opacity="0.3" filter="url(#soft)"/>
  <g filter="url(#shadow)">
    <circle cx="450" cy="640" r="170" fill="none" stroke="#c89a4d" stroke-width="26"/>
    <circle cx="450" cy="640" r="170" fill="none" stroke="#f5dd9c" stroke-width="8" opacity="0.8"/>
    <circle cx="450" cy="470" r="52" fill="#e9c46a"/>
    <g fill="#f7e6af" stroke="#c39b52" stroke-width="3">
      <ellipse cx="450" cy="385" rx="42" ry="62"/>
      <ellipse cx="535" cy="440" rx="42" ry="62" transform="rotate(50 535 440)"/>
      <ellipse cx="365" cy="440" rx="42" ry="62" transform="rotate(-50 365 440)"/>
      <ellipse cx="520" cy="540" rx="42" ry="62" transform="rotate(115 520 540)"/>
      <ellipse cx="380" cy="540" rx="42" ry="62" transform="rotate(-115 380 540)"/>
    </g>
    <circle cx="450" cy="470" r="25" fill="#f9edc6"/>
    <circle cx="442" cy="462" r="8" fill="#fffdf0"/>
  </g>
  <g opacity="0.5">
    <path d="M180 760 q40 -100 100 -130" stroke="#fff3d2" stroke-width="2" fill="none"/>
    <path d="M700 330 q60 80 20 170" stroke="#fff3d2" stroke-width="2" fill="none"/>
  </g>
  ${sparkle(710, 720, 15, '#fff7e0', 0.9)}
  ${sparkle(220, 300, 10, '#fff7e0', 0.75)}
`, { from: '#dfb97b', to: '#a6753c', accent: '#fff7df' });

assets['celeste-bracelet'] = frame(`
  <circle cx="450" cy="500" r="300" fill="#bfe7ea" opacity="0.3" filter="url(#soft)"/>
  <g filter="url(#shadow)">
    <circle cx="450" cy="580" r="200" fill="none" stroke="#e4c57d" stroke-width="5" stroke-dasharray="2 2"/>
    <path d="M290 470 q160 270 320 0" fill="none" stroke="#c79652" stroke-width="8"/>
    <g>
      <circle cx="320" cy="500" r="24" fill="#81bfc7"/>
      <circle cx="354" cy="560" r="22" fill="#e8d3a0"/>
      <circle cx="396" cy="610" r="27" fill="#6da4bb"/>
      <circle cx="448" cy="640" r="24" fill="#f3e3b6"/>
      <circle cx="502" cy="628" r="28" fill="#82c4c0"/>
      <circle cx="552" cy="590" r="22" fill="#d9bc79"/>
      <circle cx="585" cy="538" r="24" fill="#7fb1cf"/>
      <circle cx="320" cy="500" r="10" fill="#dff5f4" opacity="0.76"/>
      <circle cx="396" cy="610" r="10" fill="#dff5f4" opacity="0.7"/>
      <circle cx="502" cy="628" r="10" fill="#dff5f4" opacity="0.7"/>
    </g>
    <path d="M450 660 q-18 30 0 48 q18 -18 0 -48z" fill="#efd48d" stroke="#c79b54" stroke-width="2"/>
    <circle cx="450" cy="666" r="5" fill="#f8edc9"/>
  </g>
  <g opacity="0.7" fill="#f5fbfa">
    <circle cx="200" cy="380" r="6"/><circle cx="710" cy="350" r="4"/><circle cx="730" cy="700" r="7"/>
  </g>
  <path d="M150 730 q80 -90 150 -80" stroke="#dcf1ef" stroke-width="2" fill="none" opacity="0.5"/>
`, { from: '#7fbac2', to: '#3e7681', accent: '#efffff' });

assets['starburst-pins'] = frame(`
  <circle cx="650" cy="330" r="210" fill="#ffe3c1" opacity="0.35" filter="url(#soft)"/>
  <g filter="url(#shadow)">
    <g transform="rotate(-28 420 540)">
      <rect x="410" y="410" width="10" height="430" rx="5" fill="#d1a85c"/>
      <path d="M415 410 l-8 -30 h16 z" fill="#f6e1a4"/>
      <path d="M415 340 l16 38 l42 8 l-30 30 l8 42 l-36 -20 l-36 20 l8 -42 l-30 -30 l42 -8z" fill="#f6d882" stroke="#c69649" stroke-width="2"/>
      <circle cx="415" cy="390" r="8" fill="#fff4ce"/>
    </g>
    <g transform="rotate(-6 500 520)">
      <rect x="495" y="350" width="10" height="470" rx="5" fill="#c99e54"/>
      <path d="M500 350 l-8 -30 h16 z" fill="#f6e1a4"/>
      <path d="M500 280 l17 40 l44 8 l-32 32 l8 44 l-37 -21 l-37 21 l8 -44 l-32 -32 l44 -8z" fill="#f8e4ad" stroke="#c69649" stroke-width="2"/>
      <circle cx="500" cy="332" r="8" fill="#fffaf0"/>
    </g>
    <g transform="rotate(18 585 540)">
      <rect x="580" y="420" width="10" height="410" rx="5" fill="#d1a85c"/>
      <path d="M585 420 l-8 -30 h16 z" fill="#f6e1a4"/>
      <path d="M585 350 l15 36 l40 7 l-29 29 l7 40 l-33 -19 l-33 19 l7 -40 l-29 -29 l40 -7z" fill="#f3cd78" stroke="#c09045" stroke-width="2"/>
      <circle cx="585" cy="397" r="7" fill="#fff8e4"/>
    </g>
    <g transform="rotate(36 665 550)">
      <rect x="660" y="450" width="9" height="370" rx="4.5" fill="#c69a51"/>
      <path d="M664 450 l-7 -26 h14 z" fill="#f6e1a4"/>
      <path d="M664 392 l13 31 l35 6 l-25 25 l6 35 l-29 -17 l-29 17 l6 -35 l-25 -25 l35 -6z" fill="#f5d996" stroke="#bd8e45" stroke-width="2"/>
    </g>
  </g>
  <g opacity="0.75">
    ${sparkle(230, 620, 11, '#fff2d6', 0.8)}
    ${sparkle(730, 540, 9, '#fff2d6', 0.7)}
  </g>
  <path d="M130 850 q100 -60 190 -20" stroke="#f6dfc2" stroke-width="2" fill="none" opacity="0.45"/>
`, { from: '#edbc9b', to: '#c57d68', accent: '#fff8ea' });

for (const [name, svg] of Object.entries(assets)) {
  fs.writeFileSync(path.join(ROOT, 'products', `${name}.svg`), svg, 'utf8');
}

/* ---------------- Editorial ---------------- */

const hero = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1500" role="img">
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f6d9c6"/><stop offset="0.5" stop-color="#edb8a5"/><stop offset="1" stop-color="#d88676"/>
    </linearGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b96757"/><stop offset="1" stop-color="#8b4037"/></linearGradient>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.78" numOctaves="4" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
    <filter id="shadow"><feDropShadow dx="0" dy="24" stdDeviation="26" flood-color="#4f251f" flood-opacity="0.3"/></filter>
    <filter id="soft"><feGaussianBlur stdDeviation="38"/></filter>
    <pattern id="check" width="54" height="54" patternUnits="userSpaceOnUse"><rect width="54" height="54" fill="#f8dfc8"/><rect width="27" height="27" fill="#efc7ae"/><rect x="27" y="27" width="27" height="27" fill="#efc7ae"/></pattern>
  </defs>
  <rect width="1200" height="1500" fill="url(#wall)"/>
  <rect y="1080" width="1200" height="420" fill="url(#floor)"/>
  <circle cx="950" cy="260" r="340" fill="#ffe6ae" opacity="0.3" filter="url(#soft)"/>
  <path d="M0 1080 H1200" stroke="#702f28" stroke-width="5" opacity="0.4"/>
  <path d="M90 130 h420 v600 h-420z" fill="#f9ead8" opacity="0.22"/>
  <path d="M90 130 h420 v600 h-420z" fill="none" stroke="#fff3df" stroke-opacity="0.28" stroke-width="2"/>
  <g opacity="0.32" fill="#fff2dc">
    <circle cx="190" cy="260" r="34"/><circle cx="980" cy="640" r="20"/><circle cx="1040" cy="330" r="9"/>
  </g>

  <!-- shelf / ledge -->
  <g filter="url(#shadow)">
    <rect x="620" y="440" width="480" height="28" rx="8" fill="#7b4033"/>
    <rect x="650" y="200" width="420" height="18" rx="6" fill="#7b4033"/>
    <rect x="670" y="180" width="34" height="60" rx="8" fill="#f8e5ca"/>
    <rect x="718" y="160" width="30" height="80" rx="8" fill="#e9b7a2"/>
    <rect x="760" y="185" width="38" height="55" rx="8" fill="#f0c961"/>
    <path d="M820 240 q0 -80 60 -80 q60 0 60 80" fill="#c7d8bd"/>
    <ellipse cx="880" cy="240" rx="60" ry="12" fill="#8da38a"/>
  </g>

  <!-- bunny plush on floor -->
  <g filter="url(#shadow)">
    <ellipse cx="300" cy="1080" rx="230" ry="40" fill="#632f28" opacity="0.3"/>
    <ellipse cx="300" cy="900" rx="150" ry="142" fill="#fbf0df"/>
    <ellipse cx="212" cy="760" rx="44" ry="135" transform="rotate(-12 212 760)" fill="#fbf0df"/>
    <ellipse cx="388" cy="760" rx="44" ry="135" transform="rotate(12 388 760)" fill="#fbf0df"/>
    <ellipse cx="212" cy="760" rx="20" ry="102" transform="rotate(-12 212 760)" fill="#edc1b7"/>
    <ellipse cx="388" cy="760" rx="20" ry="102" transform="rotate(12 388 760)" fill="#edc1b7"/>
    <ellipse cx="252" cy="885" rx="16" ry="20" fill="#322822"/>
    <ellipse cx="348" cy="885" rx="16" ry="20" fill="#322822"/>
    <circle cx="257" cy="879" r="5" fill="#fff"/><circle cx="353" cy="879" r="5" fill="#fff"/>
    <ellipse cx="300" cy="940" rx="18" ry="12" fill="#df8b83"/>
    <path d="M305 958 q-12 15 -28 7 M305 958 q12 15 28 7" stroke="#5b3f35" stroke-width="3" fill="none" stroke-linecap="round"/>
    <ellipse cx="220" cy="930" rx="30" ry="44" fill="#fbf0df"/>
    <ellipse cx="380" cy="930" rx="30" ry="44" fill="#fbf0df"/>
    <path d="M265 1015 q35 18 70 0" stroke="#e3c4b0" stroke-width="4" fill="none" opacity="0.6"/>
  </g>

  <!-- dress on stand -->
  <g filter="url(#shadow)">
    <path d="M600 470 v430" stroke="#5b352b" stroke-width="7"/>
    <path d="M540 470 q60 -50 120 0" fill="none" stroke="#5b352b" stroke-width="6"/>
    <path d="M540 540 q-40 20 -55 80 l25 40 q20 12 40 8 l-20 205 q-20 60 70 60 q90 0 70 -60 l-20 -205 q20 4 40 -8 l25 -40 q-15 -60 -55 -80 q-30 35 -60 0z" fill="#efc982"/>
    <path d="M520 610 q80 45 160 0" fill="none" stroke="#fff0c9" stroke-width="4" opacity="0.7"/>
    <path d="M500 760 q100 40 200 0 M495 850 q105 35 210 0" fill="none" stroke="#b88c43" stroke-width="2" opacity="0.45"/>
    <path d="M540 540 q-20 40 -10 90" fill="none" stroke="#fff0c9" stroke-width="3" opacity="0.5"/>
  </g>

  <!-- jewellery box / pearls -->
  <g filter="url(#shadow)">
    <rect x="760" y="880" width="300" height="180" rx="22" fill="#b85f5a"/>
    <rect x="760" y="850" width="300" height="60" rx="20" fill="#d67b71"/>
    <path d="M760 910 h300" stroke="#8e433f" stroke-width="4"/>
    <circle cx="910" cy="900" r="10" fill="#f2cf85"/>
    <path d="M820 840 q90 -100 180 0" fill="none" stroke="#f7e4c7" stroke-width="5"/>
    <circle cx="850" cy="780" r="17" fill="#f9ecd6"/>
    <circle cx="910" cy="744" r="17" fill="#f9ecd6"/>
    <circle cx="970" cy="780" r="17" fill="#f9ecd6"/>
    <path d="M910 850 q0 -30 0 -55" stroke="#c49b58" stroke-width="4"/>
    <path d="M910 850 l-28 54 l28 62 l28 -62z" fill="#bfe1e8" stroke="#eefcff" stroke-width="2"/>
  </g>

  <!-- foreground blocks -->
  <g filter="url(#shadow)">
    <rect x="120" y="1140" width="150" height="120" rx="16" fill="#f0c75d"/>
    <rect x="190" y="1020" width="120" height="120" rx="16" fill="#7eb7b2"/>
    <circle cx="250" cy="1000" r="44" fill="#d78b9a"/>
    <path d="M120 1140 h150" stroke="#c39a3b" stroke-width="5" opacity="0.5"/>
  </g>

  <!-- sparkles -->
  <g fill="#fff4d5">
    <path d="M1060 520 l8 22 22 8 -22 8 -8 22 -8 -22 -22 -8 22 -8z" opacity="0.8"/>
    <path d="M720 120 l6 16 16 6 -16 6 -6 16 -6 -16 -16 -6 16 -6z" opacity="0.6"/>
  </g>
  <rect width="1200" height="1500" filter="url(#grain)" opacity="0.09" style="mix-blend-mode:multiply"/>
  <rect x="20" y="20" width="1160" height="1460" fill="none" stroke="#fff2dc" stroke-opacity="0.2"/>
</svg>`;

const story = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1250" role="img">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dba891"/><stop offset="1" stop-color="#9e6555"/></linearGradient>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2dbc7"/><stop offset="1" stop-color="#d8b49a"/></linearGradient>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="4" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
    <filter id="shadow"><feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#4b2e24" flood-opacity="0.28"/></filter>
  </defs>
  <rect width="1000" height="1250" fill="url(#wall)"/>
  <rect y="930" width="1000" height="320" fill="url(#bg)"/>
  <rect x="60" y="270" width="880" height="28" rx="8" fill="#754537" filter="url(#shadow)"/>
  <rect x="60" y="590" width="880" height="24" rx="7" fill="#754537" filter="url(#shadow)"/>
  <rect x="60" y="880" width="880" height="24" rx="7" fill="#754537" filter="url(#shadow)"/>

  <!-- folded clothes -->
  <g filter="url(#shadow)">
    <rect x="120" y="460" width="210" height="110" rx="12" fill="#f4dfc6"/>
    <rect x="135" y="430" width="180" height="60" rx="10" fill="#e8b7a9"/>
    <rect x="150" y="410" width="150" height="40" rx="8" fill="#f1c861"/>
    <path d="M145 472 q75 24 160 0 M145 498 q75 20 160 0" stroke="#cfa985" stroke-width="2" opacity="0.45"/>
  </g>
  <g filter="url(#shadow)">
    <rect x="380" y="450" width="190" height="120" rx="14" fill="#b7d5c2"/>
    <rect x="395" y="420" width="160" height="60" rx="10" fill="#e6eddc"/>
    <rect x="410" y="400" width="130" height="40" rx="8" fill="#e59c8a"/>
  </g>
  <g filter="url(#shadow)">
    <rect x="620" y="455" width="230" height="112" rx="12" fill="#e7c8b1"/>
    <rect x="640" y="425" width="190" height="55" rx="9" fill="#f1d9ba"/>
    <path d="M640 476 q95 22 190 0 M640 502 q95 18 190 0" stroke="#b78b6c" stroke-width="2" opacity="0.4"/>
  </g>

  <!-- toys on middle shelf -->
  <g filter="url(#shadow)">
    <path d="M150 580 q-10 -100 70 -120 q80 20 70 120z" fill="#e4a29a"/>
    <circle cx="220" cy="480" r="40" fill="#f8e4cf"/>
    <path d="M200 450 q-20 -60 15 -75 q25 35 20 80" fill="#f8e4cf"/>
    <path d="M240 450 q20 -60 -15 -75 q-25 35 -20 80" fill="#f8e4cf"/>
    <circle cx="208" cy="480" r="5" fill="#3c2a25"/><circle cx="232" cy="480" r="5" fill="#3c2a25"/>
    <path d="M220 492 q-8 8 -16 0 M220 492 q8 8 16 0" stroke="#7d4e46" stroke-width="2" fill="none"/>
  </g>
  <g filter="url(#shadow)">
    <path d="M370 580 q0 -80 90 -80 q90 0 90 80z" fill="#e8bc5d"/>
    <path d="M400 580 q0 -55 60 -55 q60 0 60 55z" fill="#88b7b1"/>
    <path d="M430 580 q0 -32 30 -32 q30 0 30 32z" fill="#d57d72"/>
    <rect x="360" y="570" width="200" height="18" rx="9" fill="#c69a4b"/>
  </g>
  <g filter="url(#shadow)">
    <rect x="670" y="480" width="110" height="100" rx="12" fill="#8bb9c7"/>
    <rect x="790" y="510" width="80" height="70" rx="10" fill="#efc96e"/>
    <circle cx="725" cy="470" r="24" fill="#d98b82"/>
    <path d="M725 470 l40 -15" stroke="#5b3d36" stroke-width="3"/>
  </g>

  <!-- jewellery stands -->
  <g filter="url(#shadow)">
    <path d="M170 880 q0 -140 130 -140 q130 0 130 140" fill="none" stroke="#cba15d" stroke-width="5"/>
    <circle cx="300" cy="760" r="16" fill="#f8ecd9"/>
    <circle cx="235" cy="785" r="13" fill="#f8ecd9"/>
    <circle cx="365" cy="785" r="13" fill="#f8ecd9"/>
    <path d="M300 800 l-34 55 l34 70 l34 -70z" fill="#b6d8e2" stroke="#eefcff" stroke-width="2"/>
    <circle cx="300" cy="880" r="8" fill="#9cbc74"/>
  </g>
  <g filter="url(#shadow)">
    <rect x="620" y="760" width="180" height="120" rx="14" fill="#d8b08a"/>
    <rect x="620" y="742" width="180" height="35" rx="12" fill="#edcfa9"/>
    <circle cx="710" cy="742" r="10" fill="#f2cf84"/>
    <path d="M650 820 q60 -50 120 0" fill="none" stroke="#f8e7d0" stroke-width="4"/>
    <circle cx="680" cy="805" r="12" fill="#f9ecd8"/>
    <circle cx="710" cy="792" r="12" fill="#f9ecd8"/>
    <circle cx="740" cy="805" r="12" fill="#f9ecd8"/>
  </g>

  <!-- plant -->
  <g filter="url(#shadow)">
    <path d="M790 880 q-20 -160 90 -240" fill="none" stroke="#5d6c4f" stroke-width="5"/>
    <ellipse cx="830" cy="720" rx="55" ry="20" transform="rotate(-35 830 720)" fill="#74856a"/>
    <ellipse cx="900" cy="790" rx="48" ry="18" transform="rotate(22 900 790)" fill="#617458"/>
    <ellipse cx="870" cy="860" rx="40" ry="15" transform="rotate(-18 870 860)" fill="#81927a"/>
  </g>

  <rect width="1000" height="1250" filter="url(#grain)" opacity="0.1" style="mix-blend-mode:multiply"/>
</svg>`;

const bannerToys = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 760" role="img">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6d28d"/><stop offset="1" stop-color="#e89479"/></linearGradient>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="4" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
    <filter id="shadow"><feDropShadow dx="0" dy="20" stdDeviation="22" flood-color="#6b362b" flood-opacity="0.3"/></filter>
    <filter id="soft"><feGaussianBlur stdDeviation="34"/></filter>
  </defs>
  <rect width="1600" height="760" fill="url(#bg)"/>
  <circle cx="1260" cy="300" r="300" fill="#fff2c8" opacity="0.3" filter="url(#soft)"/>
  <path d="M0 700 Q800 600 1600 720 V760 H0Z" fill="#c96655" opacity="0.32"/>
  <g filter="url(#shadow)">
    <path d="M1120 680 Q1120 340 1330 340 Q1540 340 1540 680Z" fill="#e46755"/>
    <path d="M1165 680 Q1165 400 1330 400 Q1495 400 1495 680Z" fill="#f19d67"/>
    <path d="M1210 680 Q1210 460 1330 460 Q1450 460 1450 680Z" fill="#f4ca63"/>
    <path d="M1255 680 Q1255 530 1330 530 Q1405 530 1405 680Z" fill="#8dbba6"/>
    <path d="M1290 680 Q1290 580 1330 580 Q1370 580 1370 680Z" fill="#8fbdd6"/>
    <rect x="1080" y="666" width="500" height="34" rx="17" fill="#f7e3be"/>
  </g>
  <g filter="url(#shadow)">
    <ellipse cx="430" cy="680" rx="220" ry="28" fill="#7b4032" opacity="0.25"/>
    <ellipse cx="430" cy="560" rx="130" ry="125" fill="#fbefdc"/>
    <ellipse cx="348" cy="430" rx="38" ry="120" transform="rotate(-12 348 430)" fill="#fbefdc"/>
    <ellipse cx="512" cy="430" rx="38" ry="120" transform="rotate(12 512 430)" fill="#fbefdc"/>
    <ellipse cx="348" cy="430" rx="17" ry="90" transform="rotate(-12 348 430)" fill="#edc3b8"/>
    <ellipse cx="512" cy="430" rx="17" ry="90" transform="rotate(12 512 430)" fill="#edc3b8"/>
    <circle cx="390" cy="548" r="14" fill="#332722"/><circle cx="470" cy="548" r="14" fill="#332722"/>
    <ellipse cx="430" cy="595" rx="16" ry="11" fill="#df8b82"/>
    <path d="M430 610 q-12 13 -26 5 M430 610 q12 13 26 5" stroke="#5b3d34" stroke-width="3" fill="none"/>
  </g>
  <g filter="url(#shadow)">
    <rect x="780" y="540" width="130" height="110" rx="16" fill="#f0c65f"/>
    <rect x="840" y="440" width="110" height="110" rx="16" fill="#86b7b1"/>
    <circle cx="895" cy="420" r="42" fill="#d38c99"/>
    <path d="M780 540 h130" stroke="#c39a40" stroke-width="5" opacity="0.5"/>
  </g>
  <g fill="#fff5d9">
    <path d="M230 200 l9 24 24 9 -24 9 -9 24 -9 -24 -24 -9 24 -9z" opacity="0.85"/>
    <path d="M1000 220 l6 16 16 6 -16 6 -6 16 -6 -16 -16 -6 16 -6z" opacity="0.65"/>
  </g>
  <rect width="1600" height="760" filter="url(#grain)" opacity="0.1" style="mix-blend-mode:multiply"/>
</svg>`;

const bannerJewellery = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 760" role="img">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c7198"/><stop offset="1" stop-color="#3b354f"/></linearGradient>
    <linearGradient id="velvet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d6e8b"/><stop offset="1" stop-color="#46344c"/></linearGradient>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="4" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
    <filter id="shadow"><feDropShadow dx="0" dy="20" stdDeviation="22" flood-color="#1d1825" flood-opacity="0.4"/></filter>
    <filter id="soft"><feGaussianBlur stdDeviation="38"/></filter>
  </defs>
  <rect width="1600" height="760" fill="url(#bg)"/>
  <circle cx="900" cy="320" r="340" fill="#d7c4f0" opacity="0.18" filter="url(#soft)"/>
  <path d="M0 690 Q800 620 1600 700 V760 H0Z" fill="url(#velvet)"/>
  <path d="M0 690 Q800 620 1600 700" stroke="#d9c0e6" stroke-width="2" opacity="0.25" fill="none"/>
  <g filter="url(#shadow)">
    <circle cx="1080" cy="520" r="190" fill="none" stroke="#d8b878" stroke-width="6"/>
    <path d="M900 440 q180 260 360 0" fill="none" stroke="#e8d3a2" stroke-width="4"/>
    <path d="M1075 620 l-50 70 l55 90 l55 -90z" fill="#c7b4ea" stroke="#f0e6ff" stroke-width="2"/>
    <path d="M1025 690 h100 M1080 625 v150" stroke="#fff" stroke-width="2" opacity="0.5"/>
    <circle cx="1080" cy="610" r="9" fill="#e8cd91"/>
  </g>
  <g filter="url(#shadow)">
    <path d="M380 330 q0 -60 50 -60 q50 0 50 60 q0 45 -30 65" fill="none" stroke="#d4b271" stroke-width="10"/>
    <path d="M430 390 q0 80 -35 140 q-20 35 10 55" fill="none" stroke="#e0bd7d" stroke-width="3"/>
    <ellipse cx="405" cy="620" rx="34" ry="47" fill="#f5e9d8"/>
    <ellipse cx="395" cy="604" rx="8" ry="13" fill="#fff"/>
    <path d="M640 320 q0 -60 50 -60 q50 0 50 60 q0 45 -30 65" fill="none" stroke="#d4b271" stroke-width="10"/>
    <path d="M690 380 q0 80 -35 140 q-20 35 10 55" fill="none" stroke="#e0bd7d" stroke-width="3"/>
    <ellipse cx="665" cy="610" rx="34" ry="47" fill="#f5e9d8"/>
    <ellipse cx="655" cy="594" rx="8" ry="13" fill="#fff"/>
  </g>
  <g opacity="0.8" fill="#f4e6c8">
    ${sparkle(760, 200, 14, '#f4e6c8', 0.8)}
    ${sparkle(1280, 220, 10, '#f4e6c8', 0.7)}
    ${sparkle(300, 500, 8, '#f4e6c8', 0.5)}
  </g>
  <rect width="1600" height="760" filter="url(#grain)" opacity="0.11" style="mix-blend-mode:multiply"/>
</svg>`;

const bannerClothing = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 760" role="img">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e7b1bb"/><stop offset="1" stop-color="#b36b86"/></linearGradient>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="4" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
    <filter id="shadow"><feDropShadow dx="0" dy="20" stdDeviation="22" flood-color="#5a2939" flood-opacity="0.3"/></filter>
    <filter id="soft"><feGaussianBlur stdDeviation="38"/></filter>
  </defs>
  <rect width="1600" height="760" fill="url(#bg)"/>
  <circle cx="1180" cy="300" r="330" fill="#f9dfe4" opacity="0.25" filter="url(#soft)"/>
  <path d="M0 700 H1600 V760 H0Z" fill="#8f4f68" opacity="0.35"/>
  <g filter="url(#shadow)">
    <path d="M1080 690 V350" stroke="#4f3034" stroke-width="6"/>
    <path d="M1000 350 q80 -60 160 0" fill="none" stroke="#4f3034" stroke-width="5"/>
    <path d="M1010 420 q-55 30 -75 105 l40 55 q25 12 50 5 l-30 230 q-20 55 85 55 q105 0 85 -55 l-30 -230 q25 7 50 -5 l40 -55 q-20 -75 -75 -105 q-40 45 -90 0z" fill="#f4d5d9"/>
    <path d="M980 520 q90 60 180 0" fill="none" stroke="#fff" stroke-width="5" opacity="0.55"/>
    <path d="M940 630 q130 60 260 0 M930 690 q140 50 280 0" fill="none" stroke="#fff" stroke-width="3" opacity="0.3"/>
  </g>
  <g filter="url(#shadow)">
    <rect x="300" y="400" width="300" height="290" rx="24" fill="#f1d1d7" opacity="0.9" transform="rotate(-6 450 545)"/>
    <path d="M340 460 q100 -60 200 0" fill="none" stroke="#c98696" stroke-width="5"/>
    <circle cx="440" cy="560" r="50" fill="#e7b1bb"/>
  </g>
  <g fill="#ffeef1" opacity="0.8">
    <circle cx="740" cy="220" r="10"/><circle cx="1410" cy="450" r="14"/><circle cx="200" cy="270" r="7"/>
  </g>
  <path d="M120 690 q200 -140 360 -40" stroke="#f8dde2" stroke-width="3" fill="none" opacity="0.4"/>
  <rect width="1600" height="760" filter="url(#grain)" opacity="0.1" style="mix-blend-mode:multiply"/>
</svg>`;

fs.writeFileSync(path.join(ROOT, 'editorial', 'hero.svg'), hero, 'utf8');
fs.writeFileSync(path.join(ROOT, 'editorial', 'story.svg'), story, 'utf8');
fs.writeFileSync(path.join(ROOT, 'editorial', 'banner-toys.svg'), bannerToys, 'utf8');
fs.writeFileSync(path.join(ROOT, 'editorial', 'banner-jewellery.svg'), bannerJewellery, 'utf8');
fs.writeFileSync(path.join(ROOT, 'editorial', 'banner-clothing.svg'), bannerClothing, 'utf8');

console.log(`Generated ${Object.keys(assets).length} product images and 5 editorial images.`);
