// Live SVG Garment Renderer — Editorial Atelier
// Architectural garment SVGs with recolorable parts (main fabric, accents, lining)
window.GarmentVisuals = (() => {
  const NS = 'http://www.w3.org/2000/svg';

  // Colorway palettes per garment type
  const PALETTES = {
    overcoat: [
      { main: '#141413', accent: '#6E6962', lining: '#EFECE6', label: 'Obsidian' },
      { main: '#C83E2B', accent: '#141413', lining: '#F7F5F0', label: 'Terracotta' },
      { main: '#2F6B3C', accent: '#141413', lining: '#EFECE6', label: 'Forest' },
      { main: '#D99B26', accent: '#141413', lining: '#F7F5F0', label: 'Gold' }
    ],
    tee: [
      { main: '#FFFFFF', accent: '#141413', lining: '#EFECE6', label: 'Gallery Ivory' },
      { main: '#141413', accent: '#FFFFFF', lining: '#EFECE6', label: 'Obsidian' },
      { main: '#C83E2B', accent: '#FFFFFF', lining: '#F7F5F0', label: 'Terracotta' },
      { main: '#6E6962', accent: '#FFFFFF', lining: '#EFECE6', label: 'Taupe' }
    ],
    trousers: [
      { main: '#141413', accent: '#6E6962', lining: '#EFECE6', label: 'Obsidian' },
      { main: '#6E6962', accent: '#141413', lining: '#EFECE6', label: 'Stone' },
      { main: '#2F6B3C', accent: '#141413', lining: '#EFECE6', label: 'Forest' },
      { main: '#C83E2B', accent: '#141413', lining: '#F7F5F0', label: 'Terracotta' }
    ],
    jacket: [
      { main: '#141413', accent: '#D99B26', lining: '#EFECE6', label: 'Obsidian / Gold' },
      { main: '#C83E2B', accent: '#141413', lining: '#F7F5F0', label: 'Terracotta' },
      { main: '#2F6B3C', accent: '#D99B26', lining: '#EFECE6', label: 'Forest / Gold' },
      { main: '#6E6962', accent: '#C83E2B', lining: '#EFECE6', label: 'Taupe / Terracotta' }
    ],
    knit: [
      { main: '#F7F5F0', accent: '#141413', lining: '#EFECE6', label: 'Ivory' },
      { main: '#141413', accent: '#F7F5F0', lining: '#EFECE6', label: 'Obsidian' },
      { main: '#6E6962', accent: '#141413', lining: '#EFECE6', label: 'Taupe' },
      { main: '#C83E2B', accent: '#FFFFFF', lining: '#F7F5F0', label: 'Terracotta' }
    ],
    tote: [
      { main: '#EFECE6', accent: '#141413', lining: '#F7F5F0', label: 'Stone' },
      { main: '#141413', accent: '#D99B26', lining: '#EFECE6', label: 'Obsidian / Gold' },
      { main: '#C83E2B', accent: '#FFFFFF', lining: '#F7F5F0', label: 'Terracotta' },
      { main: '#2F6B3C', accent: '#D99B26', lining: '#EFECE6', label: 'Forest / Gold' }
    ],
    boots: [
      { main: '#141413', accent: '#6E6962', lining: '#EFECE6', label: 'Obsidian' },
      { main: '#6E6962', accent: '#141413', lining: '#EFECE6', label: 'Taupe' },
      { main: '#C83E2B', accent: '#141413', lining: '#F7F5F0', label: 'Terracotta' },
      { main: '#2F6B3C', accent: '#141413', lining: '#EFECE6', label: 'Forest' }
    ],
    trench: [
      { main: '#6E6962', accent: '#141413', lining: '#EFECE6', label: 'Stone' },
      { main: '#141413', accent: '#C83E2B', lining: '#F7F5F0', label: 'Obsidian / Terracotta' },
      { main: '#C83E2B', accent: '#141413', lining: '#F7F5F0', label: 'Terracotta' },
      { main: '#2F6B3C', accent: '#D99B26', lining: '#EFECE6', label: 'Forest / Gold' }
    ]
  };

  // ---- Garment SVG generators ----
  function overcoat(main, accent, lining) {
    return `
      <svg viewBox="0 0 200 260" xmlns="${NS}">
        <defs>
          <linearGradient id="oc-drape" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="${main}" stop-opacity="1"/>
            <stop offset="50%" stop-color="${accent}" stop-opacity="0.15"/>
            <stop offset="100%" stop-color="${main}" stop-opacity="1"/>
          </linearGradient>
        </defs>
        <!-- Collar / lapels -->
        <path d="M 70 40 L 90 55 L 110 40 L 130 55 Z" fill="${accent}"/>
        <path d="M 60 55 Q 100 55 140 55 L 150 90 L 145 200 L 125 250 L 75 250 L 55 200 L 50 90 Z" fill="url(#oc-drape)" stroke="${accent}" stroke-width="1.5"/>
        <!-- Topstitching -->
        <line x1="65" y1="60" x2="135" y2="60" stroke="${accent}" stroke-width="1" opacity="0.5"/>
        <line x1="65" y1="100" x2="135" y2="100" stroke="${accent}" stroke-width="1" opacity="0.4"/>
        <line x1="65" y1="140" x2="135" y2="140" stroke="${accent}" stroke-width="1" opacity="0.4"/>
        <line x1="65" y1="180" x2="135" y2="180" stroke="${accent}" stroke-width="1" opacity="0.4"/>
        <!-- Lining hint at hem -->
        <path d="M 55 200 Q 100 205 145 200" fill="none" stroke="${lining}" stroke-width="2" opacity="0.6"/>
        <!-- Belt -->
        <rect x="85" y="115" width="30" height="6" fill="${accent}"/>
        <rect x="98" y="110" width="4" height="16" fill="${lining}"/>
      </svg>
    `;
  }

  function tee(main, accent, lining) {
    return `
      <svg viewBox="0 0 200 260" xmlns="${NS}">
        <defs>
          <radialGradient id="tee-shade" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stop-color="${main}" stop-opacity="1"/>
            <stop offset="100%" stop-color="${accent}" stop-opacity="0.25"/>
          </radialGradient>
        </defs>
        <!-- Body -->
        <path d="M 70 45 Q 100 45 130 45 L 140 90 L 135 200 L 115 240 L 85 240 L 65 200 L 60 90 Z" fill="url(#tee-shade)" stroke="${accent}" stroke-width="1.5"/>
        <!-- Neck rib -->
        <path d="M 80 50 Q 100 42 120 50 L 120 62 Q 100 55 80 62 Z" fill="${accent}"/>
        <!-- Sleeve -->
        <path d="M 60 90 Q 45 100 50 120 L 65 115 Z" fill="${main}" opacity="0.9"/>
        <path d="M 140 90 Q 155 100 150 120 L 135 115 Z" fill="${main}" opacity="0.9"/>
        <!-- Topstitching -->
        <line x1="70" y1="95" x2="130" y2="95" stroke="${accent}" stroke-width="1" opacity="0.5"/>
        <line x1="70" y1="200" x2="130" y2="200" stroke="${accent}" stroke-width="1" opacity="0.4"/>
        <line x1="70" y1="240" x2="130" y2="240" stroke="${accent}" stroke-width="1" opacity="0.4"/>
        <!-- Chest pocket -->
        <rect x="115" y="130" width="22" height="26" fill="${lining}" opacity="0.3" stroke="${accent}" stroke-width="1"/>
        <line x1="115" y1="130" x2="137" y2="130" stroke="${accent}" stroke-width="1" opacity="0.5"/>
      </svg>
    `;
  }

  function trousers(main, accent, lining) {
    return `
      <svg viewBox="0 0 200 260" xmlns="${NS}">
        <defs>
          <linearGradient id="tr-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="${main}" stop-opacity="1"/>
            <stop offset="50%" stop-color="${accent}" stop-opacity="0.12"/>
            <stop offset="100%" stop-color="${main}" stop-opacity="1"/>
          </linearGradient>
        </defs>
        <!-- Waistband -->
        <rect x="65" y="30" width="70" height="14" fill="${accent}"/>
        <rect x="90" y="34" width="20" height="6" fill="${lining}"/>
        <!-- Left leg -->
        <path d="M 75 44 Q 85 44 90 60 L 95 220 L 80 250 L 70 250 L 60 220 L 65 60 Z" fill="url(#tr-grad)" stroke="${accent}" stroke-width="1.5"/>
        <!-- Right leg -->
        <path d="M 125 44 Q 115 44 110 60 L 105 220 L 120 250 L 130 250 L 140 220 L 135 60 Z" fill="url(#tr-grad)" stroke="${accent}" stroke-width="1.5"/>
        <!-- Crease lines -->
        <line x1="85" y1="60" x2="88" y2="220" stroke="${accent}" stroke-width="1" opacity="0.4"/>
        <line x1="115" y1="60" x2="112" y2="220" stroke="${accent}" stroke-width="1" opacity="0.4"/>
        <!-- Pleats -->
        <path d="M 78 50 Q 85 55 92 50" fill="none" stroke="${accent}" stroke-width="1" opacity="0.6"/>
        <path d="M 122 50 Q 115 55 108 50" fill="none" stroke="${accent}" stroke-width="1" opacity="0.6"/>
        <!-- Cuff -->
        <rect x="70" y="244" width="30" height="6" fill="${lining}" opacity="0.5"/>
        <rect x="100" y="244" width="30" height="6" fill="${lining}" opacity="0.5"/>
      </svg>
    `;
  }

  function jacket(main, accent, lining) {
    return `
      <svg viewBox="0 0 200 260" xmlns="${NS}">
        <defs>
          <linearGradient id="jk-drape" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="${main}" stop-opacity="1"/>
            <stop offset="50%" stop-color="${accent}" stop-opacity="0.18"/>
            <stop offset="100%" stop-color="${main}" stop-opacity="1"/>
          </linearGradient>
        </defs>
        <!-- Collar -->
        <path d="M 65 45 L 85 60 L 115 60 L 135 45 Z" fill="${accent}"/>
        <!-- Body -->
        <path d="M 55 60 Q 100 60 145 60 L 155 100 L 150 200 L 130 240 L 100 240 L 70 200 L 65 100 Z" fill="url(#jk-drape)" stroke="${accent}" stroke-width="1.5"/>
        <!-- Selvedge stripe on sleeve -->
        <rect x="50" y="100" width="8" height="40" fill="${lining}" opacity="0.4"/>
        <rect x="52" y="102" width="4" height="36" fill="${accent}" opacity="0.8"/>
        <rect x="142" y="100" width="8" height="40" fill="${lining}" opacity="0.4"/>
        <rect x="144" y="102" width="4" height="36" fill="${accent}" opacity="0.8"/>
        <!-- Topstitching -->
        <line x1="60" y1="70" x2="140" y2="70" stroke="${accent}" stroke-width="1" opacity="0.5"/>
        <line x1="60" y1="110" x2="140" y2="110" stroke="${accent}" stroke-width="1" opacity="0.4"/>
        <line x1="60" y1="150" x2="140" y2="150" stroke="${accent}" stroke-width="1" opacity="0.4"/>
        <line x1="60" y1="190" x2="140" y2="190" stroke="${accent}" stroke-width="1" opacity="0.4"/>
        <!-- Chest pocket with flap -->
        <rect x="115" y="110" width="24" height="28" fill="${lining}" opacity="0.25" stroke="${accent}" stroke-width="1"/>
        <rect x="115" y="110" width="24" height="6" fill="${accent}" opacity="0.6"/>
      </svg>
    `;
  }

  function knit(main, accent, lining) {
    return `
      <svg viewBox="0 0 200 260" xmlns="${NS}">
        <defs>
          <pattern id="knit-tex" x="0" y="0" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="${main}"/>
            <path d="M 0 4 Q 4 0 8 4 M 0 4 Q 4 8 8 4" stroke="${accent}" stroke-width="0.5" opacity="0.3"/>
          </pattern>
        </defs>
        <!-- Body -->
        <path d="M 70 45 Q 100 45 130 45 L 140 90 L 135 200 L 115 240 L 85 240 L 65 200 L 60 90 Z" fill="url(#knit-tex)" stroke="${accent}" stroke-width="1.5"/>
        <!-- Ribbed neck -->
        <path d="M 80 50 Q 100 42 120 50 L 120 62 Q 100 55 80 62 Z" fill="${accent}"/>
        <!-- Ribbed cuffs & hem -->
        <rect x="55" y="85" width="20" height="10" fill="${accent}" opacity="0.8"/>
        <rect x="125" y="85" width="20" height="10" fill="${accent}" opacity="0.8"/>
        <rect x="75" y="234" width="50" height="6" fill="${accent}" opacity="0.8"/>
        <!-- Shoulder seam -->
        <line x1="75" y1="60" x2="125" y2="60" stroke="${accent}" stroke-width="1" opacity="0.5"/>
      </svg>
    `;
  }

  function tote(main, accent, lining) {
    return `
      <svg viewBox="0 0 200 260" xmlns="${NS}">
        <defs>
          <linearGradient id="tt-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="${main}" stop-opacity="1"/>
            <stop offset="50%" stop-color="${accent}" stop-opacity="0.15"/>
            <stop offset="100%" stop-color="${main}" stop-opacity="1"/>
          </linearGradient>
        </defs>
        <!-- Bag body -->
        <path d="M 60 80 Q 100 80 140 80 L 150 140 L 145 220 L 125 250 L 75 250 L 55 220 L 50 140 Z" fill="url(#tt-grad)" stroke="${accent}" stroke-width="1.5"/>
        <!-- Handles -->
        <path d="M 75 80 Q 100 40 125 80" fill="none" stroke="${accent}" stroke-width="6" stroke-linecap="round"/>
        <path d="M 78 82 Q 100 44 122 82" fill="none" stroke="${lining}" stroke-width="2" opacity="0.6" stroke-linecap="round"/>
        <!-- Topstitching -->
        <line x1="65" y1="85" x2="135" y2="85" stroke="${accent}" stroke-width="1" opacity="0.5"/>
        <line x1="65" y1="140" x2="135" y2="140" stroke="${accent}" stroke-width="1" opacity="0.4"/>
        <line x1="65" y1="195" x2="135" y2="195" stroke="${accent}" stroke-width="1" opacity="0.4"/>
        <!-- Bottom reinforcement -->
        <rect x="70" y="244" width="60" height="6" fill="${lining}" opacity="0.5"/>
      </svg>
    `;
  }

  function boots(main, accent, lining) {
    return `
      <svg viewBox="0 0 200 260" xmlns="${NS}">
        <defs>
          <linearGradient id="bt-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="${main}" stop-opacity="1"/>
            <stop offset="50%" stop-color="${accent}" stop-opacity="0.15"/>
            <stop offset="100%" stop-color="${main}" stop-opacity="1"/>
          </linearGradient>
        </defs>
        <!-- Left boot -->
        <path d="M 70 140 Q 80 140 85 160 L 90 220 L 85 240 L 75 240 L 70 220 L 65 160 Z" fill="url(#bt-grad)" stroke="${accent}" stroke-width="1.5"/>
        <!-- Right boot -->
        <path d="M 130 140 Q 120 140 115 160 L 110 220 L 115 240 L 125 240 L 130 220 L 135 160 Z" fill="url(#bt-grad)" stroke="${accent}" stroke-width="1.5"/>
        <!-- Elastic panels (Chelsea) -->
        <rect x="82" y="150" width="8" height="30" fill="${lining}" opacity="0.5"/>
        <rect x="110" y="150" width="8" height="30" fill="${lining}" opacity="0.5"/>
        <!-- Pull tab -->
        <rect x="88" y="136" width="6" height="8" fill="${accent}" opacity="0.7"/>
        <rect x="106" y="136" width="6" height="8" fill="${accent}" opacity="0.7"/>
        <!-- Sole -->
        <rect x="70" y="234" width="25" height="6" fill="${accent}" opacity="0.8"/>
        <rect x="105" y="234" width="25" height="6" fill="${accent}" opacity="0.8"/>
        <!-- Stitching -->
        <line x1="75" y1="150" x2="85" y2="220" stroke="${accent}" stroke-width="1" opacity="0.4"/>
        <line x1="125" y1="150" x2="115" y2="220" stroke="${accent}" stroke-width="1" opacity="0.4"/>
      </svg>
    `;
  }

  function trench(main, accent, lining) {
    return `
      <svg viewBox="0 0 200 260" xmlns="${NS}">
        <defs>
          <linearGradient id="tn-drape" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="${main}" stop-opacity="1"/>
            <stop offset="50%" stop-color="${accent}" stop-opacity="0.15"/>
            <stop offset="100%" stop-color="${main}" stop-opacity="1"/>
          </linearGradient>
        </defs>
        <!-- Storm flap / collar -->
        <path d="M 65 40 L 85 55 L 115 55 L 135 40 Z" fill="${accent}"/>
        <!-- Body -->
        <path d="M 55 55 Q 100 55 145 55 L 155 95 L 150 210 L 130 250 L 100 250 L 70 210 L 65 95 Z" fill="url(#tn-drape)" stroke="${accent}" stroke-width="1.5"/>
        <!-- Belt -->
        <rect x="80" y="110" width="40" height="7" fill="${accent}"/>
        <rect x="98" y="105" width="4" height="17" fill="${lining}"/>
        <!-- Topstitching -->
        <line x1="60" y1="65" x2="140" y2="65" stroke="${accent}" stroke-width="1" opacity="0.5"/>
        <line x1="60" y1="105" x2="140" y2="105" stroke="${accent}" stroke-width="1" opacity="0.4"/>
        <line x1="60" y1="145" x2="140" y2="145" stroke="${accent}" stroke-width="1" opacity="0.4"/>
        <line x1="60" y1="185" x2="140" y2="185" stroke="${accent}" stroke-width="1" opacity="0.4"/>
        <!-- Epaulets -->
        <rect x="55" y="60" width="14" height="8" fill="${lining}" opacity="0.4" stroke="${accent}" stroke-width="1"/>
        <rect x="131" y="60" width="14" height="8" fill="${lining}" opacity="0.4" stroke="${accent}" stroke-width="1"/>
        <!-- Cuff tabs -->
        <rect x="60" y="204" width="16" height="6" fill="${accent}" opacity="0.7"/>
        <rect x="124" y="204" width="16" height="6" fill="${accent}" opacity="0.7"/>
      </svg>
    `;
  }

  const RENDERERS = {
    overcoat, tee, trousers, jacket, knit, tote, boots, trench
  };

  function render(garmentType, main, accent, lining) {
    const fn = RENDERERS[garmentType];
    if (!fn) return '';
    return fn(main, accent, lining);
  }

  function getPalettes(garmentType) {
    return PALETTES[garmentType] || PALETTES.tee;
  }

  return { render, getPalettes, PALETTES };
})();