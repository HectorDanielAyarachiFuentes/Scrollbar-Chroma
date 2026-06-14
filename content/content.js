// ============================================================
// Scrollbar Premium - DOM Custom Scrollbar Engine v2
// Supports: vertical (Y) + horizontal (X) axes, text, gradients
// ============================================================

const TRACK_CLASS  = 'sp-track';
const THUMB_CLASS  = 'sp-thumb';
const LABEL_CLASS  = 'sp-label';
const PROCESSED_ATTR = 'data-sp-done';
const STYLE_ID     = 'sp-global-style';

const themes = {
    purple:      { c1: '#a855f7', c2: '#3b82f6' },
    sunset:      { c1: '#f97316', c2: '#eab308' },
    emerald:     { c1: '#10b981', c2: '#06b6d4' },
    ruby:        { c1: '#ef4444', c2: '#ec4899' },
    rainbow:     { c1: '#ff0000', c2: '#8a2be2', gradient: 'red, orange, yellow, green, blue, indigo, violet' },
    ocean:       { c1: '#0ea5e9', c2: '#1e3a8a' },
    forest:      { c1: '#84cc16', c2: '#065f46' },
    aurora:      { c1: '#00ff87', c2: '#60efff' },
    fire:        { c1: '#facc15', c2: '#ef4444' },
    cherry:      { c1: '#fbcfe8', c2: '#d946ef' },
    starry:      { c1: '#94a3b8', c2: '#172554' },
    cyberpunk:   { c1: '#0ff',    c2: '#f0f'    },
    gold:        { c1: '#fbbf24', c2: '#78350f' },
    lavender:    { c1: '#e879f9', c2: '#c084fc' },
    matrix:      { c1: '#22c55e', c2: '#000000' },
    monochrome:  { c1: '#ffffff', c2: '#000000' },
    vampire:     { c1: '#ef4444', c2: '#000000' },
    cottoncandy: { c1: '#67e8f9', c2: '#f9a8d4' },
    volcano:     { c1: '#ea580c', c2: '#000000' },
    ice:         { c1: '#ffffff', c2: '#bae6fd' }
};

let currentSettings = null;
let mainScrollbar   = null;
// Map: element -> [CustomScrollbar, ...]  (could be 1 for Y, 1 for X, or both)
const internalScrollbars = new Map();

// ── Compute style values from settings ──────────────────────
function getStyleValues(settings, isMain) {
    let thumbGrad, trackBg;

    if (settings.advancedColorsEnabled) {
        const c1 = settings.thumbColor1 || '#a855f7';
        const c2 = settings.thumbColor2 || '#3b82f6';
        thumbGrad = settings.advancedThumbGradientString
            ? `linear-gradient(180deg, ${settings.advancedThumbGradientString})`
            : `linear-gradient(180deg, ${c1}, ${c2})`;
        trackBg = settings.advancedTrackGradientString
            ? `linear-gradient(180deg, ${settings.advancedTrackGradientString})`
            : (settings.trackColor || '#141418');
    } else if (settings.syncBrowserTheme && settings.browserThemeColors) {
        const { c1, c2 } = settings.browserThemeColors;
        thumbGrad = `linear-gradient(180deg, ${c1}, ${c2})`;
        trackBg   = 'rgba(128,128,128,0.1)';
    } else {
        let colors = ['#a855f7', '#3b82f6']; // default
        if (settings.themeColors && Array.isArray(settings.themeColors) && settings.themeColors.length > 0) {
            colors = settings.themeColors;
        } else {
            const t = themes[settings.theme] || themes.purple;
            colors = t.gradient ? t.gradient.split(',').map(c => c.trim()) : [t.c1, t.c2];
        }
        thumbGrad = `linear-gradient(180deg, ${colors.join(', ')})`;
        trackBg = 'rgba(128,128,128,0.08)';
    }

    const width = isMain
        ? (settings.scrollbarSize || 14)
        : (settings.separateInternalSize ? settings.internalScrollbarSize : settings.scrollbarSize) || 14;

    const radius = settings.scrollbarRadius || 10;

    // Determine if text should show: main uses showText, internals use showTextInternal
    const showText = isMain
        ? settings.showText !== false
        : settings.showTextInternal !== false && settings.showText !== false;
    const text = showText ? (settings.scrollbarText || '').toUpperCase() : '';
    const textColor = settings.textColor || '#ffffff';

    return { thumbGrad, trackBg, width, radius, text, textColor };
}

// ── CustomScrollbar class ────────────────────────────────────
class CustomScrollbar {
    /**
     * @param {Element|Window} target
     * @param {Object} settings
     * @param {boolean} isMain - true = viewport scrollbar
     * @param {'x'|'y'} axis
     */
    constructor(target, settings, isMain, axis = 'y') {
        this.target  = target;
        this.isMain  = isMain;
        this.axis    = axis;
        this.settings = settings;
        this.dragging = false;
        this.dragStart = 0;
        this.dragStartScroll = 0;
        
        // Cache for massive performance
        this.cachedTotal = 0;
        this.cachedClient = 0;
        this.cachedTrackSize = 0;
        this.ro = null;

        this._createDOM();
        this._updateCache(); // Initial cache
        this._bindEvents();
        this.refresh(settings);
    }

