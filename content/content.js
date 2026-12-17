// ============================================================
// Scrollbar Chroma - DOM Custom Scrollbar Engine v3
// Features: Shadow DOM isolation, Y + X axes, internal panels,
// pointer capture, auto-hide, glass mode, domain exclusions
// ============================================================

(() => {
    if (window.__scrollbarChromaLoaded) return;
    window.__scrollbarChromaLoaded = true;

    const ROOT_ID = 'sc-chroma-root';
    const GLOBAL_STYLE_ID = 'sc-global-hide-scroll';
    const TRACK_CLASS = 'sp-track';
    const THUMB_CLASS = 'sp-thumb';
    const LABEL_CLASS = 'sp-label';
    const Presets = globalThis.ScrollbarChromaPresets;

    const FALLBACK_THEMES = {
        chroma:      ['#a855f7', '#3b82f6'],
        purple:      ['#c84e89', '#F15F79'],
        sunset:      ['#f97316', '#eab308'],
        emerald:     ['#10b981', '#06b6d4'],
        ruby:        ['#ef4444', '#ec4899'],
        rainbow:     ['red', 'orange', 'yellow', 'green', 'blue', 'indigo', 'violet'],
        ocean:       ['#0ea5e9', '#1e3a8a'],
        forest:      ['#84cc16', '#065f46'],
        aurora:      ['#00ff87', '#60efff'],
        fire:        ['#facc15', '#ef4444'],
        cherry:      ['#fbcfe8', '#d946ef'],
        starry:      ['#94a3b8', '#172554'],
        cyberpunk:   ['#0ff', '#f0f'],
        gold:        ['#fbbf24', '#78350f'],
        lavender:    ['#e879f9', '#c084fc'],
        matrix:      ['#22c55e', '#000000'],
        monochrome:  ['#ffffff', '#000000'],
        vampire:     ['#ef4444', '#000000'],
        cottoncandy: ['#67e8f9', '#f9a8d4'],
        volcano:     ['#ea580c', '#000000'],
        ice:         ['#ffffff', '#bae6fd']
    };

    const BASE_SHADOW_CSS = `
        :host {
            all: initial;
            position: fixed;
            inset: 0;
            pointer-events: none;
            z-index: 2147483647;
        }
        .${TRACK_CLASS} {
            box-sizing: border-box;
            position: fixed;
            overflow: hidden;
            cursor: pointer;
            pointer-events: auto;
            touch-action: none;
            transition: opacity 0.25s ease;
        }
        .${TRACK_CLASS}.sp-autohide {
            opacity: 0.16;
        }
        .${TRACK_CLASS}.sp-autohide.sp-active,
        .${TRACK_CLASS}.sp-autohide:hover {
            opacity: 1;
        }
        .${THUMB_CLASS} {
            box-sizing: border-box;
            position: absolute;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: grab;
            user-select: none;
            overflow: hidden;
            pointer-events: auto;
            touch-action: none;
            transition: transform 0.1s ease-out, filter 0.2s, border-radius 0.2s;
        }
        .${LABEL_CLASS} {
            position: relative;
            z-index: 2;
            font-weight: 700;
            font-family: system-ui, -apple-system, sans-serif;
            user-select: none;
            pointer-events: none;
            letter-spacing: 2px;
            overflow: hidden;
            flex-shrink: 0;
            line-height: 1;
        }
        :host(.sp-paused) .${THUMB_CLASS}::before,
        :host(.sp-paused) .${THUMB_CLASS}::after,
        .${TRACK_CLASS}.sp-autohide:not(.sp-active):not(:hover) .${THUMB_CLASS}::before,
        .${TRACK_CLASS}.sp-autohide:not(.sp-active):not(:hover) .${THUMB_CLASS}::after {
            animation-play-state: paused !important;
        }
    `;

    let currentSettings = null;
    let rawStorageState = {};
    let shadowHost = null;
    let shadowRoot = null;
    let shadowStyleEl = null;
    let currentInjectedEffect = null;
    let currentInjectedVariant = null;
    let currentInjectedGlass = null;

    let mainScrollbarY = null;
    let mainScrollbarX = null;
    const internalScrollbars = new Map(); // element -> CustomScrollbar[]
    const hiddenInternalElements = new Set();
    const pendingMutationRoots = new Set();
    const pendingScrollTargets = new Set();

    let bodyObserved = false;
    let docScrollBound = false;
    let mainObserversBound = false;
    let mainResizeObserver = null;
    let mainScrollRaf = false;
    let mainResizeRaf = false;
    let domBodyListenerBound = false;
    let internalObserverActive = false;
    let pendingDocScrollAll = false;
    let fullRescanPending = false;

    function isHostExcluded(host, excludedList) {
        if (!host || !Array.isArray(excludedList)) return false;
        const lower = host.toLowerCase();
        return excludedList.some(d => lower === d || lower.endsWith(`.${d}`));
    }

    // ── Compute style values from settings ──────────────────────
    function getStyleValues(settings, isMain, axis) {
        const gradDir = axis === 'y' ? '180deg' : '90deg';
        let thumbGrad, trackBg;
        let c1 = '#a855f7';
        let c2 = '#3b82f6';

        if (settings.advancedColorsEnabled) {
            c1 = settings.thumbColor1 || '#a855f7';
            c2 = settings.thumbColor2 || '#3b82f6';
            if (settings.advancedThumbGradientString) {
                const parts = settings.advancedThumbGradientString.split(',').map(s => s.trim()).filter(Boolean);
                if (parts.length) {
                    c1 = parts[0];
                    c2 = parts[parts.length - 1];
                }
                thumbGrad = `linear-gradient(${gradDir}, ${settings.advancedThumbGradientString})`;
            } else {
                thumbGrad = `linear-gradient(${gradDir}, ${c1}, ${c2})`;
            }

            if (settings.advancedTrackGradientString) {
                trackBg = `linear-gradient(${gradDir}, ${settings.advancedTrackGradientString})`;
            } else {
                const tc1 = settings.trackColor || '#141418';
                const tc2 = settings.trackColor2 || tc1;
                trackBg = tc1 === tc2 ? tc1 : `linear-gradient(${gradDir}, ${tc1}, ${tc2})`;
            }
        } else if (settings.syncBrowserTheme && settings.browserThemeColors?.c1 && settings.browserThemeColors?.c2) {
            c1 = settings.browserThemeColors.c1;
            c2 = settings.browserThemeColors.c2;
            thumbGrad = `linear-gradient(${gradDir}, ${c1}, ${c2})`;
            trackBg = 'rgba(128,128,128,0.1)';
        } else {
            let colors = FALLBACK_THEMES.chroma;
            if (Array.isArray(settings.themeColors) && settings.themeColors.length > 0) {
                colors = settings.themeColors;
            } else {
                const key = (settings.theme || 'chroma').toLowerCase();
                colors = FALLBACK_THEMES[key] || FALLBACK_THEMES.chroma;
            }
            c1 = colors[0];
            c2 = colors[colors.length - 1];
            thumbGrad = colors.length === 1
                ? colors[0]
                : `linear-gradient(${gradDir}, ${colors.join(', ')})`;
            trackBg = 'rgba(128,128,128,0.08)';
        }

        const width = isMain
            ? (settings.scrollbarSize ?? 14)
            : (settings.separateInternalSize ? (settings.internalScrollbarSize ?? 8) : (settings.scrollbarSize ?? 14));

        const radius = settings.scrollbarRadius ?? 10;

        const showText = isMain
            ? settings.showText !== false
            : (settings.showTextInternal !== false && settings.showText !== false);
        const text = showText ? (settings.scrollbarText || '').toUpperCase() : '';
        const textColor = settings.textColor || '#ffffff';

        return { thumbGrad, trackBg, c1, c2, width, radius, text, textColor };
    }

    function ensureShadowRoot(settings) {
        if (!shadowHost) {
            shadowHost = document.createElement('div');
            shadowHost.id = ROOT_ID;
            shadowRoot = shadowHost.attachShadow({ mode: 'open' });
            shadowStyleEl = document.createElement('style');
            shadowRoot.appendChild(shadowStyleEl);
            document.documentElement.appendChild(shadowHost);
            shadowHost.classList.toggle('sp-paused', Boolean(document.hidden));
        } else if (!shadowHost.isConnected) {
            document.documentElement.appendChild(shadowHost);
        }

        const svgStyle = settings?.animatedSvgStyle;
        const nextEffect = Presets ? Presets.resolveEffectId(svgStyle) : (svgStyle || 'none');
        const nextVariant = settings?.styleVariant || 'default';
        const nextGlass = Boolean(settings?.glassEffect);

        if (
            currentInjectedEffect !== nextEffect ||
            currentInjectedVariant !== nextVariant ||
            currentInjectedGlass !== nextGlass
        ) {
            currentInjectedEffect = nextEffect;
            currentInjectedVariant = nextVariant;
            currentInjectedGlass = nextGlass;
            const variantCss = Presets?.buildVariantCss
                ? Presets.buildVariantCss(nextVariant, nextGlass)
                : (Presets?.STYLE_VARIANT_CSS || '');
            const effectCss = Presets ? Presets.buildEffectCss(nextEffect, `.${THUMB_CLASS}`) : '';
            shadowStyleEl.textContent = BASE_SHADOW_CSS + variantCss + effectCss;
        }
    }

    function removeShadowRoot() {
        if (shadowHost) {
            shadowHost.remove();
            shadowHost = null;
            shadowRoot = null;
            shadowStyleEl = null;
            currentInjectedEffect = null;
            currentInjectedVariant = null;
            currentInjectedGlass = null;
        }
    }

    // ── Inject / remove native scrollbar hiding CSS ─────────────
    function injectGlobalStyle() {
        let el = document.getElementById(GLOBAL_STYLE_ID);
        if (!el) {
            el = document.createElement('style');
            el.id = GLOBAL_STYLE_ID;
            el.textContent = `
                html, body { scrollbar-width: none !important; }
                html::-webkit-scrollbar, body::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                .sp-hide-scroll { scrollbar-width: none !important; }
                .sp-hide-scroll::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
            `;
            (document.head || document.documentElement).appendChild(el);
        }
    }

    function removeGlobalStyle() {
        const el = document.getElementById(GLOBAL_STYLE_ID);
        if (el) el.remove();
    }

    // ── CustomScrollbar class ───────────────────────────────────
    class CustomScrollbar {
        constructor(target, settings, isMain, axis = 'y') {
            this.target = target;
            this.isMain = isMain;
            this.axis = axis;
            this.settings = settings;

            this.dragging = false;
            this.activePointerId = null;
            this.dragStart = 0;
            this.dragStartScroll = 0;
            this.clickAnimRaf = null;
            this.idleTimer = null;

            this.cachedTotal = 0;
            this.cachedClient = 0;
            this.cachedBaseTrackSize = 0;
            this.cachedRect = null;
            this._lastThumbSize = -1;
            this._lastTrackSize = -1;
            this._lastOffset = NaN;
            this._lastTop = '';
            this._lastLeft = '';
            this._lastDisplay = '';

            this._createDOM();
            this._applyStyles();
            this._updateCache();
            this._bindEvents();
            this._update();
        }

        _createDOM() {
            this.track = document.createElement('div');
            this.track.className = TRACK_CLASS;

            this.thumb = document.createElement('div');
            this.thumb.className = THUMB_CLASS;

            this.label = document.createElement('span');
            this.label.className = LABEL_CLASS;

            this.thumb.appendChild(this.label);
            this.track.appendChild(this.thumb);

            ensureShadowRoot(this.settings);
            shadowRoot.appendChild(this.track);
        }

        _wakeAutoHide() {
            if (!this.settings.autoHide) return;
            this.track.classList.add('sp-active');
            clearTimeout(this.idleTimer);
            if (!this.dragging) {
                this.idleTimer = setTimeout(() => {
                    this.track.classList.remove('sp-active');
                }, 1400);
            }
        }

        _applyStyles() {
            const { thumbGrad, trackBg, c1, c2, width, radius, text, textColor } = getStyleValues(
                this.settings,
                this.isMain,
                this.axis
            );

            Array.from(this.thumb.classList).forEach(cls => {
                if (cls.startsWith('sp-animated-')) this.thumb.classList.remove(cls);
            });
            Array.from(this.track.classList).forEach(cls => {
                if (cls.startsWith('sp-variant-') || cls.startsWith('sp-axis-')) {
                    this.track.classList.remove(cls);
                }
            });

            this.track.classList.add(`sp-axis-${this.axis}`);
            if (this.settings.styleVariant && this.settings.styleVariant !== 'default') {
                this.track.classList.add(`sp-variant-${this.settings.styleVariant}`);
            }

            const svgStyle = Presets
                ? Presets.resolveEffectId(this.settings.animatedSvgStyle)
                : (this.settings.animatedSvgStyle || 'none');
            if (svgStyle !== 'none') {
                this.thumb.classList.add(this.axis === 'y' ? `sp-animated-${svgStyle}` : `sp-animated-${svgStyle}-x`);
            }

            this.thumb.classList.toggle('sp-glass', Boolean(this.settings.glassEffect));
            this.track.classList.toggle('sp-autohide', Boolean(this.settings.autoHide));
            if (!this.settings.autoHide) {
                clearTimeout(this.idleTimer);
                this.track.classList.remove('sp-active');
            }

            this.track.style.setProperty('--sc-c1', c1);
            this.track.style.setProperty('--sc-c2', c2);
            this.track.style.zIndex = this.isMain ? '2147483647' : '2147483646';
            this.track.style.background = trackBg;
            this.track.style.borderRadius = `${radius}px`;

            if (thumbGrad.startsWith('linear-gradient')) {
                this.thumb.style.backgroundColor = '';
                this.thumb.style.backgroundImage = thumbGrad;
            } else {
                this.thumb.style.backgroundImage = 'none';
                this.thumb.style.backgroundColor = thumbGrad;
            }
            this.thumb.style.borderRadius = `${radius}px`;

            if (this.axis === 'y') {
                this.track.style.width = `${width}px`;
                this.track.style.height = '';
                if (this.isMain) {
                    this.track.style.top = '0px';
                    this.track.style.right = '0px';
                    this.track.style.left = '';
                    this.track.style.bottom = '';
                }
                this.thumb.style.width = '100%';
                this.thumb.style.left = '0';
                this.thumb.style.top = '0';

                Object.assign(this.label.style, {
                    color: textColor,
                    writingMode: 'vertical-rl',
                    textOrientation: 'mixed',
                    transform: 'rotate(180deg)',
                    whiteSpace: 'nowrap',
                    maxHeight: '90%',
                    maxWidth: '',
                    display: text ? 'block' : 'none'
                });
            } else {
                this.track.style.height = `${width}px`;
                this.track.style.width = '';
                if (this.isMain) {
                    this.track.style.bottom = '0px';
                    this.track.style.left = '0px';
                    this.track.style.top = '';
                    this.track.style.right = '';
                }
                this.thumb.style.height = '100%';
                this.thumb.style.top = '0';
                this.thumb.style.left = '0';

                Object.assign(this.label.style, {
                    color: textColor,
                    writingMode: 'horizontal-tb',
                    textOrientation: '',
                    transform: 'none',
                    whiteSpace: 'nowrap',
                    maxWidth: '90%',
                    maxHeight: '',
                    display: text ? 'block' : 'none'
                });
            }

            this.label.textContent = text;
            this._lastThumbSize = -1;
            this._lastTrackSize = -1;
            this._lastOffset = NaN;
            this._lastTop = '';
            this._lastLeft = '';
        }

        _hasSiblingAxisVisible() {
            if (this.isMain) {
                const other = this.axis === 'y' ? mainScrollbarX : mainScrollbarY;
                return Boolean(other && other.cachedTotal > other.cachedClient + 2);
            }
            const pair = internalScrollbars.get(this.target);
            if (!pair || pair.length < 2) return false;
            const other = pair.find(sb => sb.axis !== this.axis);
            return Boolean(other && other.cachedTotal > other.cachedClient + 2);
        }

        _getTrackWidth() {
            return this.isMain
                ? (this.settings.scrollbarSize ?? 14)
                : (this.settings.separateInternalSize
                    ? (this.settings.internalScrollbarSize ?? 8)
                    : (this.settings.scrollbarSize ?? 14));
        }

        _getEffectiveTrackSize() {
            const cornerTrim = this._hasSiblingAxisVisible() ? this._getTrackWidth() : 0;
            return Math.max(0, this.cachedBaseTrackSize - cornerTrim);
        }

        _updateCache() {
            const docEl = document.documentElement;
            const body = document.body;
            if (!docEl) return;

            if (this.isMain) {
                if (this.axis === 'y') {
                    this.cachedTotal = Math.max(docEl.scrollHeight, body ? body.scrollHeight : 0);
                    this.cachedClient = window.innerHeight;
                } else {
                    this.cachedTotal = Math.max(docEl.scrollWidth, body ? body.scrollWidth : 0);
                    this.cachedClient = window.innerWidth;
                }
                this.cachedBaseTrackSize = this.cachedClient;
                this.cachedRect = null;
            } else {
                if (!this.target || !this.target.isConnected) return;
                const rect = this.target.getBoundingClientRect();
                this.cachedRect = rect;

                if (this.axis === 'y') {
                    this.cachedTotal = this.target.scrollHeight;
                    this.cachedClient = this.target.clientHeight;
                    this.cachedBaseTrackSize = rect.height;
                } else {
                    this.cachedTotal = this.target.scrollWidth;
                    this.cachedClient = this.target.clientWidth;
                    this.cachedBaseTrackSize = rect.width;
                }
            }
        }

        _getScrollPos() {
            const body = document.body;
            if (this.axis === 'y') {
                return this.isMain
                    ? (window.scrollY ?? window.pageYOffset ?? document.documentElement.scrollTop ?? (body ? body.scrollTop : 0) ?? 0)
                    : this.target.scrollTop;
            }
            return this.isMain
                ? (window.scrollX ?? window.pageXOffset ?? document.documentElement.scrollLeft ?? (body ? body.scrollLeft : 0) ?? 0)
                : this.target.scrollLeft;
        }

        _setScrollPos(pos) {
            if (this.isMain) {
                if (this.axis === 'y') {
                    window.scrollTo({ top: pos, left: window.scrollX, behavior: 'instant' });
                } else {
                    window.scrollTo({ top: window.scrollY, left: pos, behavior: 'instant' });
                }
            } else {
                if (this.axis === 'y') {
                    this.target.scrollTop = pos;
                } else {
                    this.target.scrollLeft = pos;
                }
            }
        }

        _update() {
            if (!this.isMain && (!this.target || !this.target.isConnected)) {
                if (this._lastDisplay !== 'none') {
                    this.track.style.display = 'none';
                    this._lastDisplay = 'none';
                }
                return;
            }

            const total = this.cachedTotal;
            const client = this.cachedClient;
            const trackSize = this._getEffectiveTrackSize();

            if (total <= client + 2 || trackSize <= 0) {
                if (this._lastDisplay !== 'none') {
                    this.track.style.display = 'none';
                    this._lastDisplay = 'none';
                }
                return;
            }

            if (!this.isMain) {
                const rect = this.cachedRect || this.target.getBoundingClientRect();
                const offscreen =
                    rect.width <= 0 ||
                    rect.height <= 0 ||
                    rect.bottom <= 0 ||
                    rect.top >= window.innerHeight ||
                    rect.right <= 0 ||
                    rect.left >= window.innerWidth;

                if (offscreen) {
                    if (this._lastDisplay !== 'none') {
                        this.track.style.display = 'none';
                        this._lastDisplay = 'none';
                    }
                    return;
                }

                const w = this._getTrackWidth();
                const nextTop = this.axis === 'y' ? `${rect.top}px` : `${Math.max(0, rect.bottom - w)}px`;
                const nextLeft = this.axis === 'y' ? `${Math.max(0, rect.right - w)}px` : `${rect.left}px`;

                if (this._lastTop !== nextTop) {
                    this.track.style.top = nextTop;
                    this._lastTop = nextTop;
                }
                if (this._lastLeft !== nextLeft) {
                    this.track.style.left = nextLeft;
                    this._lastLeft = nextLeft;
                }
            }

            if (this._lastDisplay !== 'block') {
                this.track.style.display = 'block';
                this._lastDisplay = 'block';
            }

            const pos = this._getScrollPos();
            const minThumb = this.settings.thumbMinSize ?? 40;
            const thumbSize = Math.min(trackSize, Math.max(minThumb, (client / total) * trackSize));
            const maxOffset = Math.max(0, trackSize - thumbSize);
            const scrollRange = Math.max(1, total - client);
            const offset = Math.max(0, Math.min(maxOffset, (pos / scrollRange) * maxOffset));

            if (this._lastTrackSize !== trackSize || this._lastThumbSize !== thumbSize) {
                this._lastTrackSize = trackSize;
                this._lastThumbSize = thumbSize;

                if (this.axis === 'y') {
                    this.track.style.height = `${trackSize}px`;
                    this.thumb.style.height = `${thumbSize}px`;

                    const text = this.label.textContent;
                    if (text && this.label.style.display !== 'none') {
                        const fittingSize = thumbSize / (text.length * 1.25);
                        const fontSize = Math.min(12, Math.max(5, fittingSize));
                        this.label.style.fontSize = `${fontSize.toFixed(1)}px`;
                        this.label.style.visibility = fittingSize < 5 ? 'hidden' : 'visible';
                    }
                } else {
                    this.track.style.width = `${trackSize}px`;
                    this.thumb.style.width = `${thumbSize}px`;

                    const text = this.label.textContent;
                    if (text && this.label.style.display !== 'none') {
                        const fittingSize = thumbSize / (text.length * 0.65);
                        const fontSize = Math.min(11, Math.max(6, fittingSize));
                        this.label.style.fontSize = `${fontSize.toFixed(1)}px`;
                        this.label.style.visibility = fittingSize < 6 ? 'hidden' : 'visible';
                    }
                }
            }

            if (this._lastOffset !== offset) {
                this._lastOffset = offset;
                this.thumb.style.transform = this.axis === 'y'
                    ? `translate3d(0, ${offset}px, 0)`
                    : `translate3d(${offset}px, 0, 0)`;
            }
        }

        _cancelClickAnimation() {
            if (this.clickAnimRaf !== null) {
                cancelAnimationFrame(this.clickAnimRaf);
                this.clickAnimRaf = null;
                if (!this.dragging) this.thumb.style.willChange = '';
            }
        }

        _bindEvents() {
            if (!this.isMain) {
                let scrollTicking = false;
                this._onScroll = () => {
                    this._wakeAutoHide();
                    if (!scrollTicking) {
                        scrollTicking = true;
                        requestAnimationFrame(() => {
                            scrollTicking = false;
                            this._updateCache();
                            this._update();
                        });
                    }
                };

                this._onWheelOrTouch = () => {
                    this._cancelClickAnimation();
                    this._wakeAutoHide();
                };

                this.ro = new ResizeObserver(() => {
                    this._updateCache();
                    this._update();
                });
                this.ro.observe(this.target);
                this.target.addEventListener('scroll', this._onScroll, { passive: true });
                this.target.addEventListener('wheel', this._onWheelOrTouch, { passive: true });
            } else {
                this.ro = null;
            }

            // Pointer Events for dragging (mouse + touch + pen + out-of-window capture)
            this._onPointerMove = (e) => {
                if (!this.dragging) return;
                if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;

                const total = this.cachedTotal;
                const client = this.cachedClient;
                const trackSize = this._getEffectiveTrackSize();
                const minThumb = this.settings.thumbMinSize ?? 40;
                const thumbSize = Math.min(trackSize, Math.max(minThumb, (client / total) * trackSize));
                const maxOffset = trackSize - thumbSize;
                if (maxOffset <= 0 || total <= client) return;

                const delta = (this.axis === 'y' ? e.clientY : e.clientX) - this.dragStart;
                const newPos = this.dragStartScroll + (delta / maxOffset) * (total - client);
                this._setScrollPos(Math.max(0, Math.min(total - client, newPos)));
            };

            this._onPointerUp = (e) => {
                if (!this.dragging) return;
                if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;

                this.dragging = false;
                try {
                    if (this.activePointerId !== null && this.thumb.hasPointerCapture(this.activePointerId)) {
                        this.thumb.releasePointerCapture(this.activePointerId);
                    }
                } catch (_) {
                    // Ignore capture release errors
                }
                this.activePointerId = null;
                this.thumb.style.cursor = 'grab';
                this.thumb.style.filter = '';
                this.thumb.style.willChange = '';
                this.thumb.style.transition = 'transform 0.1s ease-out, filter 0.2s, border-radius 0.2s';
                document.removeEventListener('pointermove', this._onPointerMove);
                document.removeEventListener('pointerup', this._onPointerUp);
                document.removeEventListener('pointercancel', this._onPointerUp);
                this._wakeAutoHide();
            };

            this.thumb.addEventListener('pointerdown', (e) => {
                if (e.button !== 0 && e.pointerType === 'mouse') return;
                e.preventDefault();
                this._cancelClickAnimation();
                this._updateCache();

                this.dragging = true;
                this.activePointerId = e.pointerId;
                this.dragStart = this.axis === 'y' ? e.clientY : e.clientX;
                this.dragStartScroll = this._getScrollPos();

                this.thumb.style.cursor = 'grabbing';
                this.thumb.style.filter = 'brightness(0.85)';
                this.thumb.style.willChange = 'transform';
                this.thumb.style.transition = 'filter 0.2s, border-radius 0.2s';
                this._wakeAutoHide();

                try {
                    this.thumb.setPointerCapture(e.pointerId);
                } catch (_) {
                    // Fallback document listeners below handle drag
                }
                document.addEventListener('pointermove', this._onPointerMove, { passive: true });
                document.addEventListener('pointerup', this._onPointerUp);
                document.addEventListener('pointercancel', this._onPointerUp);
            });

            // Smooth track click with proper cancellation
            this.track.addEventListener('click', (e) => {
                if (this.thumb.contains(e.target)) return;
                this._cancelClickAnimation();
                this._updateCache();
                this._wakeAutoHide();

                const rect = this.track.getBoundingClientRect();
                const total = this.cachedTotal;
                const client = this.cachedClient;
                const trackSize = this._getEffectiveTrackSize();
                if (total <= client || trackSize <= 0) return;

                const minThumb = this.settings.thumbMinSize ?? 40;
                const thumbSize = Math.min(trackSize, Math.max(minThumb, (client / total) * trackSize));
                const maxOffset = trackSize - thumbSize;
                if (maxOffset <= 0) return;

                const clickPos = this.axis === 'y' ? (e.clientY - rect.top) : (e.clientX - rect.left);
                const targetOffset = Math.max(0, Math.min(maxOffset, clickPos - thumbSize / 2));
                const newPos = (targetOffset / maxOffset) * (total - client);

                const startPos = this._getScrollPos();
                const distance = newPos - startPos;
                const duration = Math.min(550, Math.max(180, Math.abs(distance) * 0.25));
                let startTime = null;
                this.thumb.style.willChange = 'transform';

                const animateScroll = (currentTime) => {
                    if (startTime === null) startTime = currentTime;
                    const elapsed = currentTime - startTime;
                    const progress = Math.min(elapsed / duration, 1);
                    const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);

                    this._setScrollPos(startPos + distance * ease);

                    if (progress < 1) {
                        this.clickAnimRaf = requestAnimationFrame(animateScroll);
                    } else {
                        this.clickAnimRaf = null;
                        if (!this.dragging) this.thumb.style.willChange = '';
                    }
                };

                this.clickAnimRaf = requestAnimationFrame(animateScroll);
            });

            this.track.addEventListener('pointerenter', () => this._wakeAutoHide());
            this.thumb.addEventListener('pointerenter', () => {
                this._wakeAutoHide();
                if (!this.dragging) this.thumb.style.filter = 'brightness(1.18)';
            });
            this.thumb.addEventListener('pointerleave', () => {
                if (!this.dragging) this.thumb.style.filter = '';
            });
        }

        refresh(settings) {
            this.settings = settings;
            ensureShadowRoot(settings);
            this._applyStyles();
            this._updateCache();
            this._update();
        }

        destroy() {
            this._cancelClickAnimation();
            clearTimeout(this.idleTimer);
            this.thumb.style.willChange = '';
            if (this.track.parentNode) this.track.parentNode.removeChild(this.track);

            if (!this.isMain && this.target) {
                this.target.removeEventListener('scroll', this._onScroll);
                this.target.removeEventListener('wheel', this._onWheelOrTouch);
            }

            document.removeEventListener('pointermove', this._onPointerMove);
            document.removeEventListener('pointerup', this._onPointerUp);
            document.removeEventListener('pointercancel', this._onPointerUp);
            if (this.ro) {
                this.ro.disconnect();
                this.ro = null;
            }
        }
    }

    // ── Shared Main Page Observers (Y + X combined) ─────────────
    function onMainScroll() {
        if (mainScrollbarY) mainScrollbarY._wakeAutoHide();
        if (mainScrollbarX) mainScrollbarX._wakeAutoHide();
        if (mainScrollRaf) return;
        mainScrollRaf = true;
        requestAnimationFrame(() => {
            mainScrollRaf = false;
            if (mainScrollbarY) mainScrollbarY._update();
            if (mainScrollbarX) mainScrollbarX._update();
        });
    }

    function scheduleMainUpdate() {
        if (mainResizeRaf) return;
        mainResizeRaf = true;
        requestAnimationFrame(() => {
            mainResizeRaf = false;
            if (!bodyObserved && document.body && mainResizeObserver) {
                mainResizeObserver.observe(document.body);
                bodyObserved = true;
            }
            if (mainScrollbarY) mainScrollbarY._updateCache();
            if (mainScrollbarX) mainScrollbarX._updateCache();
            if (mainScrollbarY) mainScrollbarY._update();
            if (mainScrollbarX) mainScrollbarX._update();
        });
    }

    function onMainWheelOrTouch() {
        if (mainScrollbarY) {
            mainScrollbarY._cancelClickAnimation();
            mainScrollbarY._wakeAutoHide();
        }
        if (mainScrollbarX) {
            mainScrollbarX._cancelClickAnimation();
            mainScrollbarX._wakeAutoHide();
        }
    }

    function onDomContentLoaded() {
        domBodyListenerBound = false;
        scheduleMainUpdate();
    }

    function attachMainObservers() {
        if (mainObserversBound) return;
        mainObserversBound = true;

        mainResizeObserver = new ResizeObserver(scheduleMainUpdate);
        if (document.documentElement) mainResizeObserver.observe(document.documentElement);
        if (document.body) {
            mainResizeObserver.observe(document.body);
            bodyObserved = true;
        } else if (!domBodyListenerBound) {
            domBodyListenerBound = true;
            document.addEventListener('DOMContentLoaded', onDomContentLoaded, { once: true });
        }

        window.addEventListener('scroll', onMainScroll, { passive: true });
        window.addEventListener('resize', scheduleMainUpdate, { passive: true });
        window.addEventListener('wheel', onMainWheelOrTouch, { passive: true });
        window.addEventListener('touchstart', onMainWheelOrTouch, { passive: true });
    }

    function detachMainObservers() {
        if (!mainObserversBound) return;
        mainObserversBound = false;

        if (mainResizeObserver) {
            mainResizeObserver.disconnect();
            mainResizeObserver = null;
        }
        if (domBodyListenerBound) {
            document.removeEventListener('DOMContentLoaded', onDomContentLoaded);
            domBodyListenerBound = false;
        }
        window.removeEventListener('scroll', onMainScroll);
        window.removeEventListener('resize', scheduleMainUpdate);
        window.removeEventListener('wheel', onMainWheelOrTouch);
        window.removeEventListener('touchstart', onMainWheelOrTouch);
        mainScrollRaf = false;
        mainResizeRaf = false;
        bodyObserved = false;
    }

    // ── Detect scrollable axes for internal elements ────────────
    const INTERNAL_SELECTOR = 'div, section, article, aside, main, nav, ul, ol, pre, textarea, form, blockquote';
    const INTERNAL_TAGS = new Set(['DIV', 'SECTION', 'ARTICLE', 'ASIDE', 'MAIN', 'NAV', 'UL', 'OL', 'PRE', 'TEXTAREA', 'FORM', 'BLOCKQUOTE']);

    function getScrollAxes(el) {
        if (!el || el === document.documentElement || el === document.body || el.id === ROOT_ID) return null;
        if (el.getRootNode() === shadowRoot) return null;
        if (el.clientHeight === 0 && el.clientWidth === 0) return null;
        if (el.scrollHeight <= el.clientHeight + 2 && el.scrollWidth <= el.clientWidth + 2) return null;

        const s = getComputedStyle(el);
        const types = ['auto', 'scroll', 'overlay'];
        const hasY = types.includes(s.overflowY) && el.scrollHeight > el.clientHeight + 2;
        const hasX = types.includes(s.overflowX) && el.scrollWidth > el.clientWidth + 2;
        return (hasY || hasX) ? { y: hasY, x: hasX } : null;
    }

    function attachInternal(el, settings) {
        if (internalScrollbars.has(el)) return;
        const axes = getScrollAxes(el);
        if (!axes) return;

        el.classList.add('sp-hide-scroll');
        hiddenInternalElements.add(el);

        const instances = [];
        if (axes.y) instances.push(new CustomScrollbar(el, settings, false, 'y'));
        if (axes.x) instances.push(new CustomScrollbar(el, settings, false, 'x'));
        internalScrollbars.set(el, instances);
        instances.forEach(sb => {
            sb._updateCache();
            sb._update();
        });
    }

    function scanInternals(settings, roots = null) {
        // Prune disconnected elements first
        for (const [el, instances] of internalScrollbars) {
            if (!el.isConnected) {
                instances.forEach(sb => sb.destroy());
                internalScrollbars.delete(el);
                hiddenInternalElements.delete(el);
            }
        }

        if (!roots) {
            document.querySelectorAll(INTERNAL_SELECTOR).forEach(el => {
                if (!internalScrollbars.has(el) && getScrollAxes(el)) {
                    attachInternal(el, settings);
                }
            });
            return;
        }

        const visited = new Set();
        roots.forEach(root => {
            if (!root || !root.isConnected || root.id === ROOT_ID || root.getRootNode() === shadowRoot) return;
            if (!visited.has(root) && INTERNAL_TAGS.has(root.tagName)) {
                visited.add(root);
                if (!internalScrollbars.has(root) && getScrollAxes(root)) {
                    attachInternal(root, settings);
                }
            }
            if (typeof root.querySelectorAll === 'function') {
                root.querySelectorAll(INTERNAL_SELECTOR).forEach(el => {
                    if (visited.has(el)) return;
                    visited.add(el);
                    if (!internalScrollbars.has(el) && getScrollAxes(el)) {
                        attachInternal(el, settings);
                    }
                });
            }
        });
    }

    function destroyAllInternals() {
        for (const [el, instances] of internalScrollbars) {
            instances.forEach(sb => sb.destroy());
            el.classList.remove('sp-hide-scroll');
            hiddenInternalElements.delete(el);
        }
        internalScrollbars.clear();
        for (const el of hiddenInternalElements) {
            el.classList.remove('sp-hide-scroll');
        }
        hiddenInternalElements.clear();
        pendingMutationRoots.clear();
        pendingScrollTargets.clear();
        pendingDocScrollAll = false;
        fullRescanPending = false;
    }

    // Keep internal overlay tracks glued when page or an ancestor container scrolls
    let internalSyncRaf = null;
    function onAnyDocumentScroll(e) {
        if (!currentSettings?.enableInternalScrollbars || internalScrollbars.size === 0) return;
        const target = e.target;
        if (!target || target === document || target === document.documentElement || target === document.body) {
            pendingDocScrollAll = true;
        } else {
            pendingScrollTargets.add(target);
        }
        if (internalSyncRaf !== null) return;
        internalSyncRaf = requestAnimationFrame(() => {
            internalSyncRaf = null;
            const updateAll = pendingDocScrollAll;
            const targets = updateAll ? null : Array.from(pendingScrollTargets);
            pendingDocScrollAll = false;
            pendingScrollTargets.clear();

            for (const [el, instances] of internalScrollbars) {
                if (!updateAll) {
                    let affected = false;
                    for (let i = 0; i < targets.length; i++) {
                        const t = targets[i];
                        if (t !== el && typeof t.contains === 'function' && t.contains(el)) {
                            affected = true;
                            break;
                        }
                    }
                    if (!affected) continue;
                }
                for (const sb of instances) {
                    sb._updateCache();
                    sb._update();
                }
            }
        });
    }

    // ── Enable / Disable ────────────────────────────────────────
    let scanTimeout = null;
    function stopInternalObserver() {
        if (internalObserverActive) {
            observer.disconnect();
            internalObserverActive = false;
        }
        clearTimeout(scanTimeout);
        scanTimeout = null;
        pendingMutationRoots.clear();
        fullRescanPending = false;
    }

    function startInternalObserver() {
        if (!internalObserverActive && document.documentElement) {
            observer.observe(document.documentElement, { childList: true, subtree: true });
            internalObserverActive = true;
        }
    }

    function enable(settings) {
        if (!document.documentElement) return;
        injectGlobalStyle();
        ensureShadowRoot(settings);
        attachMainObservers();

        if (!mainScrollbarY) {
            mainScrollbarY = new CustomScrollbar(window, settings, true, 'y');
        } else {
            mainScrollbarY.refresh(settings);
        }

        if (settings.enableHorizontalMain !== false) {
            if (!mainScrollbarX) {
                mainScrollbarX = new CustomScrollbar(window, settings, true, 'x');
            } else {
                mainScrollbarX.refresh(settings);
            }
            mainScrollbarY._update();
            mainScrollbarX._update();
        } else if (mainScrollbarX) {
            mainScrollbarX.destroy();
            mainScrollbarX = null;
            mainScrollbarY._update();
        }

        if (settings.enableInternalScrollbars) {
            const wasActive = docScrollBound;
            if (!docScrollBound) {
                document.addEventListener('scroll', onAnyDocumentScroll, { passive: true, capture: true });
                docScrollBound = true;
            }
            startInternalObserver();
            for (const [, instances] of internalScrollbars) {
                for (const sb of instances) sb.refresh(settings);
            }
            if (!wasActive || internalScrollbars.size === 0) {
                scanInternals(settings);
            }
        } else {
            stopInternalObserver();
            if (docScrollBound) {
                document.removeEventListener('scroll', onAnyDocumentScroll, { capture: true });
                docScrollBound = false;
            }
            destroyAllInternals();
        }
    }

    function disable() {
        stopInternalObserver();
        detachMainObservers();
        removeGlobalStyle();
        if (mainScrollbarY) { mainScrollbarY.destroy(); mainScrollbarY = null; }
        if (mainScrollbarX) { mainScrollbarX.destroy(); mainScrollbarX = null; }
        if (docScrollBound) {
            document.removeEventListener('scroll', onAnyDocumentScroll, { capture: true });
            docScrollBound = false;
        }
        destroyAllInternals();
        removeShadowRoot();
    }

    // ── Observers (only active when internal scrollbars are enabled) ──
    function scheduleIncrementalScan() {
        if (scanTimeout !== null) return;
        scanTimeout = setTimeout(() => {
            scanTimeout = null;
            if (!currentSettings?.enableInternalScrollbars || !currentSettings.extensionEnabled) {
                pendingMutationRoots.clear();
                fullRescanPending = false;
                return;
            }
            if (fullRescanPending) {
                fullRescanPending = false;
                pendingMutationRoots.clear();
                scanInternals(currentSettings);
                return;
            }
            if (pendingMutationRoots.size > 0) {
                const roots = Array.from(pendingMutationRoots);
                pendingMutationRoots.clear();
                scanInternals(currentSettings, roots);
            }
        }, 450);
    }

    const observer = new MutationObserver((mutations) => {
        if (!currentSettings || !currentSettings.extensionEnabled || !currentSettings.enableInternalScrollbars) return;
        if (isHostExcluded(window.location.hostname, currentSettings.excludedDomains)) return;

        let queued = false;
        for (let i = 0; i < mutations.length; i++) {
            const m = mutations[i];
            if (m.target === shadowHost || (shadowHost && shadowHost.contains(m.target))) continue;

            if (m.target && m.target.nodeType === 1) {
                let ancestor = m.target;
                let depth = 0;
                while (ancestor && ancestor !== document.documentElement && ancestor !== document.body && depth < 4) {
                    if (INTERNAL_TAGS.has(ancestor.tagName) && !internalScrollbars.has(ancestor)) {
                        pendingMutationRoots.add(ancestor);
                        queued = true;
                    }
                    ancestor = ancestor.parentElement;
                    depth++;
                }
            }

            if (m.addedNodes && m.addedNodes.length) {
                for (let j = 0; j < m.addedNodes.length; j++) {
                    const node = m.addedNodes[j];
                    if (node.nodeType === 1 && node.id !== ROOT_ID) {
                        pendingMutationRoots.add(node);
                        queued = true;
                    }
                }
            }

            if (pendingMutationRoots.size > 150) {
                fullRescanPending = true;
                pendingMutationRoots.clear();
                break;
            }
        }

        if (queued || fullRescanPending) {
            scheduleIncrementalScan();
        }
    });

    document.addEventListener('visibilitychange', () => {
        if (shadowHost) {
            shadowHost.classList.toggle('sp-paused', Boolean(document.hidden));
        }
    });

    // ── Apply settings ──────────────────────────────────────────
    function applySettings(settings) {
        currentSettings = settings;
        const excluded = isHostExcluded(window.location.hostname, settings.excludedDomains);
        if (settings.extensionEnabled && !excluded) {
            enable(settings);
        } else {
            disable();
        }
    }

    function buildSettings(result) {
        return {
            extensionEnabled:            result.extensionEnabled !== false,
            autoHide:                    Boolean(result.autoHide),
            showText:                    result.showText !== false,
            showTextInternal:            result.showTextInternal !== false,
            scrollbarText:               result.scrollbarText ?? 'NAV',
            textColor:                   result.textColor || '#ffffff',
            theme:                       result.theme || 'Chroma',
            themeColors:                 result.themeColors || null,
            syncBrowserTheme:            Boolean(result.syncBrowserTheme),
            browserThemeColors:          result.browserThemeColors || null,
            advancedColorsEnabled:       Boolean(result.advancedColorsEnabled),
            glassEffect:                 Boolean(result.glassEffect),
            trackColor:                  result.trackColor || '#141418',
            trackColor2:                 result.trackColor2 || '#141418',
            thumbColor1:                 result.thumbColor1 || '#a855f7',
            thumbColor2:                 result.thumbColor2 || '#3b82f6',
            advancedThumbGradientString: result.advancedThumbGradientString || null,
            advancedTrackGradientString: result.advancedTrackGradientString || null,
            scrollbarSize:               result.scrollbarSize ?? 14,
            enableHorizontalMain:        result.enableHorizontalMain !== false,
            scrollbarRadius:             result.scrollbarRadius ?? 10,
            separateInternalSize:        Boolean(result.separateInternalSize),
            internalScrollbarSize:       result.internalScrollbarSize ?? 8,
            thumbMinSize:                result.thumbMinSize ?? 40,
            enableInternalScrollbars:    result.enableInternalScrollbars === true,
            animatedSvgStyle:            result.animatedSvgStyle || (result.animatedBgEnabled ? 'stripes' : 'none'),
            styleVariant:                result.styleVariant || 'default',
            excludedDomains:             Array.isArray(result.excludedDomains) ? result.excludedDomains : []
        };
    }

    const STORAGE_KEYS = [
        'extensionEnabled', 'autoHide', 'showText', 'showTextInternal', 'scrollbarText',
        'textColor', 'theme', 'themeColors', 'syncBrowserTheme', 'browserThemeColors',
        'advancedColorsEnabled', 'glassEffect', 'trackColor', 'trackColor2',
        'thumbColor1', 'thumbColor2', 'advancedThumbGradientString', 'advancedTrackGradientString',
        'scrollbarSize', 'enableHorizontalMain', 'scrollbarRadius', 'separateInternalSize',
        'internalScrollbarSize', 'thumbMinSize', 'enableInternalScrollbars',
        'animatedSvgStyle', 'animatedBgEnabled', 'styleVariant', 'excludedDomains'
    ];

    const STORAGE_KEYS_SET = new Set(STORAGE_KEYS);

    // ── Messaging (for popup host detection) ────────────────────
    if (chrome.runtime?.onMessage) {
        chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
            if (msg && msg.type === 'GET_HOST') {
                sendResponse({ host: window.location.hostname });
            }
        });
    }

    // ── Init & Live Update ──────────────────────────────────────
    chrome.storage.local.get(STORAGE_KEYS, (result) => {
        rawStorageState = { ...(result || {}) };
        applySettings(buildSettings(rawStorageState));
    });

    chrome.storage.onChanged.addListener((changes, ns) => {
        if (ns !== 'local') return;
        let relevant = false;
        for (const key of Object.keys(changes)) {
            if (!STORAGE_KEYS_SET.has(key)) continue;
            relevant = true;
            if (changes[key].newValue === undefined) {
                delete rawStorageState[key];
            } else {
                rawStorageState[key] = changes[key].newValue;
            }
        }
        if (relevant) {
            applySettings(buildSettings(rawStorageState));
        }
    });
})();
