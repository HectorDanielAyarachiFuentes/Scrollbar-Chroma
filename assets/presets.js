// ============================================================
// Scrollbar Chroma - Shared Style Variants & Seamless SVG Effects
// Used by both popup UI previews and content script engine
// ============================================================

(function (global) {
    const STYLE_VARIANTS = {
        minimal: {
            id: 'minimal',
            name: 'Minimalista',
            desc: 'Ultra fina, track invisible',
            settings: { scrollbarSize: 10, scrollbarRadius: 20, showText: false, thumbMinSize: 28, glassEffect: false, styleVariant: 'minimal' }
        },
        macos: {
            id: 'macos',
            name: 'macOS',
            desc: 'Cápsula flotante adaptable',
            settings: { scrollbarSize: 12, scrollbarRadius: 20, showText: false, thumbMinSize: 42, glassEffect: false, styleVariant: 'macos' }
        },
        win11: {
            id: 'win11',
            name: 'Fluent 11',
            desc: 'Se ensancha al pasar el cursor',
            settings: { scrollbarSize: 12, scrollbarRadius: 12, showText: false, thumbMinSize: 36, glassEffect: false, styleVariant: 'win11' }
        },
        glass: {
            id: 'glass',
            name: 'Liquid Glass',
            desc: 'Cristal líquido con brillo especular',
            settings: { scrollbarSize: 15, scrollbarRadius: 12, showText: false, thumbMinSize: 48, glassEffect: true, styleVariant: 'glass' }
        },
        neon: {
            id: 'neon',
            name: 'Neon Cyber',
            desc: 'Resplandor neón en pista oscura',
            settings: { scrollbarSize: 12, scrollbarRadius: 12, showText: false, thumbMinSize: 42, glassEffect: false, styleVariant: 'neon' }
        },
        prism: {
            id: 'prism',
            name: 'Prisma Holo',
            desc: 'Reflejo holográfico en movimiento',
            settings: { scrollbarSize: 14, scrollbarRadius: 10, showText: false, thumbMinSize: 46, glassEffect: false, styleVariant: 'prism' }
        },
        hud: {
            id: 'hud',
            name: 'HUD Técnico',
            desc: 'Regla de precisión y mira central',
            settings: { scrollbarSize: 16, scrollbarRadius: 3, showText: false, thumbMinSize: 44, glassEffect: false, styleVariant: 'hud' }
        },
        retro: {
            id: 'retro',
            name: 'Retro 95',
            desc: 'Bisel 3D clásico con agarre',
            settings: { scrollbarSize: 17, scrollbarRadius: 0, showText: false, thumbMinSize: 34, glassEffect: false, styleVariant: 'retro' }
        },
        pill: {
            id: 'pill',
            name: 'Cápsula 3D',
            desc: 'Volumen suave y relieve táctil',
            settings: { scrollbarSize: 18, scrollbarRadius: 20, showText: false, thumbMinSize: 52, glassEffect: false, styleVariant: 'pill' }
        },
        dulce: {
            id: 'dulce',
            name: 'DULCE',
            desc: 'Firma satinada personalizada',
            settings: { scrollbarSize: 22, scrollbarRadius: 12, showText: true, scrollbarText: 'DULCE', thumbMinSize: 82, glassEffect: false, styleVariant: 'dulce' }
        }
    };

    const PREDEFINED_STYLES = Object.values(STYLE_VARIANTS);

    function encodeSvg(svg) {
        return encodeURIComponent(svg.trim().replace(/\s+/g, ' '));
    }

    const ANIMATED_EFFECTS = [
        { id: 'none', name: 'Ninguno', desc: 'Gradiente limpio' },
        {
            id: 'shimmer',
            name: 'Destello',
            desc: 'Reflejo satinado continuo',
            type: 'gradient',
            sizeY: '100% 200%',
            sizeX: '200% 100%',
            duration: '2.2s',
            bgY: 'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.42) 22%, rgba(255,255,255,0) 45%, rgba(255,255,255,0) 100%)',
            bgX: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.42) 22%, rgba(255,255,255,0) 45%, rgba(255,255,255,0) 100%)',
            animPosY: ['0% -100%', '0% 100%'],
            animPosX: ['-100% 0%', '100% 0%']
        },
        {
            id: 'stripes',
            name: 'Franjas Pro',
            desc: 'Diagonales nítidas sin corte',
            size: '24px 24px',
            duration: '1.1s',
            animDelta: [24, 24],
            svg: `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'>
                <path d='M-12 12 L12 -12 M0 24 L24 0 M12 36 L36 12' stroke='rgba(255,255,255,0.34)' stroke-width='6' stroke-linecap='square'/>
                <path d='M-12 12 L12 -12 M0 24 L24 0 M12 36 L36 12' stroke='rgba(255,255,255,0.18)' stroke-width='2' stroke-linecap='square'/>
            </svg>`
        },
        {
            id: 'waves',
            name: 'Olas Fluidas',
            desc: 'Doble onda sinusoidal continua',
            size: '24px 48px',
            sizeX: '48px 24px',
            duration: '2s',
            animDelta: [48, 48],
            svg: `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='48' viewBox='0 0 24 48'>
                <path d='M12 0 C21 12 21 12 12 24 C3 36 3 36 12 48' fill='none' stroke='rgba(255,255,255,0.55)' stroke-width='1.8'/>
                <path d='M12 0 C3 12 3 12 12 24 C21 36 21 36 12 48' fill='none' stroke='rgba(255,255,255,0.25)' stroke-width='1.4'/>
            </svg>`,
            svgX: `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='24' viewBox='0 0 48 24'>
                <path d='M0 12 C12 21 12 21 24 12 C36 3 36 3 48 12' fill='none' stroke='rgba(255,255,255,0.55)' stroke-width='1.8'/>
                <path d='M0 12 C12 3 12 3 24 12 C36 21 36 21 48 12' fill='none' stroke='rgba(255,255,255,0.25)' stroke-width='1.4'/>
            </svg>`
        },
        {
            id: 'aurora',
            name: 'Aurora',
            desc: 'Velo sedoso con luz boreal',
            size: '24px 64px',
            sizeX: '64px 24px',
            duration: '3.2s',
            animDelta: [64, 64],
            svg: `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='64' viewBox='0 0 24 64'>
                <defs>
                    <linearGradient id='au' x1='0' y1='0' x2='0' y2='1'>
                        <stop offset='0%' stop-color='rgba(255,255,255,0.05)'/>
                        <stop offset='50%' stop-color='rgba(255,255,255,0.45)'/>
                        <stop offset='100%' stop-color='rgba(255,255,255,0.05)'/>
                    </linearGradient>
                </defs>
                <path d='M0 0 C8 16 18 16 12 32 C6 48 16 48 0 64 L24 64 C20 48 12 48 18 32 C22 16 14 16 24 0 Z' fill='url(#au)'/>
            </svg>`,
            svgX: `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='24' viewBox='0 0 64 24'>
                <defs>
                    <linearGradient id='aux' x1='0' y1='0' x2='1' y2='0'>
                        <stop offset='0%' stop-color='rgba(255,255,255,0.05)'/>
                        <stop offset='50%' stop-color='rgba(255,255,255,0.45)'/>
                        <stop offset='100%' stop-color='rgba(255,255,255,0.05)'/>
                    </linearGradient>
                </defs>
                <path d='M0 0 C16 8 16 18 32 12 C48 6 48 16 64 0 L64 24 C48 20 48 12 32 18 C16 22 16 14 0 24 Z' fill='url(#aux)'/>
            </svg>`
        },
        {
            id: 'dots',
            name: 'Bokeh',
            desc: 'Orbes suaves flotando',
            size: '24px 48px',
            duration: '2.8s',
            animDelta: [-48, -48],
            svg: `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='48' viewBox='0 0 24 48'>
                <circle cx='12' cy='10' r='3.2' fill='rgba(255,255,255,0.28)'/>
                <circle cx='12' cy='10' r='1.3' fill='rgba(255,255,255,0.7)'/>
                <circle cx='6' cy='26' r='2.2' fill='rgba(255,255,255,0.45)'/>
                <circle cx='18' cy='38' r='2.8' fill='rgba(255,255,255,0.22)'/>
                <circle cx='9' cy='43' r='1.2' fill='rgba(255,255,255,0.75)'/>
            </svg>`
        },
        {
            id: 'stars',
            name: 'Estelar',
            desc: 'Destellos de 4 puntas',
            size: '24px 48px',
            duration: '3.2s',
            animDelta: [48, 48],
            svg: `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='48' viewBox='0 0 24 48'>
                <path d='M12 5 L13.4 9.6 L18 11 L13.4 12.4 L12 17 L10.6 12.4 L6 11 L10.6 9.6 Z' fill='rgba(255,255,255,0.78)'/>
                <path d='M7 29 L7.8 31.8 L10.5 32.5 L7.8 33.2 L7 36 L6.2 33.2 L3.5 32.5 L6.2 31.8 Z' fill='rgba(255,255,255,0.5)'/>
                <circle cx='18' cy='25' r='1.1' fill='rgba(255,255,255,0.7)'/>
                <circle cx='16' cy='42' r='1.3' fill='rgba(255,255,255,0.45)'/>
            </svg>`
        },
        {
            id: 'fire',
            name: 'Plasma',
            desc: 'Ascenso fluido de energía',
            size: '24px 48px',
            duration: '1.1s',
            animDelta: [-48, -48],
            svg: `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='48' viewBox='0 0 24 48'>
                <path d='M12 0 C17 12 7 24 12 36 C15 42 12 45 12 48' fill='none' stroke='rgba(255,235,140,0.42)' stroke-width='5' stroke-linecap='round'/>
                <path d='M12 0 C17 12 7 24 12 36 C15 42 12 45 12 48' fill='none' stroke='rgba(255,255,255,0.65)' stroke-width='1.5'/>
                <circle cx='7' cy='18' r='1.3' fill='rgba(255,240,180,0.85)'/>
                <circle cx='17' cy='38' r='1.1' fill='rgba(255,220,130,0.8)'/>
            </svg>`
        },
        {
            id: 'electric',
            name: 'Voltaje',
            desc: 'Arco eléctrico continuo',
            size: '24px 48px',
            sizeX: '48px 24px',
            duration: '0.65s',
            animDelta: [48, 48],
            svg: `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='48' viewBox='0 0 24 48'>
                <path d='M12 0 L16 9 L7 18 L17 28 L8 38 L12 48' fill='none' stroke='rgba(255,255,255,0.35)' stroke-width='4' stroke-linejoin='round'/>
                <path d='M12 0 L16 9 L7 18 L17 28 L8 38 L12 48' fill='none' stroke='rgba(255,255,255,0.92)' stroke-width='1.5' stroke-linejoin='round'/>
            </svg>`,
            svgX: `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='24' viewBox='0 0 48 24'>
                <path d='M0 12 L9 16 L18 7 L28 17 L38 8 L48 12' fill='none' stroke='rgba(255,255,255,0.35)' stroke-width='4' stroke-linejoin='round'/>
                <path d='M0 12 L9 16 L18 7 L28 17 L38 8 L48 12' fill='none' stroke='rgba(255,255,255,0.92)' stroke-width='1.5' stroke-linejoin='round'/>
            </svg>`
        },
        {
            id: 'matrix',
            name: 'Matrix',
            desc: 'Cascada binaria luminosa',
            size: '24px 60px',
            duration: '1.8s',
            animDelta: [60, 60],
            svg: `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='60' viewBox='0 0 24 60'>
                <rect x='11' y='4' width='2' height='12' rx='1' fill='rgba(190,255,210,0.22)'/>
                <text x='12' y='26' text-anchor='middle' font-family='monospace' font-size='9' font-weight='700' fill='rgba(180,255,200,0.6)'>0</text>
                <text x='12' y='38' text-anchor='middle' font-family='monospace' font-size='9' font-weight='700' fill='rgba(235,255,240,0.95)'>1</text>
                <text x='6' y='52' text-anchor='middle' font-family='monospace' font-size='8' font-weight='700' fill='rgba(160,255,180,0.45)'>1</text>
                <text x='18' y='16' text-anchor='middle' font-family='monospace' font-size='8' font-weight='700' fill='rgba(160,255,180,0.45)'>0</text>
            </svg>`
        },
        {
            id: 'dna',
            name: 'Hélice ADN',
            desc: 'Doble cadena perfectamente enlazada',
            size: '24px 48px',
            sizeX: '48px 24px',
            duration: '2s',
            animDelta: [48, 48],
            svg: `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='48' viewBox='0 0 24 48'>
                <line x1='6' y1='6' x2='18' y2='6' stroke='rgba(255,255,255,0.42)' stroke-width='1.3'/>
                <line x1='6' y1='18' x2='18' y2='18' stroke='rgba(255,255,255,0.42)' stroke-width='1.3'/>
                <line x1='6' y1='30' x2='18' y2='30' stroke='rgba(255,255,255,0.42)' stroke-width='1.3'/>
                <line x1='6' y1='42' x2='18' y2='42' stroke='rgba(255,255,255,0.42)' stroke-width='1.3'/>
                <path d='M5 0 C5 12 19 12 19 24 C19 36 5 36 5 48' fill='none' stroke='rgba(255,255,255,0.82)' stroke-width='1.8'/>
                <path d='M19 0 C19 12 5 12 5 24 C5 36 19 36 19 48' fill='none' stroke='rgba(255,255,255,0.45)' stroke-width='1.8'/>
            </svg>`,
            svgX: `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='24' viewBox='0 0 48 24'>
                <line x1='6' y1='6' x2='6' y2='18' stroke='rgba(255,255,255,0.42)' stroke-width='1.3'/>
                <line x1='18' y1='6' x2='18' y2='18' stroke='rgba(255,255,255,0.42)' stroke-width='1.3'/>
                <line x1='30' y1='6' x2='30' y2='18' stroke='rgba(255,255,255,0.42)' stroke-width='1.3'/>
                <line x1='42' y1='6' x2='42' y2='18' stroke='rgba(255,255,255,0.42)' stroke-width='1.3'/>
                <path d='M0 5 C12 5 12 19 24 19 C36 19 36 5 48 5' fill='none' stroke='rgba(255,255,255,0.82)' stroke-width='1.8'/>
                <path d='M0 19 C12 19 12 5 24 5 C36 5 36 19 48 19' fill='none' stroke='rgba(255,255,255,0.45)' stroke-width='1.8'/>
            </svg>`
        },
        {
            id: 'radar',
            name: 'Escáner',
            desc: 'Barrido láser con retícula',
            size: '24px 64px',
            sizeX: '64px 24px',
            duration: '1.7s',
            animDelta: [64, 64],
            svg: `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='64' viewBox='0 0 24 64'>
                <defs>
                    <linearGradient id='rad' x1='0' y1='0' x2='0' y2='1'>
                        <stop offset='0%' stop-color='rgba(255,255,255,0)'/>
                        <stop offset='88%' stop-color='rgba(255,255,255,0.35)'/>
                        <stop offset='100%' stop-color='rgba(255,255,255,0.85)'/>
                    </linearGradient>
                </defs>
                <line x1='0' y1='16' x2='24' y2='16' stroke='rgba(255,255,255,0.12)' stroke-width='1'/>
                <line x1='0' y1='32' x2='24' y2='32' stroke='rgba(255,255,255,0.12)' stroke-width='1'/>
                <line x1='0' y1='48' x2='24' y2='48' stroke='rgba(255,255,255,0.12)' stroke-width='1'/>
                <rect x='0' y='8' width='24' height='24' fill='url(#rad)'/>
            </svg>`,
            svgX: `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='24' viewBox='0 0 64 24'>
                <defs>
                    <linearGradient id='radx' x1='0' y1='0' x2='1' y2='0'>
                        <stop offset='0%' stop-color='rgba(255,255,255,0)'/>
                        <stop offset='88%' stop-color='rgba(255,255,255,0.35)'/>
                        <stop offset='100%' stop-color='rgba(255,255,255,0.85)'/>
                    </linearGradient>
                </defs>
                <line x1='16' y1='0' x2='16' y2='24' stroke='rgba(255,255,255,0.12)' stroke-width='1'/>
                <line x1='32' y1='0' x2='32' y2='24' stroke='rgba(255,255,255,0.12)' stroke-width='1'/>
                <line x1='48' y1='0' x2='48' y2='24' stroke='rgba(255,255,255,0.12)' stroke-width='1'/>
                <rect x='8' y='0' width='24' height='24' fill='url(#radx)'/>
            </svg>`
        },
        {
            id: 'honeycomb',
            name: 'Panal Hex',
            desc: 'Teselado hexagonal preciso',
            size: '24px 42px',
            duration: '2.6s',
            animDelta: [42, 42],
            svg: `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='42' viewBox='0 0 24 42'>
                <path d='M12 0 L12 7 L24 14 L24 28 L12 35 L12 42 M12 7 L0 14 L0 28 L12 35' fill='none' stroke='rgba(255,255,255,0.34)' stroke-width='1.3'/>
                <polygon points='12,8 22,14 22,28 12,34 2,28 2,14' fill='rgba(255,255,255,0.08)'/>
            </svg>`
        },
        {
            id: 'prism',
            name: 'Cristal Polígono',
            desc: 'Facetas geométricas con brillo',
            size: '24px 48px',
            duration: '2.4s',
            animDelta: [48, 48],
            svg: `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='48' viewBox='0 0 24 48'>
                <polygon points='0,0 24,0 12,24' fill='rgba(255,255,255,0.18)'/>
                <polygon points='0,0 12,24 0,48' fill='rgba(255,255,255,0.06)'/>
                <polygon points='24,0 24,48 12,24' fill='rgba(255,255,255,0.26)'/>
                <polygon points='12,24 24,48 0,48' fill='rgba(255,255,255,0.1)'/>
                <path d='M0 0 L24 0 L12 24 L0 48 L24 48 L12 24 Z' fill='none' stroke='rgba(255,255,255,0.22)' stroke-width='0.8'/>
            </svg>`
        },
        {
            id: 'snow',
            name: 'Nevasca',
            desc: 'Copos geométricos suaves',
            size: '24px 48px',
            duration: '3.4s',
            animDelta: [48, 48],
            svg: `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='48' viewBox='0 0 24 48'>
                <g stroke='rgba(255,255,255,0.75)' stroke-width='1.2' stroke-linecap='round'>
                    <line x1='12' y1='7' x2='12' y2='15'/>
                    <line x1='8.5' y1='9' x2='15.5' y2='13'/>
                    <line x1='15.5' y1='9' x2='8.5' y2='13'/>
                </g>
                <circle cx='6' cy='28' r='1.5' fill='rgba(255,255,255,0.55)'/>
                <circle cx='18' cy='38' r='2' fill='rgba(255,255,255,0.38)'/>
                <circle cx='11' cy='43' r='1' fill='rgba(255,255,255,0.7)'/>
            </svg>`
        },
        {
            id: 'hearts',
            name: 'Corazones',
            desc: 'Iconos escalonados limpios',
            size: '24px 48px',
            duration: '2.8s',
            animDelta: [-48, -48],
            svg: `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='48' viewBox='0 0 24 48'>
                <path d='M12 18 C7 14.5 6 10.5 8.5 8.5 C10 7.3 11.4 8.2 12 9.4 C12.6 8.2 14 7.3 15.5 8.5 C18 10.5 17 14.5 12 18 Z' fill='rgba(255,255,255,0.65)'/>
                <path d='M12 40 C8.5 37.5 8 34.8 9.6 33.4 C10.7 32.6 11.6 33.2 12 34 C12.4 33.2 13.3 32.6 14.4 33.4 C16 34.8 15.5 37.5 12 40 Z' fill='rgba(255,255,255,0.35)'/>
            </svg>`
        },
        {
            id: 'checkers',
            name: 'Carbono',
            desc: 'Trama técnica micro-biselada',
            size: '16px 16px',
            duration: '1.6s',
            animDelta: [16, 16],
            svg: `<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'>
                <rect x='0' y='0' width='8' height='8' fill='rgba(255,255,255,0.18)'/>
                <rect x='8' y='8' width='8' height='8' fill='rgba(255,255,255,0.18)'/>
                <rect x='0' y='8' width='8' height='8' fill='rgba(0,0,0,0.18)'/>
                <rect x='8' y='0' width='8' height='8' fill='rgba(0,0,0,0.18)'/>
                <line x1='0' y1='0' x2='8' y2='0' stroke='rgba(255,255,255,0.28)' stroke-width='1'/>
                <line x1='8' y1='8' x2='16' y2='8' stroke='rgba(255,255,255,0.28)' stroke-width='1'/>
            </svg>`
        },
        {
            id: 'viborita',
            name: 'Viborita',
            desc: 'Serpiente arcade neón',
            size: '20px 48px',
            duration: '1.4s',
            animDelta: [-48, -48],
            svg: `<svg xmlns='http://www.w3.org/2000/svg' width='20' height='48' viewBox='0 0 20 48'>
                <path d='M10 0 C16 12 4 24 10 36 C12 41 10 44 10 48' fill='none' stroke='rgba(255,255,255,0.72)' stroke-width='4.5' stroke-linecap='round'/>
                <circle cx='10' cy='10' r='1.6' fill='rgba(0,0,0,0.55)'/>
                <circle cx='5' cy='40' r='2' fill='rgba(255,255,255,0.9)'/>
            </svg>`
        }
    ];

    const LEGACY_EFFECT_ALIASES = {
        triangles: 'prism',
        confetti: 'stars',
        wind: 'shimmer',
        air: 'aurora',
        leaves: 'dots',
        zigzag: 'electric',
        pokemon: 'viborita'
    };

    function resolveEffectId(id) {
        if (!id) return 'none';
        return LEGACY_EFFECT_ALIASES[id] || id;
    }

    function getEffectDef(id) {
        const resolved = resolveEffectId(id);
        return ANIMATED_EFFECTS.find(e => e.id === resolved) || ANIMATED_EFFECTS[0];
    }

    function buildEffectCss(id, thumbSelector = '.sp-thumb') {
        const eff = getEffectDef(id);
        if (!eff || eff.id === 'none') return '';

        if (eff.type === 'gradient') {
            return `
                ${thumbSelector}.sp-animated-${eff.id}::before,
                ${thumbSelector}.sp-animated-${eff.id}-x::before {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    pointer-events: none;
                    border-radius: inherit;
                    z-index: 1;
                }
                ${thumbSelector}.sp-animated-${eff.id}::before {
                    background-image: ${eff.bgY};
                    background-size: ${eff.sizeY};
                    animation: sp-anim-${eff.id} ${eff.duration} ease-in-out infinite;
                }
                ${thumbSelector}.sp-animated-${eff.id}-x::before {
                    background-image: ${eff.bgX};
                    background-size: ${eff.sizeX};
                    animation: sp-anim-${eff.id}-x ${eff.duration} ease-in-out infinite;
                }
                @keyframes sp-anim-${eff.id} {
                    0% { background-position: ${eff.animPosY[0]}; }
                    100% { background-position: ${eff.animPosY[1]}; }
                }
                @keyframes sp-anim-${eff.id}-x {
                    0% { background-position: ${eff.animPosX[0]}; }
                    100% { background-position: ${eff.animPosX[1]}; }
                }
            `;
        }

        const encodedY = encodeSvg(eff.svg);
        const encodedX = encodeSvg(eff.svgX || eff.svg);
        const sizeY = eff.size;
        const sizeX = eff.sizeX || eff.size;
        const [, dy] = eff.animDelta;
        const [dx] = eff.animDelta;

        return `
            ${thumbSelector}.sp-animated-${eff.id}::before,
            ${thumbSelector}.sp-animated-${eff.id}-x::before {
                content: '';
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
                border-radius: inherit;
                z-index: 1;
            }
            ${thumbSelector}.sp-animated-${eff.id}::before {
                background-image: url("data:image/svg+xml,${encodedY}");
                background-size: ${sizeY};
                background-repeat: repeat;
                animation: sp-anim-${eff.id} ${eff.duration} linear infinite;
            }
            ${thumbSelector}.sp-animated-${eff.id}-x::before {
                background-image: url("data:image/svg+xml,${encodedX}");
                background-size: ${sizeX};
                background-repeat: repeat;
                animation: sp-anim-${eff.id}-x ${eff.duration} linear infinite;
            }
            @keyframes sp-anim-${eff.id} {
                0% { background-position: 50% 0px; }
                100% { background-position: 50% ${dy}px; }
            }
            @keyframes sp-anim-${eff.id}-x {
                0% { background-position: 0px 50%; }
                100% { background-position: ${dx}px 50%; }
            }
        `;
    }

    // Shared CSS for all 10 style variants (uses ::after so ::before stays free for SVG effects)
    const STYLE_VARIANT_CSS_MAP = {
        minimal: `
        /* 1. Minimalista */
        .sp-track.sp-variant-minimal {
            background: transparent !important;
        }
        .sp-track.sp-variant-minimal .sp-thumb {
            border: 2px solid transparent;
            background-clip: padding-box;
            transition: border-width 0.18s ease, transform 0.1s ease-out, filter 0.2s !important;
        }
        .sp-track.sp-variant-minimal:hover .sp-thumb {
            border-width: 1px;
        }`,
        macos: `
        /* 2. macOS Floating */
        .sp-track.sp-variant-macos {
            background: transparent !important;
        }
        .sp-track.sp-variant-macos .sp-thumb {
            border: 2.5px solid transparent;
            background-clip: padding-box;
            box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.22), 0 2px 6px rgba(0, 0, 0, 0.25);
            transition: border-width 0.18s ease, transform 0.1s ease-out, filter 0.2s !important;
        }
        .sp-track.sp-variant-macos:hover .sp-thumb {
            border-width: 1.5px;
        }`,
        win11: `
        /* 3. Fluent Win 11 */
        .sp-track.sp-variant-win11 {
            background: rgba(128, 128, 128, 0.06) !important;
            box-shadow: inset 1px 0 0 rgba(255, 255, 255, 0.06);
        }
        .sp-track.sp-variant-win11 .sp-thumb {
            border: 2.5px solid transparent;
            background-clip: padding-box;
            transition: border-width 0.16s cubic-bezier(0.2, 0.8, 0.2, 1), transform 0.1s ease-out, filter 0.2s !important;
        }
        .sp-track.sp-variant-win11:hover .sp-thumb {
            border-width: 1px;
        }`,
        glassThumb: `
        /* 4a. Glass Thumb Finish */
        .sp-thumb.sp-glass,
        .sp-track.sp-variant-glass .sp-thumb {
            border: 1px solid rgba(255, 255, 255, 0.52);
            box-shadow:
                inset 0 1px 2px rgba(255, 255, 255, 0.72),
                inset 0 -2px 4px rgba(0, 0, 0, 0.22),
                0 4px 14px rgba(0, 0, 0, 0.3);
            backdrop-filter: blur(8px) saturate(160%);
            -webkit-backdrop-filter: blur(8px) saturate(160%);
        }`,
        glass: `
        /* 4b. Liquid Glass Track & Sheen */
        .sp-track.sp-variant-glass {
            background: rgba(255, 255, 255, 0.04) !important;
            box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
        }
        .sp-track.sp-variant-glass .sp-thumb::after {
            content: '';
            position: absolute;
            inset: 1px;
            border-radius: inherit;
            background: linear-gradient(135deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.06) 45%, rgba(255,255,255,0) 70%);
            pointer-events: none;
            z-index: 0;
        }`,
        neon: `
        /* 5. Neon Cyber */
        .sp-track.sp-variant-neon {
            background: rgba(6, 6, 14, 0.85) !important;
            box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
        }
        .sp-track.sp-variant-neon .sp-thumb {
            border: 1.5px solid rgba(255, 255, 255, 0.75);
            box-shadow:
                0 0 10px var(--sc-c1, #a855f7),
                0 0 20px var(--sc-c2, #3b82f6),
                inset 0 0 8px rgba(255, 255, 255, 0.45);
        }`,
        prism: `
        /* 6. Prisma Holo */
        .sp-track.sp-variant-prism {
            background: rgba(12, 12, 22, 0.55) !important;
            box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
        }
        .sp-track.sp-variant-prism .sp-thumb {
            border: 1px solid rgba(255, 255, 255, 0.35);
            box-shadow: inset 0 0 10px rgba(255, 255, 255, 0.25);
        }
        .sp-track.sp-variant-prism .sp-thumb::after {
            content: '';
            position: absolute;
            inset: 0;
            border-radius: inherit;
            background: linear-gradient(125deg, transparent 20%, rgba(255,255,255,0.52) 48%, rgba(255,255,255,0.12) 56%, transparent 78%);
            background-size: 220% 220%;
            animation: sp-prism-sheen 2.8s ease-in-out infinite;
            pointer-events: none;
            z-index: 0;
        }
        @keyframes sp-prism-sheen {
            0% { background-position: 0% 0%; }
            50% { background-position: 100% 100%; }
            100% { background-position: 0% 0%; }
        }`,
        hud: `
        /* 7. HUD Técnico */
        .sp-track.sp-variant-hud {
            background-color: rgba(8, 12, 20, 0.8) !important;
            background-image: repeating-linear-gradient(
                to bottom,
                rgba(255, 255, 255, 0.22) 0px,
                rgba(255, 255, 255, 0.22) 1px,
                transparent 1px,
                transparent 8px
            ) !important;
            box-shadow: inset 1px 0 0 rgba(255, 255, 255, 0.16);
        }
        .sp-track.sp-variant-hud.sp-axis-x {
            background-image: repeating-linear-gradient(
                to right,
                rgba(255, 255, 255, 0.22) 0px,
                rgba(255, 255, 255, 0.22) 1px,
                transparent 1px,
                transparent 8px
            ) !important;
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16);
        }
        .sp-track.sp-variant-hud .sp-thumb {
            border: 1px solid rgba(255, 255, 255, 0.65);
            box-shadow: 0 0 8px var(--sc-c1, rgba(168,85,247,0.45));
        }
        .sp-track.sp-variant-hud .sp-thumb::after {
            content: '';
            position: absolute;
            width: 65%;
            height: 2px;
            background: rgba(255, 255, 255, 0.92);
            box-shadow: 0 0 6px #ffffff;
            pointer-events: none;
            z-index: 0;
        }
        .sp-track.sp-variant-hud.sp-axis-x .sp-thumb::after {
            width: 2px;
            height: 65%;
        }`,
        retro: `
        /* 8. Retro 95 */
        .sp-track.sp-variant-retro {
            background-color: #1f1f2b !important;
            background-image: radial-gradient(rgba(255, 255, 255, 0.16) 1px, transparent 1px) !important;
            background-size: 4px 4px !important;
            box-shadow: inset 1px 1px 0 rgba(0, 0, 0, 0.7), inset -1px -1px 0 rgba(255, 255, 255, 0.18);
        }
        .sp-track.sp-variant-retro .sp-thumb {
            box-shadow:
                inset 2px 2px 0 rgba(255, 255, 255, 0.7),
                inset -2px -2px 0 rgba(0, 0, 0, 0.65);
        }
        .sp-track.sp-variant-retro .sp-thumb::after {
            content: '';
            position: absolute;
            width: 56%;
            height: 7px;
            background: repeating-linear-gradient(
                to bottom,
                rgba(255, 255, 255, 0.7) 0 1px,
                rgba(0, 0, 0, 0.4) 1px 2px,
                transparent 2px 3px
            );
            pointer-events: none;
            z-index: 0;
        }
        .sp-track.sp-variant-retro.sp-axis-x .sp-thumb::after {
            width: 7px;
            height: 56%;
            background: repeating-linear-gradient(
                to right,
                rgba(255, 255, 255, 0.7) 0 1px,
                rgba(0, 0, 0, 0.4) 1px 2px,
                transparent 2px 3px
            );
        }`,
        pill: `
        /* 9. Cápsula 3D */
        .sp-track.sp-variant-pill {
            background: rgba(0, 0, 0, 0.35) !important;
            box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.55);
        }
        .sp-track.sp-variant-pill .sp-thumb {
            border: 2.5px solid transparent;
            background-clip: padding-box;
            box-shadow:
                inset 0 2px 3px rgba(255, 255, 255, 0.52),
                inset 0 -3px 5px rgba(0, 0, 0, 0.35),
                0 2px 6px rgba(0, 0, 0, 0.4);
        }`,
        dulce: `
        /* 10. DULCE */
        .sp-track.sp-variant-dulce {
            background: rgba(14, 12, 22, 0.6) !important;
            box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
        }
        .sp-track.sp-variant-dulce .sp-thumb {
            border: 1.5px solid rgba(255, 255, 255, 0.35);
            box-shadow:
                inset 0 1px 3px rgba(255, 255, 255, 0.45),
                0 0 12px var(--sc-c1, rgba(168,85,247,0.4));
        }`
    };

    const STYLE_VARIANT_CSS = Object.values(STYLE_VARIANT_CSS_MAP).join('\n');

    function buildVariantCss(variantId, glassEffect = false) {
        const chunks = [];
        const hasVariant = variantId && variantId !== 'default' && STYLE_VARIANT_CSS_MAP[variantId];
        if (hasVariant) {
            chunks.push(STYLE_VARIANT_CSS_MAP[variantId]);
        }
        if (glassEffect || variantId === 'glass') {
            chunks.push(STYLE_VARIANT_CSS_MAP.glassThumb);
        }
        return chunks.join('\n');
    }

    global.ScrollbarChromaPresets = {
        STYLE_VARIANTS,
        PREDEFINED_STYLES,
        ANIMATED_EFFECTS,
        STYLE_VARIANT_CSS,
        buildVariantCss,
        resolveEffectId,
        getEffectDef,
        buildEffectCss
    };
})(globalThis);