    // ── DOM ──
    _createDOM() {
        this.track = document.createElement('div');
        this.track.className = TRACK_CLASS;

        this.thumb = document.createElement('div');
        this.thumb.className = THUMB_CLASS;

        this.label = document.createElement('span');
        this.label.className = LABEL_CLASS;

        this.thumb.appendChild(this.label);
        this.track.appendChild(this.thumb);

        if (this.isMain) {
            const css = this.axis === 'y'
                ? 'position:fixed!important;right:0!important;top:0!important;z-index:2147483647!important;'
                : 'position:fixed!important;bottom:0!important;left:0!important;z-index:2147483647!important;';
            this.track.style.cssText = css;
            document.documentElement.appendChild(this.track);
        } else {
            const css = this.axis === 'y'
                ? 'position:absolute!important;right:0!important;top:0!important;z-index:2147483646!important;'
                : 'position:absolute!important;bottom:0!important;left:0!important;z-index:2147483646!important;';
            this.track.style.cssText = css;
            if (getComputedStyle(this.target).position === 'static') {
                this.target.style.position = 'relative';
            }
            this.target.appendChild(this.track);
        }
    }

    // ── Styles ──
    _applyStyles() {
        const { thumbGrad, trackBg, width, radius, text, textColor } = getStyleValues(this.settings, this.isMain);

        // Remove previous animation classes
        Array.from(this.thumb.classList).forEach(cls => {
            if (cls.startsWith('sp-animated-')) {
                this.thumb.classList.remove(cls);
            }
        });
        
        const svgStyle = this.settings.animatedSvgStyle || 'none';
        if (svgStyle !== 'none') {
            this.thumb.classList.add(this.axis === 'y' ? `sp-animated-${svgStyle}` : `sp-animated-${svgStyle}-x`);
        }

        // Helper to force-set a style with !important
        const forceStyle = (el, prop, val) => el.style.setProperty(prop, val, 'important');

        if (this.axis === 'y') {
            Object.assign(this.track.style, {
                width: `${width}px`, background: trackBg,
                overflow: 'hidden', cursor: 'pointer',
                pointerEvents: 'auto'
            });
            forceStyle(this.track, 'border-radius', `${radius}px`);

            Object.assign(this.thumb.style, {
                background: thumbGrad,
                width: '100%', position: 'absolute', left: '0',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'grab', userSelect: 'none',
                transition: 'transform 0.15s ease-out, filter 0.2s, border-radius 0.2s',
                overflow: 'hidden', pointerEvents: 'auto',
                willChange: 'transform'
            });
            forceStyle(this.thumb, 'border-radius', `${radius}px`);

            Object.assign(this.label.style, {
                color: textColor,
                fontSize: '10px',
                fontWeight: 'bold',
                fontFamily: 'sans-serif',
                writingMode: 'vertical-rl',
                textOrientation: 'mixed',
                transform: 'rotate(180deg)',
                userSelect: 'none',
                pointerEvents: 'none',
                letterSpacing: '2px',
                overflow: 'hidden',
                maxHeight: '90%',
                flexShrink: '0',
                display: text ? 'block' : 'none'
            });
        } else {
            // Horizontal
            Object.assign(this.track.style, {
                height: `${width}px`, background: trackBg,
                overflow: 'hidden', cursor: 'pointer',
                pointerEvents: 'auto'
            });
            forceStyle(this.track, 'border-radius', `${radius}px`);

            Object.assign(this.thumb.style, {
                background: thumbGrad,
                height: '100%', position: 'absolute', top: '0',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'grab', userSelect: 'none',
                transition: 'transform 0.15s ease-out, filter 0.2s, border-radius 0.2s',
                overflow: 'hidden', pointerEvents: 'auto',
                willChange: 'transform'
            });
            forceStyle(this.thumb, 'border-radius', `${radius}px`);

            Object.assign(this.label.style, {
                color: textColor,
                fontSize: '10px',
                fontWeight: 'bold',
                fontFamily: 'sans-serif',
                whiteSpace: 'nowrap',
                userSelect: 'none',
                pointerEvents: 'none',
                letterSpacing: '2px',
                display: text ? 'block' : 'none'
            });
        }
        this.label.textContent = text;
    }

    // ── Layout Caching (No DOM Thrashing) ──
    _updateCache() {
        const body = document.body;
        if (this.axis === 'y') {
            if (this.isMain) {
                this.cachedTotal = Math.max(document.documentElement.scrollHeight, body ? body.scrollHeight : 0);
                this.cachedClient = window.innerHeight;
                this.cachedTrackSize = window.innerHeight;
            } else {
                this.cachedTotal = this.target.scrollHeight;
                this.cachedClient = this.target.clientHeight;
                this.cachedTrackSize = this.target.getBoundingClientRect().height;
            }
        } else {
            if (this.isMain) {
                this.cachedTotal = Math.max(document.documentElement.scrollWidth, body ? body.scrollWidth : 0);
                this.cachedClient = window.innerWidth;
                this.cachedTrackSize = window.innerWidth;
            } else {
                this.cachedTotal = this.target.scrollWidth;
                this.cachedClient = this.target.clientWidth;
                this.cachedTrackSize = this.target.getBoundingClientRect().width;
            }
        }
    }

    _info() {
        const body = document.body;
        if (this.axis === 'y') {
            return {
                pos: this.isMain ? (window.pageYOffset || document.documentElement.scrollTop || (body ? body.scrollTop : 0) || 0) : this.target.scrollTop,
                total: this.cachedTotal,
                client: this.cachedClient
            };
        } else {
            return {
                pos: this.isMain ? (window.pageXOffset || document.documentElement.scrollLeft || (body ? body.scrollLeft : 0) || 0) : this.target.scrollLeft,
                total: this.cachedTotal,
                client: this.cachedClient
            };
        }
    }

    _trackSize() {
        return this.cachedTrackSize;
    }

    // ── Update position ──
    _update() {
        const { pos, total, client } = this._info();
        const trackSize = this._trackSize();

        if (total <= client) { 
            if (this.track.style.display !== 'none') this.track.style.display = 'none'; 
            return; 
        }
        if (this.track.style.display !== 'block') this.track.style.display = 'block';

        const minThumb = this.settings.thumbMinSize || 40;
        const thumbSize = Math.max(minThumb, (client / total) * trackSize);
        const maxOffset = trackSize - thumbSize;
        const offset    = (pos / (total - client)) * maxOffset;

        // Solo actualizar el tamaño si realmente cambió (Ahorra MUCHÍSIMA CPU/Layout)
        if (this._lastThumbSize !== thumbSize) {
            this._lastThumbSize = thumbSize;
            if (this.axis === 'y') {
                this.track.style.height = `${trackSize}px`;
                this.thumb.style.height = `${thumbSize}px`;

                const text = this.label.textContent;
                if (text && this.label.style.display !== 'none') {
                    const fittingSize = thumbSize / (text.length * 1.25);
                    const fontSize = Math.min(12, Math.max(5, fittingSize));
                    this.label.style.fontSize = `${fontSize.toFixed(1)}px`;
                    this.label.style.visibility = (fittingSize < 5) ? 'hidden' : 'visible';
                }
            } else {
                this.track.style.width = `${trackSize}px`;
                this.thumb.style.width = `${thumbSize}px`;

                const text = this.label.textContent;
                if (text && this.label.style.display !== 'none') {
                    const fittingFontSize = thumbSize / (text.length * 0.65);
                    const fontSize = Math.min(11, Math.max(6, fittingFontSize));
                    this.label.style.fontSize = `${fontSize.toFixed(1)}px`;
                    this.label.style.visibility = (fittingFontSize < 6) ? 'hidden' : 'visible';
                }
            }
        }

        // Hardware Acceleration (GPU): Usar translate3d para forzar composición por GPU (0 coste CPU)
        if (this.axis === 'y') {
            this.thumb.style.transform = `translate3d(0, ${offset}px, 0)`;
        } else {
            this.thumb.style.transform = `translate3d(${offset}px, 0, 0)`;
        }
    }

    // ── Events ──
    _bindEvents() {
        let scrollTicking = false;
        this._onScroll = () => {
            if (!scrollTicking) {
                window.requestAnimationFrame(() => {
                    this._update();
                    scrollTicking = false;
                });
                scrollTicking = true;
            }
        };

        let resizeTicking = false;
        this._onResize = () => {
            if (!resizeTicking) {
                window.requestAnimationFrame(() => {
                    this._updateCache();
                    this._update();
                    resizeTicking = false;
                });
                resizeTicking = true;
            }
        };

        // Mutation / Resize Observer to avoid layout thrashing during scroll
        this.ro = new ResizeObserver(() => {
            this._updateCache();
            this._update();
        });

        if (this.isMain) {
            if (document.body) this.ro.observe(document.body);
            this.ro.observe(document.documentElement);
        } else {
            this.ro.observe(this.target);
        }

        if (this.isMain) {
            window.addEventListener('scroll', this._onScroll, { passive: true });
            document.addEventListener('scroll', this._onScroll, { passive: true });
            window.addEventListener('resize', this._onResize, { passive: true });
        } else {
            this.target.addEventListener('scroll', this._onScroll, { passive: true });
        }

        // Drag
        this._onMove = (e) => {
            if (!this.dragging) return;
            const { total, client } = this._info();
            const trackSize = this._trackSize();
            const thumbSize = Math.max(32, (client / total) * trackSize);
            const delta = (this.axis === 'y' ? e.clientY : e.clientX) - this.dragStart;
            const newPos = this.dragStartScroll + (delta / (trackSize - thumbSize)) * (total - client);
            if (this.isMain) {
                this.axis === 'y' ? window.scrollTo(0, newPos) : window.scrollTo(newPos, 0);
            } else {
                this.axis === 'y' ? (this.target.scrollTop = newPos) : (this.target.scrollLeft = newPos);
            }
        };

        this._onUp = () => {
            if (this.dragging) {
                this.dragging = false;
                this.thumb.style.cursor = 'grab';
                this.thumb.style.filter = '';
                this.thumb.style.transition = 'transform 0.15s ease-out, filter 0.2s, border-radius 0.2s';
                document.removeEventListener('mousemove', this._onMove, { passive: true });
                document.removeEventListener('mouseup', this._onUp);
            }
        };

        this.thumb.addEventListener('mousedown', (e) => {
            e.preventDefault();
            this.dragging = true;
            this.dragStart = this.axis === 'y' ? e.clientY : e.clientX;
            this.dragStartScroll = this._info().pos;
            this.thumb.style.cursor = 'grabbing';
            this.thumb.style.filter = 'brightness(0.85)';
            this.thumb.style.transition = 'filter 0.2s, border-radius 0.2s'; // Remove transform transition while dragging
            
            // OPTIMIZATION: Only bind global mousemove when dragging to save massive CPU
            document.addEventListener('mousemove', this._onMove, { passive: true });
            document.addEventListener('mouseup', this._onUp);
        });

        // Click track
        this.track.addEventListener('click', (e) => {
            if (this.thumb.contains(e.target)) return;
            const rect = this.track.getBoundingClientRect();
            const { total, client } = this._info();
            const trackSize = this._trackSize();
            
            const thumbSize = Math.max(this.settings.thumbMinSize || 40, (client / total) * trackSize);
            const maxOffset = trackSize - thumbSize;
            if (maxOffset <= 0) return;

            const clickPos = this.axis === 'y'
                ? (e.clientY - rect.top)
                : (e.clientX - rect.left);
            
            let targetOffset = clickPos - (thumbSize / 2);
            targetOffset = Math.max(0, Math.min(targetOffset, maxOffset));
            
            const newPos = (targetOffset / maxOffset) * (total - client);
            
            const startPos = this._info().pos;
            const distance = newPos - startPos;
            const duration = 700; // ms
            let startTime = null;

            const animateScroll = (currentTime) => {
                if (!startTime) startTime = currentTime;
                const timeElapsed = currentTime - startTime;
                const progress = Math.min(timeElapsed / duration, 1);
                
                // Ease-out expo: Arranca de inmediato (sin lag) y frena muy suavemente
                const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
                    
                const currentPos = startPos + (distance * ease);

                if (this.isMain) {
                    this.axis === 'y' ? window.scrollTo(0, currentPos) : window.scrollTo(currentPos, 0);
                } else {
                    this.axis === 'y' ? (this.target.scrollTop = currentPos) : (this.target.scrollLeft = currentPos);
                }

                if (timeElapsed < duration) {
                    requestAnimationFrame(animateScroll);
                }
            };

            requestAnimationFrame(animateScroll);
        });

        // Hover
        this.thumb.addEventListener('mouseenter', () => {
            if (!this.dragging) this.thumb.style.filter = 'brightness(1.2)';
        });
        this.thumb.addEventListener('mouseleave', () => {
            if (!this.dragging) this.thumb.style.filter = '';
        });
    }

    refresh(settings) {
        this.settings = settings;
        this._applyStyles();
        this._update();
    }

    destroy() {
        if (this.track.parentNode) this.track.parentNode.removeChild(this.track);
        if (this.isMain) {
            window.removeEventListener('scroll', this._onScroll);
            document.removeEventListener('scroll', this._onScroll);
            window.removeEventListener('resize', this._onResize);
        } else {
            this.target && this.target.removeEventListener('scroll', this._onScroll);
        }
        document.removeEventListener('mousemove', this._onMove);
        document.removeEventListener('mouseup',   this._onUp);
        if (this.ro) this.ro.disconnect();
    }
}

// ── Inject / remove global CSS ───────────────────────────────
function injectGlobalStyle() {
    let el = document.getElementById(STYLE_ID);
    if (!el) {
        el = document.createElement('style');
        el.id = STYLE_ID;
        (document.head || document.documentElement).appendChild(el);
    }
    el.textContent = `
        html { scrollbar-width: none !important; }
        html::-webkit-scrollbar { display:none!important; width:0!important; height:0!important; }
        .sp-hide-scroll { scrollbar-width: none !important; }
        .sp-hide-scroll::-webkit-scrollbar { display:none!important; width:0!important; height:0!important; }
    `;

    const SVG_EFFECTS = {
        stripes: { size: '40px 40px', duration: '1.5s', svg: "%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3ClinearGradient id='lg' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='rgba(255,255,255,0.3)'/%3E%3Cstop offset='1' stop-color='rgba(255,255,255,0)'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M0 40 L40 0 H20 L0 20 Z M40 40 V20 L20 40 Z' fill='url(%23lg)'/%3E%3C/svg%3E" },
        waves: { size: '40px 20px', duration: '2s', svg: "%3Csvg width='40' height='20' viewBox='0 0 40 20' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cfilter id='w'%3E%3CfeGaussianBlur stdDeviation='1'/%3E%3C/filter%3E%3C/defs%3E%3Cpath d='M0 10 Q10 0 20 10 T40 10' fill='none' stroke='rgba(255,255,255,0.4)' stroke-width='2' filter='url(%23w)'/%3E%3Cpath d='M0 10 Q10 0 20 10 T40 10' fill='none' stroke='rgba(255,255,255,0.8)' stroke-width='1'/%3E%3C/svg%3E" },
        dots: { size: '30px 30px', duration: '3s', svg: "%3Csvg width='30' height='30' viewBox='0 0 30 30' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cfilter id='d'%3E%3CfeGaussianBlur stdDeviation='0.5'/%3E%3C/filter%3E%3C/defs%3E%3Ccircle cx='5' cy='5' r='3' fill='rgba(255,255,255,0.5)' filter='url(%23d)'/%3E%3Ccircle cx='20' cy='15' r='1.5' fill='rgba(255,255,255,0.8)'/%3E%3Ccircle cx='10' cy='25' r='4' fill='rgba(255,255,255,0.3)' filter='url(%23d)'/%3E%3C/svg%3E" },
        stars: { size: '40px 40px', duration: '4s', svg: "%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cfilter id='s'%3E%3CfeGaussianBlur stdDeviation='1' result='b'/%3E%3CfeMerge%3E%3CfeMergeNode in='b'/%3E%3CfeMergeNode in='SourceGraphic'/%3E%3C/feMerge%3E%3C/filter%3E%3C/defs%3E%3Cpath d='M15 0 L18 12 L30 15 L18 18 L15 30 L12 18 L0 15 L12 12 Z' fill='rgba(255,255,255,0.5)' transform='scale(0.5) translate(10,10)' filter='url(%23s)'/%3E%3Cpath d='M15 0 L18 12 L30 15 L18 18 L15 30 L12 18 L0 15 L12 12 Z' fill='rgba(255,255,255,0.3)' transform='scale(0.3) translate(80,80)' filter='url(%23s)'/%3E%3C/svg%3E" },
        pokemon: { size: '30px 30px', duration: '1.5s', svg: "%3Csvg width='30' height='30' viewBox='0 0 30 30' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cfilter id='g'%3E%3CfeGaussianBlur stdDeviation='1'/%3E%3C/filter%3E%3C/defs%3E%3Cpath d='M3 15 A12 12 0 0 1 27 15 Z' fill='rgba(255,0,0,0.3)'/%3E%3Cpath d='M3 15 A12 12 0 0 0 27 15 Z' fill='rgba(255,255,255,0.2)'/%3E%3Ccircle cx='15' cy='15' r='12' fill='none' stroke='rgba(255,255,255,0.6)' stroke-width='2'/%3E%3Cline x1='3' y1='15' x2='27' y2='15' stroke='rgba(255,255,255,0.7)' stroke-width='2'/%3E%3Ccircle cx='15' cy='15' r='4' fill='rgba(0,0,0,0.5)' stroke='rgba(255,255,255,0.9)' stroke-width='1.5' filter='url(%23g)'/%3E%3Ccircle cx='15' cy='15' r='2' fill='rgba(255,255,255,1)'/%3E%3C/svg%3E" },
        wind: { size: '40px 40px', duration: '0.6s', svg: "%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cfilter id='w'%3E%3CfeGaussianBlur stdDeviation='1'/%3E%3C/filter%3E%3C/defs%3E%3Cpath d='M-10 10 Q10 10 20 0 M5 20 Q20 20 30 10 M-5 30 Q15 30 25 20' fill='none' stroke='rgba(255,255,255,0.5)' stroke-width='2.5' stroke-linecap='round' filter='url(%23w)'/%3E%3Cpath d='M-10 10 Q10 10 20 0 M5 20 Q20 20 30 10 M-5 30 Q15 30 25 20' fill='none' stroke='rgba(255,255,255,0.9)' stroke-width='1' stroke-linecap='round'/%3E%3C/svg%3E" },
        air: { size: '60px 40px', duration: '5s', svg: "%3Csvg width='60' height='40' viewBox='0 0 60 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cfilter id='c'%3E%3CfeGaussianBlur stdDeviation='2'/%3E%3C/filter%3E%3C/defs%3E%3Cpath d='M10 20 a10 10 0 0 1 10 -10 a15 15 0 0 1 20 0 a10 10 0 0 1 10 10' fill='rgba(255,255,255,0.15)' filter='url(%23c)'/%3E%3Cpath d='M-10 40 a10 10 0 0 1 10 -10 a15 15 0 0 1 20 0 a10 10 0 0 1 10 10' fill='rgba(255,255,255,0.2)' filter='url(%23c)'/%3E%3C/svg%3E" },
        fire: { size: '30px 40px', duration: '0.8s', svg: "%3Csvg width='30' height='40' viewBox='0 0 30 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cfilter id='f'%3E%3CfeGaussianBlur stdDeviation='2' result='blur'/%3E%3CfeMerge%3E%3CfeMergeNode in='blur'/%3E%3CfeMergeNode in='SourceGraphic'/%3E%3C/feMerge%3E%3C/filter%3E%3C/defs%3E%3Cpath d='M15 0 C20 15 30 25 15 40 C0 25 10 15 15 0 Z' fill='rgba(255,100,0,0.5)' filter='url(%23f)'/%3E%3Cpath d='M15 10 C18 20 22 28 15 40 C8 28 12 20 15 10 Z' fill='rgba(255,200,50,0.7)'/%3E%3C/svg%3E" },
        electric: { size: '40px 60px', duration: '0.4s', svg: "%3Csvg width='40' height='60' viewBox='0 0 40 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cfilter id='e'%3E%3CfeGaussianBlur stdDeviation='1.5' result='blur'/%3E%3CfeMerge%3E%3CfeMergeNode in='blur'/%3E%3CfeMergeNode in='SourceGraphic'/%3E%3C/feMerge%3E%3C/filter%3E%3C/defs%3E%3Cpath d='M20 0 L25 15 L15 25 L30 40 L10 45 L20 60' fill='none' stroke='rgba(255,255,255,0.6)' stroke-width='1.5' filter='url(%23e)'/%3E%3Cpath d='M20 0 L25 15 L15 25 L30 40 L10 45 L20 60' fill='none' stroke='rgba(200,220,255,0.9)' stroke-width='0.5'/%3E%3C/svg%3E" },
        matrix: { size: '30px 60px', duration: '2s', svg: "%3Csvg width='30' height='60' viewBox='0 0 30 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cfilter id='m'%3E%3CfeGaussianBlur stdDeviation='1' result='blur'/%3E%3CfeMerge%3E%3CfeMergeNode in='blur'/%3E%3CfeMergeNode in='SourceGraphic'/%3E%3C/feMerge%3E%3C/filter%3E%3C/defs%3E%3Ctext x='5' y='15' fill='rgba(150,255,150,0.8)' font-family='monospace' font-size='12' font-weight='bold' filter='url(%23m)'%3E0%3C/text%3E%3Ctext x='5' y='35' fill='rgba(200,255,200,0.9)' font-family='monospace' font-size='12' font-weight='bold' filter='url(%23m)'%3E1%3C/text%3E%3Ctext x='5' y='55' fill='rgba(100,255,100,0.5)' font-family='monospace' font-size='12' font-weight='bold' filter='url(%23m)'%3E0%3C/text%3E%3Ctext x='18' y='25' fill='rgba(100,255,100,0.6)' font-family='monospace' font-size='10' filter='url(%23m)'%3E1%3C/text%3E%3Ctext x='18' y='45' fill='rgba(150,255,150,0.4)' font-family='monospace' font-size='10' filter='url(%23m)'%3E0%3C/text%3E%3C/svg%3E" },
        hearts: { size: '40px 40px', duration: '3s', svg: "%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cfilter id='h'%3E%3CfeGaussianBlur stdDeviation='1.5' result='blur'/%3E%3CfeMerge%3E%3CfeMergeNode in='blur'/%3E%3CfeMergeNode in='SourceGraphic'/%3E%3C/feMerge%3E%3C/filter%3E%3C/defs%3E%3Cpath d='M20 15 A7 7 0 0 0 6 15 Q6 23 20 35 Q34 23 34 15 A7 7 0 0 0 20 15' fill='rgba(255,100,150,0.5)' filter='url(%23h)'/%3E%3Cpath d='M20 15 A7 7 0 0 0 6 15 Q6 23 20 35 Q34 23 34 15 A7 7 0 0 0 20 15' fill='rgba(255,150,200,0.9)' transform='scale(0.8) translate(5,5)'/%3E%3C/svg%3E" },
        snow: { size: '40px 40px', duration: '4s', svg: "%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cfilter id='sn'%3E%3CfeGaussianBlur stdDeviation='0.8'/%3E%3C/filter%3E%3C/defs%3E%3Cpath d='M10 5 L10 15 M5 10 L15 10 M7 7 L13 13 M7 13 L13 7' stroke='rgba(255,255,255,0.7)' stroke-width='1.5' stroke-linecap='round' filter='url(%23sn)'/%3E%3Ccircle cx='30' cy='20' r='1.5' fill='rgba(255,255,255,0.4)' filter='url(%23sn)'/%3E%3Ccircle cx='20' cy='35' r='2.5' fill='rgba(255,255,255,0.6)' filter='url(%23sn)'/%3E%3C/svg%3E" },
        leaves: { size: '50px 50px', duration: '4s', svg: "%3Csvg width='50' height='50' viewBox='0 0 50 50' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cfilter id='l'%3E%3CfeGaussianBlur stdDeviation='1'/%3E%3C/filter%3E%3C/defs%3E%3Cpath d='M10 10 Q25 0 35 15 Q25 30 10 10' fill='rgba(150,255,100,0.4)' transform='rotate(45 20 15)' filter='url(%23l)'/%3E%3Cpath d='M20 30 Q30 25 35 35 Q30 45 20 30' fill='rgba(200,255,50,0.3)' transform='rotate(-20 25 35)' filter='url(%23l)'/%3E%3C/svg%3E" },
        honeycomb: { size: '30px 52px', duration: '3s', svg: "%3Csvg width='30' height='52' viewBox='0 0 30 52' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cfilter id='hc'%3E%3CfeGaussianBlur stdDeviation='0.5'/%3E%3C/filter%3E%3C/defs%3E%3Cpolygon points='15,0 30,8.6 30,25.9 15,34.6 0,25.9 0,8.6' fill='rgba(255,200,0,0.1)' stroke='rgba(255,200,0,0.4)' stroke-width='1.5' filter='url(%23hc)'/%3E%3Cpolygon points='15,34.6 30,43.3 30,60.6 15,69.2 0,60.6 0,43.3' fill='none' stroke='rgba(255,200,0,0.2)' stroke-width='1' filter='url(%23hc)'/%3E%3C/svg%3E" },
        zigzag: { size: '20px 40px', duration: '2s', svg: "%3Csvg width='20' height='40' viewBox='0 0 20 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cfilter id='z'%3E%3CfeGaussianBlur stdDeviation='1' result='b'/%3E%3CfeMerge%3E%3CfeMergeNode in='b'/%3E%3CfeMergeNode in='SourceGraphic'/%3E%3C/feMerge%3E%3C/filter%3E%3C/defs%3E%3Cpath d='M0 10 L10 20 L20 10 M0 30 L10 40 L20 30' fill='none' stroke='rgba(255,255,255,0.4)' stroke-width='2' filter='url(%23z)'/%3E%3C/svg%3E" },
        checkers: { size: '20px 20px', duration: '1.5s', svg: "%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Crect x='0' y='0' width='10' height='10' fill='rgba(255,255,255,0.2)'/%3E%3Crect x='10' y='10' width='10' height='10' fill='rgba(255,255,255,0.2)'/%3E%3Crect x='0' y='10' width='10' height='10' fill='rgba(0,0,0,0.1)'/%3E%3Crect x='10' y='0' width='10' height='10' fill='rgba(0,0,0,0.1)'/%3E%3C/svg%3E" },
        triangles: { size: '30px 30px', duration: '2.5s', svg: "%3Csvg width='30' height='30' viewBox='0 0 30 30' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cfilter id='t'%3E%3CfeGaussianBlur stdDeviation='0.5'/%3E%3C/filter%3E%3C/defs%3E%3Cpolygon points='15,5 25,25 5,25' fill='none' stroke='rgba(255,255,255,0.4)' stroke-width='1.5' filter='url(%23t)'/%3E%3Cpolygon points='15,10 20,20 10,20' fill='rgba(255,255,255,0.3)'/%3E%3C/svg%3E" },
        confetti: { size: '50px 50px', duration: '2s', svg: "%3Csvg width='50' height='50' viewBox='0 0 50 50' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cfilter id='cf'%3E%3CfeGaussianBlur stdDeviation='0.8'/%3E%3C/filter%3E%3C/defs%3E%3Crect x='10' y='10' width='4' height='12' fill='rgba(255,50,100,0.6)' transform='rotate(45 12 15)' filter='url(%23cf)'/%3E%3Ccircle cx='35' cy='25' r='4' fill='rgba(50,200,255,0.6)' filter='url(%23cf)'/%3E%3Cpolygon points='20,35 28,45 12,45' fill='rgba(255,200,50,0.6)' filter='url(%23cf)'/%3E%3Crect x='40' y='5' width='6' height='6' fill='rgba(100,255,100,0.6)' transform='rotate(20 43 8)' filter='url(%23cf)'/%3E%3C/svg%3E" },
        dna: { size: '40px 60px', duration: '2.5s', svg: "%3Csvg width='40' height='60' viewBox='0 0 40 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cfilter id='dna'%3E%3CfeGaussianBlur stdDeviation='1.5' result='blur'/%3E%3CfeMerge%3E%3CfeMergeNode in='blur'/%3E%3CfeMergeNode in='SourceGraphic'/%3E%3C/feMerge%3E%3C/filter%3E%3C/defs%3E%3Cg filter='url(%23dna)'%3E%3Cpath d='M10 0 C25 15 25 25 10 40 C-5 55 -5 65 10 80' fill='none' stroke='rgba(150,200,255,0.6)' stroke-width='2.5'/%3E%3Cpath d='M30 0 C15 15 15 25 30 40 C45 55 45 65 30 80' fill='none' stroke='rgba(255,150,200,0.6)' stroke-width='2.5'/%3E%3Cline x1='14' y1='8' x2='26' y2='8' stroke='rgba(255,255,255,0.4)' stroke-width='1.5'/%3E%3Cline x1='19' y1='20' x2='21' y2='20' stroke='rgba(255,255,255,0.4)' stroke-width='1.5'/%3E%3Cline x1='14' y1='32' x2='26' y2='32' stroke='rgba(255,255,255,0.4)' stroke-width='1.5'/%3E%3Cline x1='11' y1='44' x2='29' y2='44' stroke='rgba(255,255,255,0.4)' stroke-width='1.5'/%3E%3C/g%3E%3C/svg%3E" },
        radar: { size: '50px 50px', duration: '2s', svg: "%3Csvg width='50' height='50' viewBox='0 0 50 50' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3CradialGradient id='r'%3E%3Cstop offset='0' stop-color='rgba(0,255,100,0.5)'/%3E%3Cstop offset='1' stop-color='rgba(0,255,100,0)'/%3E%3C/radialGradient%3E%3Cfilter id='rf'%3E%3CfeGaussianBlur stdDeviation='1'/%3E%3C/filter%3E%3C/defs%3E%3Ccircle cx='25' cy='25' r='24' fill='none' stroke='rgba(0,255,100,0.3)' stroke-width='1' filter='url(%23rf)'/%3E%3Ccircle cx='25' cy='25' r='16' fill='none' stroke='rgba(0,255,100,0.3)' stroke-width='1' filter='url(%23rf)'/%3E%3Ccircle cx='25' cy='25' r='8' fill='none' stroke='rgba(0,255,100,0.3)' stroke-width='1' filter='url(%23rf)'/%3E%3Cpath d='M25 25 L50 25 A25 25 0 0 0 25 0 Z' fill='url(%23r)'/%3E%3Ccircle cx='35' cy='15' r='2' fill='rgba(0,255,100,0.9)' filter='url(%23rf)'/%3E%3Ccircle cx='20' cy='35' r='1.5' fill='rgba(0,255,100,0.6)' filter='url(%23rf)'/%3E%3C/svg%3E" },
        viborita: { size: '20px 40px', duration: '1s', svg: "%3Csvg width='20' height='40' viewBox='0 0 20 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M10 0 C25 13.3 0 26.6 10 40' fill='none' stroke='rgba(50,220,100,0.8)' stroke-width='3' stroke-linecap='round'/%3E%3Ccircle cx='10' cy='20' r='1' fill='rgba(255,255,255,0.8)'/%3E%3C/svg%3E" }
    };

    let svgStyles = '';
    for (const [name, props] of Object.entries(SVG_EFFECTS)) {
        let y1 = '0', y2 = props.size.split(' ')[1];
        let x1 = '0', x2 = props.size.split(' ')[0];
        
        if (['dots', 'stars', 'snow', 'confetti'].includes(name)) {
            y2 = props.size.split(' ')[1]; x2 = props.size.split(' ')[0];
        } else if (name === 'fire') {
            y1 = props.size.split(' ')[1]; y2 = '0';
            x1 = '0'; x2 = '0';
        } else if (name === 'radar' || name === 'checkers') {
            x2 = '-' + props.size.split(' ')[0];
            y2 = '-' + props.size.split(' ')[1];
        } else if (name === 'matrix') {
            y1 = '-' + props.size.split(' ')[1]; y2 = '0';
        } else if (name === 'electric' || name === 'dna') {
            y2 = props.size.split(' ')[1]; x2 = props.size.split(' ')[0];
        }

        svgStyles += `
            .sp-animated-${name}::before, .sp-animated-${name}-x::before {
                content: ''; position: absolute; top: 0; left: 0; right: 0; bottom: 0;
                background-image: url("data:image/svg+xml,${props.svg}");
                background-size: ${props.size}; pointer-events: none; border-radius: inherit;
            }
            .sp-animated-${name}::before { animation: sp-anim-${name} ${props.duration} linear infinite; }
            .sp-animated-${name}-x::before { animation: sp-anim-${name}-x ${props.duration} linear infinite; }
            @keyframes sp-anim-${name} { 0% { background-position: ${x1} ${y1}; } 100% { background-position: ${x1} ${y2}; } }
            @keyframes sp-anim-${name}-x { 0% { background-position: ${x1} ${y1}; } 100% { background-position: ${x2} ${y1}; } }
        `;
    }
    el.textContent += svgStyles;
}

function removeGlobalStyle() {
    const el = document.getElementById(STYLE_ID);
    if (el) el.remove();
}

// ── Detect scrollable axes for an element ────────────────────
function getScrollAxes(el) {
    if (el === document.documentElement || el === document.body) return null;
    if (el.classList && el.classList.contains(TRACK_CLASS)) return null;
    if (el.classList && el.classList.contains(THUMB_CLASS)) return null;

    const s = getComputedStyle(el);
    const types = ['auto', 'scroll', 'overlay'];
    const hasY = types.includes(s.overflowY) && el.scrollHeight > el.clientHeight + 2;
    const hasX = types.includes(s.overflowX) && el.scrollWidth  > el.clientWidth  + 2;
    return (hasY || hasX) ? { y: hasY, x: hasX } : null;
}

// ── Attach custom scrollbar(s) to an internal element ────────
function attachInternal(el, settings) {
    if (internalScrollbars.has(el)) return;
    const axes = getScrollAxes(el);
    if (!axes) return;

    el.setAttribute(PROCESSED_ATTR, '1');
    el.classList.add('sp-hide-scroll');

    const instances = [];
    if (axes.y) instances.push(new CustomScrollbar(el, settings, false, 'y'));
    if (axes.x) instances.push(new CustomScrollbar(el, settings, false, 'x'));

    internalScrollbars.set(el, instances);
}

function scanInternals(settings) {
    const selector = 'div, section, article, aside, main, ul, ol, pre, textarea, form, blockquote';
    document.querySelectorAll(selector).forEach(el => {
        if (!internalScrollbars.has(el) && getScrollAxes(el)) {
            attachInternal(el, settings);
        }
    });
}

// ── Enable / Disable ─────────────────────────────────────────
function enable(settings) {
    injectGlobalStyle();

    if (!mainScrollbar) {
        mainScrollbar = new CustomScrollbar(window, settings, true, 'y');
    } else {
        mainScrollbar.refresh(settings);
    }

    if (settings.enableInternalScrollbars) {
        // Refresh existing internals first
        for (const [, instances] of internalScrollbars) {
            for (const sb of instances) sb.refresh(settings);
        }

        // Then scan for new ones
        scanInternals(settings);
    } else {
        // Destroy all existing internal scrollbars if disabled
        for (const [el, instances] of internalScrollbars) {
            for (const sb of instances) sb.destroy();
            el.classList.remove('sp-hide-scroll');
            el.removeAttribute(PROCESSED_ATTR);
        }
        internalScrollbars.clear();
    }
}

function disable() {
    removeGlobalStyle();

    if (mainScrollbar) { mainScrollbar.destroy(); mainScrollbar = null; }

    for (const [el, instances] of internalScrollbars) {
        for (const sb of instances) sb.destroy();
        el.classList.remove('sp-hide-scroll');
        el.removeAttribute(PROCESSED_ATTR);
    }
    internalScrollbars.clear();
}

// ── Observers ────────────────────────────────────────────────
let scanTimeout = null;
function debouncedScan(settings) {
    if (scanTimeout) clearTimeout(scanTimeout);
    scanTimeout = setTimeout(() => {
        if (settings.enableInternalScrollbars) scanInternals(settings);
    }, 500); // 500ms for heavy DOM scanning
}

let updateRequested = false;
function requestSmoothUpdate(settings) {
    if (!updateRequested) {
        updateRequested = true;
        requestAnimationFrame(() => {
            updateRequested = false;
            if (mainScrollbar) mainScrollbar._update();
            if (settings.enableInternalScrollbars) {
                for (const [, instances] of internalScrollbars) {
                    for (const sb of instances) sb._update();
                }
            }
        });
    }
}

const observer = new MutationObserver(() => {
    if (currentSettings && currentSettings.extensionEnabled) {
        debouncedScan(currentSettings);
        requestSmoothUpdate(currentSettings);
    }
});
observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });

// ── Apply settings ───────────────────────────────────────────
function applySettings(settings) {
    currentSettings = settings;
    settings.extensionEnabled ? enable(settings) : disable();
}

// ── Build settings object ────────────────────────────────────
function buildSettings(result) {
    return {
        extensionEnabled:            result.extensionEnabled !== false,
        showText:                    result.showText !== false,
        showTextInternal:            result.showTextInternal !== false,
        scrollbarText:               result.scrollbarText || '',
        textColor:                   result.textColor || '#ffffff',
        theme:                       result.theme || 'purple',
        themeColors:                 result.themeColors || null,
        syncBrowserTheme:            result.syncBrowserTheme || false,
        browserThemeColors:          result.browserThemeColors || null,
        advancedColorsEnabled:       result.advancedColorsEnabled || false,
        trackColor:                  result.trackColor || '#141418',
        trackColor2:                 result.trackColor2 || '#141418',
        thumbColor1:                 result.thumbColor1 || '#a855f7',
        thumbColor2:                 result.thumbColor2 || '#3b82f6',
        advancedThumbGradientString: result.advancedThumbGradientString || null,
        advancedTrackGradientString: result.advancedTrackGradientString || null,
        scrollbarSize:               result.scrollbarSize || 14,
        scrollbarRadius:             result.scrollbarRadius || 10,
        separateInternalSize:        result.separateInternalSize || false,
        internalScrollbarSize:       result.internalScrollbarSize || 8,
        thumbMinSize:                result.thumbMinSize || 40,
        enableInternalScrollbars:    result.enableInternalScrollbars === true,
        animatedSvgStyle:            result.animatedSvgStyle || (result.animatedBgEnabled ? 'stripes' : 'none')
    };
}

const STORAGE_KEYS = [
    'extensionEnabled','showText','showTextInternal','scrollbarText','textColor','theme','themeColors','syncBrowserTheme',
    'browserThemeColors','advancedColorsEnabled','trackColor','trackColor2',
    'thumbColor1','thumbColor2','advancedThumbGradientString','advancedTrackGradientString',
    'scrollbarSize','scrollbarRadius','separateInternalSize','internalScrollbarSize','thumbMinSize',
    'showTextInternal','enableInternalScrollbars','animatedSvgStyle'
];

// ── Init ─────────────────────────────────────────────────────
chrome.storage.local.get(STORAGE_KEYS, (result) => {
    applySettings(buildSettings(result));
});

// ── Live update ──────────────────────────────────────────────
chrome.storage.onChanged.addListener((changes, ns) => {
    if (ns === 'local') {
        chrome.storage.local.get(STORAGE_KEYS, (result) => {
            applySettings(buildSettings(result));
        });
    }
});
