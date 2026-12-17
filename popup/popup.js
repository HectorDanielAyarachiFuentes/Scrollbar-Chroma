document.addEventListener('DOMContentLoaded', () => {
    const root = document.documentElement;

    const DEFAULT_SETTINGS = {
        extensionEnabled: true,
        autoHide: false,
        showText: true,
        showTextInternal: true,
        scrollbarText: 'NAV',
        textColor: '#ffffff',
        theme: 'Chroma',
        themeColors: ['#a855f7', '#3b82f6'],
        syncBrowserTheme: false,
        browserThemeColors: null,
        advancedColorsEnabled: false,
        glassEffect: false,
        trackColor: '#141418',
        trackColor2: '#141418',
        thumbColor1: '#a855f7',
        thumbColor2: '#3b82f6',
        advancedThumbGradientString: null,
        advancedTrackGradientString: null,
        advancedThumbGradientName: '',
        advancedTrackGradientName: '',
        scrollbarSize: 14,
        enableHorizontalMain: true,
        enableInternalScrollbars: false,
        separateInternalSize: false,
        internalScrollbarSize: 8,
        scrollbarRadius: 10,
        thumbMinSize: 40,
        animatedSvgStyle: 'none',
        styleVariant: 'default',
        activeStylePreset: '',
        excludedDomains: []
    };

    const Presets = globalThis.ScrollbarChromaPresets;

    function injectPreviewPresetStyles() {
        if (!Presets || document.getElementById('presets-preview-style')) return;
        const styleEl = document.createElement('style');
        styleEl.id = 'presets-preview-style';
        let css = Presets.STYLE_VARIANT_CSS + '\n';
        Presets.ANIMATED_EFFECTS.forEach(eff => {
            if (eff.id !== 'none') {
                css += Presets.buildEffectCss(eff.id, '.effect-preview-thumb');
            }
        });
        styleEl.textContent = css;
        document.head.appendChild(styleEl);
    }

    function ensureStylesTabRendered() {
        if (stylesRendered || !Presets) return;
        stylesRendered = true;
        injectPreviewPresetStyles();
        renderStyleCards();
        renderEffectCards();
    }

    // ── Element references ──────────────────────────────────────
    const versionBadge = document.getElementById('version-badge');
    const toggleExtension = document.getElementById('toggle-extension');
    const toggleAutoHide = document.getElementById('toggle-autohide');
    const toggleText = document.getElementById('toggle-text');
    const toggleTextInternal = document.getElementById('toggle-text-internal');
    const customTextInput = document.getElementById('custom-text-input');
    const textColorInput = document.getElementById('text-color-input');
    const customTextContainer = document.getElementById('custom-text-container');
    const toggleSync = document.getElementById('toggle-sync');
    const statusMessage = document.getElementById('status-message');

    const siteBar = document.getElementById('site-bar');
    const siteDot = document.getElementById('site-dot');
    const currentSiteHostEl = document.getElementById('current-site-host');
    const toggleSiteExcludeBtn = document.getElementById('toggle-site-exclude');

    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    const disableableTabs = ['basic', 'advanced', 'styles', 'dimension']
        .map(id => document.getElementById(`tab-${id}`))
        .filter(Boolean);

    const gradientGrid = document.getElementById('gradient-grid');
    const activeThemeDisplay = document.getElementById('active-theme-display');
    const gradientSearch = document.getElementById('gradient-search');
    const advancedOverrideNotice = document.getElementById('advanced-override-notice');

    const stylesGrid = document.getElementById('styles-grid');
    const effectsGrid = document.getElementById('effects-grid');
    const clearStyleVariantBtn = document.getElementById('clear-style-variant-btn');

    const toggleAdvancedColors = document.getElementById('toggle-advanced-colors');
    const toggleGlassEffect = document.getElementById('toggle-glass-effect');
    const trackColorInput = document.getElementById('track-color');
    const trackColor2Input = document.getElementById('track-color-2');
    const thumbColor1Input = document.getElementById('thumb-color-1');
    const thumbColor2Input = document.getElementById('thumb-color-2');
    const advancedColorsCard = document.getElementById('advanced-colors-card');
    const advancedPresetsCard = document.getElementById('advanced-presets-card');
    const presetThumb = document.getElementById('preset-thumb');
    const presetTrack = document.getElementById('preset-track');

    const excludeDomainInput = document.getElementById('exclude-domain-input');
    const addExcludeBtn = document.getElementById('add-exclude-btn');
    const excludedSitesList = document.getElementById('excluded-sites-list');

    const exportConfigBtn = document.getElementById('export-config-btn');
    const importConfigBtn = document.getElementById('import-config-btn');
    const resetConfigBtn = document.getElementById('reset-config-btn');
    const importConfigFile = document.getElementById('import-config-file');

    const scrollbarSizeInput = document.getElementById('scrollbar-size');
    const enableHorizontalMain = document.getElementById('enable-horizontal-main');
    const scrollbarRadiusInput = document.getElementById('scrollbar-radius');
    const enableInternalScrollbars = document.getElementById('enable-internal-scrollbars');
    const separateInternalSize = document.getElementById('separate-internal-size');
    const separateInternalSizeOption = document.getElementById('separate-internal-size-option');
    const internalScrollbarSizeInput = document.getElementById('internal-scrollbar-size');
    const internalSizeContainer = document.getElementById('internal-size-container');
    const sizeVal = document.getElementById('size-val');
    const internalSizeVal = document.getElementById('internal-size-val');
    const radiusVal = document.getElementById('radius-val');
    const thumbMinSizeInput = document.getElementById('thumb-min-size');
    const thumbMinVal = document.getElementById('thumb-min-val');

    const previewThumb = document.getElementById('preview-thumb');
    const previewTrack = document.getElementById('preview-track');
    const previewText = document.getElementById('preview-text');
    const toastEl = document.getElementById('toast');

    let gradientsData = [];
    let gradientItems = [];
    let stylesRendered = false;
    let advancedSelectsPopulated = false;
    let state = { ...DEFAULT_SETTINGS };
    let currentTabHost = null;
    let toastTimer = null;
    let resetConfirmTimer = null;
    let resetAwaitingConfirm = false;
    let searchTimer = null;

    // ── Manifest Version Badge ──────────────────────────────────
    try {
        const manifest = chrome.runtime.getManifest();
        if (versionBadge && manifest?.version) {
            versionBadge.textContent = `v${manifest.version}`;
        }
    } catch (_) {
        // Ignore if unavailable outside extension context
    }

    // ── Utilities ───────────────────────────────────────────────
    function showToast(message) {
        if (!toastEl) return;
        toastEl.textContent = message;
        toastEl.classList.add('visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 2400);
    }

    function normalizeDomain(raw) {
        if (!raw || typeof raw !== 'string') return '';
        let cleaned = raw.trim().toLowerCase();
        cleaned = cleaned.replace(/^[a-z]+:\/\//, '');
        cleaned = cleaned.split('/')[0].split('?')[0].split('#')[0];
        cleaned = cleaned.split(':')[0];
        cleaned = cleaned.replace(/^\.+|\.+$/g, '');
        if (!cleaned || /\s/.test(cleaned)) return '';
        return cleaned;
    }

    function isHostExcluded(host, excludedList) {
        if (!host || !Array.isArray(excludedList)) return false;
        const lower = host.toLowerCase();
        return excludedList.some(d => lower === d || lower.endsWith(`.${d}`));
    }

    const pendingWrites = {};
    let writeTimer = null;
    function saveDebounced(patch, delay = 80) {
        Object.assign(state, patch);
        Object.assign(pendingWrites, patch);
        clearTimeout(writeTimer);
        writeTimer = setTimeout(() => {
            const payload = { ...pendingWrites };
            for (const k of Object.keys(pendingWrites)) delete pendingWrites[k];
            chrome.storage.local.set(payload);
        }, delay);
    }

    function saveImmediate(patch, callback) {
        Object.assign(state, patch);
        for (const k of Object.keys(patch)) delete pendingWrites[k];
        if (Object.keys(pendingWrites).length === 0) clearTimeout(writeTimer);
        if (typeof callback === 'function') {
            chrome.storage.local.set(patch, callback);
        } else {
            chrome.storage.local.set(patch);
        }
    }

    function removeStorageKeys(keys) {
        keys.forEach(k => { state[k] = null; });
        chrome.storage.local.remove(keys);
    }

    // ── Live Dimension & Style Preview ──────────────────────────
    function updateDimensionPreview() {
        if (!previewThumb) return;
        const size = scrollbarSizeInput ? parseInt(scrollbarSizeInput.value, 10) : state.scrollbarSize;
        const radius = scrollbarRadiusInput ? parseInt(scrollbarRadiusInput.value, 10) : state.scrollbarRadius;

        previewThumb.style.width = `${size}px`;
        previewThumb.style.borderRadius = `${radius}px`;
        if (previewTrack) previewTrack.style.borderRadius = `${radius}px`;

        let thumbGrad;
        let trackBg = 'rgba(0, 0, 0, 0.3)';
        if (state.advancedColorsEnabled) {
            thumbGrad = state.advancedThumbGradientString
                ? `linear-gradient(180deg, ${state.advancedThumbGradientString})`
                : `linear-gradient(180deg, ${state.thumbColor1}, ${state.thumbColor2})`;
            trackBg = state.advancedTrackGradientString
                ? `linear-gradient(180deg, ${state.advancedTrackGradientString})`
                : `linear-gradient(180deg, ${state.trackColor}, ${state.trackColor2 || state.trackColor})`;
        } else if (state.syncBrowserTheme && state.browserThemeColors?.c1 && state.browserThemeColors?.c2) {
            thumbGrad = `linear-gradient(180deg, ${state.browserThemeColors.c1}, ${state.browserThemeColors.c2})`;
        } else {
            const colors = Array.isArray(state.themeColors) && state.themeColors.length > 0
                ? state.themeColors
                : ['#a855f7', '#3b82f6'];
            thumbGrad = colors.length === 1
                ? colors[0]
                : `linear-gradient(180deg, ${colors.join(', ')})`;
        }

        if (thumbGrad.startsWith('linear-gradient')) {
            previewThumb.style.backgroundColor = '';
            previewThumb.style.backgroundImage = thumbGrad;
        } else {
            previewThumb.style.backgroundImage = 'none';
            previewThumb.style.backgroundColor = thumbGrad;
        }
        if (previewTrack) {
            previewTrack.className = 'dim-preview-track sp-track';
            if (state.styleVariant && state.styleVariant !== 'default') {
                previewTrack.classList.add(`sp-variant-${state.styleVariant}`);
            }
            previewTrack.style.background = trackBg;
        }
        previewThumb.className = 'dim-preview-thumb sp-thumb';
        if (state.glassEffect) previewThumb.classList.add('glass', 'sp-glass');

        if (previewText) {
            const text = state.showText ? (state.scrollbarText || '').toUpperCase() : '';
            previewText.textContent = text;
            previewText.style.color = state.textColor || '#ffffff';
            previewText.style.display = text ? 'block' : 'none';
        }
    }

    // ── Predefined Styles & Animated Effects (via shared Presets) ──
    function renderStyleCards() {
        if (!stylesGrid || !Presets) return;
        stylesGrid.innerHTML = '';
        Presets.PREDEFINED_STYLES.forEach(style => {
            const item = document.createElement('div');
            item.className = 'style-item';
            item.dataset.styleId = style.id;
            if (state.activeStylePreset === style.id || state.styleVariant === style.id) {
                item.classList.add('active');
            }

            const slot = document.createElement('div');
            slot.className = 'style-preview-slot';

            const miniTrack = document.createElement('div');
            miniTrack.className = `sp-track sp-variant-${style.id}`;
            const scaledW = Math.max(8, Math.min(18, Math.round(style.settings.scrollbarSize * 0.72)));
            const scaledR = Math.min(10, Math.round(style.settings.scrollbarRadius * 0.6));
            miniTrack.style.width = `${scaledW}px`;
            miniTrack.style.borderRadius = `${scaledR}px`;

            const miniThumb = document.createElement('div');
            miniThumb.className = 'sp-thumb';
            if (style.settings.glassEffect) miniThumb.classList.add('sp-glass');
            miniThumb.style.borderRadius = `${scaledR}px`;

            if (style.settings.showText && style.settings.scrollbarText) {
                const lbl = document.createElement('span');
                lbl.className = 'sp-label';
                lbl.textContent = style.settings.scrollbarText;
                miniThumb.appendChild(lbl);
            }

            miniTrack.appendChild(miniThumb);
            slot.appendChild(miniTrack);

            const meta = document.createElement('div');
            meta.className = 'style-item-meta';

            const name = document.createElement('span');
            name.className = 'style-item-name';
            name.textContent = style.name;

            const desc = document.createElement('span');
            desc.className = 'style-item-desc';
            desc.textContent = style.desc;

            meta.appendChild(name);
            meta.appendChild(desc);

            item.appendChild(slot);
            item.appendChild(meta);

            item.addEventListener('click', () => {
                const patch = { ...style.settings, activeStylePreset: style.id };
                saveImmediate(patch, () => {
                    syncUIFromState();
                    showToast(`Estilo "${style.name}" aplicado`);
                });
            });

            stylesGrid.appendChild(item);
        });
    }

    function updateStyleCardsSelection() {
        if (!stylesRendered || !stylesGrid) return;
        stylesGrid.querySelectorAll('.style-item').forEach(el => {
            const isSelected = el.dataset.styleId === state.activeStylePreset
                || (!state.activeStylePreset && el.dataset.styleId === state.styleVariant);
            el.classList.toggle('active', isSelected);
        });
    }

    function renderEffectCards() {
        if (!effectsGrid || !Presets) return;
        effectsGrid.innerHTML = '';
        const currentEff = Presets.resolveEffectId(state.animatedSvgStyle);
        Presets.ANIMATED_EFFECTS.forEach(effect => {
            const item = document.createElement('div');
            item.className = 'style-item';
            item.dataset.effectId = effect.id;
            if (currentEff === effect.id) item.classList.add('active');

            const slot = document.createElement('div');
            slot.className = 'style-preview-slot';

            const previewThumbEl = document.createElement('div');
            previewThumbEl.className = 'effect-preview-thumb';
            if (effect.id !== 'none') {
                previewThumbEl.classList.add(`sp-animated-${effect.id}`);
            }
            slot.appendChild(previewThumbEl);

            const meta = document.createElement('div');
            meta.className = 'style-item-meta';

            const name = document.createElement('span');
            name.className = 'style-item-name';
            name.textContent = effect.name;

            const desc = document.createElement('span');
            desc.className = 'style-item-desc';
            desc.textContent = effect.desc;

            meta.appendChild(name);
            meta.appendChild(desc);

            item.appendChild(slot);
            item.appendChild(meta);

            item.addEventListener('click', () => {
                saveImmediate({ animatedSvgStyle: effect.id });
                updateEffectCardsSelection();
            });

            effectsGrid.appendChild(item);
        });
    }

    function updateEffectCardsSelection() {
        if (!stylesRendered || !effectsGrid || !Presets) return;
        const currentEff = Presets.resolveEffectId(state.animatedSvgStyle);
        effectsGrid.querySelectorAll('.style-item').forEach(el => {
            el.classList.toggle('active', el.dataset.effectId === currentEff);
        });
    }

    // ── Gradient Grid (built once, filtered via hidden) ─────────
    function buildGradientGrid() {
        if (!gradientGrid) return;
        gradientGrid.innerHTML = '';
        gradientItems = [];
        const frag = document.createDocumentFragment();
        const activeThemeLower = (state.theme || '').toLowerCase();

        gradientsData.forEach((grad) => {
            const item = document.createElement('div');
            item.className = 'gradient-item';
            item.title = grad.name;
            const lowerName = grad.name.toLowerCase();
            if (lowerName === activeThemeLower) {
                item.classList.add('active');
                if (activeThemeDisplay) activeThemeDisplay.textContent = grad.name;
            }

            const preview = document.createElement('span');
            preview.className = 'gradient-item-preview';
            const colors = grad.colors || [];
            if (colors.length === 1) {
                preview.style.backgroundColor = colors[0];
            } else if (colors.length > 1) {
                preview.style.background = `linear-gradient(135deg, ${colors.join(', ')})`;
            }

            const nameSpan = document.createElement('span');
            nameSpan.className = 'gradient-item-name';
            nameSpan.textContent = grad.name;

            item.appendChild(preview);
            item.appendChild(nameSpan);

            item.addEventListener('click', () => {
                const wasAdvanced = Boolean(state.advancedColorsEnabled);
                const wasSync = Boolean(state.syncBrowserTheme);

                gradientItems.forEach(entry => entry.el.classList.remove('active'));
                item.classList.add('active');
                if (activeThemeDisplay) activeThemeDisplay.textContent = grad.name;

                saveImmediate({
                    theme: grad.name,
                    themeColors: [...grad.colors],
                    advancedColorsEnabled: false,
                    syncBrowserTheme: false
                });

                if (wasAdvanced) {
                    if (toggleAdvancedColors) toggleAdvancedColors.checked = false;
                    updateAdvancedUI(false);
                }
                if (wasSync) {
                    if (toggleSync) toggleSync.checked = false;
                    updateSyncUI(false, state.browserThemeColors);
                }

                if (colors.length > 0) {
                    root.style.setProperty('--accent-1', colors[0]);
                    root.style.setProperty('--accent-2', colors[colors.length - 1]);
                    root.style.setProperty('--sc-c1', colors[0]);
                    root.style.setProperty('--sc-c2', colors[colors.length - 1]);
                }
                updateDimensionPreview();
                showToast(wasAdvanced
                    ? `Tema "${grad.name}" aplicado (modo manual desactivado)`
                    : `Tema "${grad.name}" aplicado`);
            });

            gradientItems.push({ el: item, lowerName });
            frag.appendChild(item);
        });

        gradientGrid.appendChild(frag);
    }

    function filterGradients(query = '') {
        const lowerQuery = query.toLowerCase().trim();
        for (let i = 0; i < gradientItems.length; i++) {
            const entry = gradientItems[i];
            entry.el.hidden = Boolean(lowerQuery && !entry.lowerName.includes(lowerQuery));
        }
    }

    function activateTheme(themeName, applyVariables = true) {
        if (activeThemeDisplay) activeThemeDisplay.textContent = themeName;
        const lowerTheme = themeName.toLowerCase();
        for (let i = 0; i < gradientItems.length; i++) {
            const entry = gradientItems[i];
            entry.el.classList.toggle('active', entry.lowerName === lowerTheme);
        }

        const grad = gradientsData.find(g => g.name.toLowerCase() === lowerTheme);
        const colors = grad?.colors?.length ? grad.colors : state.themeColors;
        if (colors && colors.length > 0 && applyVariables) {
            root.style.setProperty('--accent-1', colors[0]);
            root.style.setProperty('--accent-2', colors[colors.length - 1]);
            root.style.setProperty('--sc-c1', colors[0]);
            root.style.setProperty('--sc-c2', colors[colors.length - 1]);
        }
    }

    // ── Site Exclusion Management ───────────────────────────────
    function updateSiteBarUI() {
        if (!siteBar || !currentTabHost) return;
        siteBar.style.display = 'flex';
        currentSiteHostEl.textContent = currentTabHost;

        const excluded = isHostExcluded(currentTabHost, state.excludedDomains);
        if (siteDot) siteDot.classList.toggle('paused', excluded);
        if (toggleSiteExcludeBtn) {
            toggleSiteExcludeBtn.classList.toggle('is-excluded', excluded);
            toggleSiteExcludeBtn.textContent = excluded ? 'Reactivar aquí' : 'Pausar en este sitio';
        }
    }

    function renderExcludedSites() {
        if (!excludedSitesList) return;
        excludedSitesList.innerHTML = '';
        const list = Array.isArray(state.excludedDomains) ? state.excludedDomains : [];

        if (list.length === 0) {
            const p = document.createElement('p');
            p.className = 'hint-text';
            p.textContent = 'No hay sitios excluidos.';
            excludedSitesList.appendChild(p);
            return;
        }

        list.forEach(domain => {
            const chip = document.createElement('span');
            chip.className = 'excluded-chip';

            const label = document.createElement('span');
            label.textContent = domain;

            const removeBtn = document.createElement('button');
            removeBtn.className = 'excluded-remove';
            removeBtn.type = 'button';
            removeBtn.title = `Quitar ${domain}`;
            removeBtn.textContent = '×';
            removeBtn.addEventListener('click', () => {
                const updated = state.excludedDomains.filter(d => d !== domain);
                saveImmediate({ excludedDomains: updated });
                renderExcludedSites();
                updateSiteBarUI();
            });

            chip.appendChild(label);
            chip.appendChild(removeBtn);
            excludedSitesList.appendChild(chip);
        });
    }

    function detectCurrentTabHost() {
        if (!chrome.tabs) return;
        chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
            const tab = tabs && tabs[0];
            if (!tab) return;

            if (tab.url) {
                try {
                    const url = new URL(tab.url);
                    if (url.protocol === 'http:' || url.protocol === 'https:') {
                        currentTabHost = url.hostname.toLowerCase();
                        updateSiteBarUI();
                        return;
                    }
                } catch (_) {
                    // Fall back to messaging the content script
                }
            }

            if (tab.id !== undefined) {
                chrome.tabs.sendMessage(tab.id, { type: 'GET_HOST' }, (response) => {
                    if (chrome.runtime.lastError) {
                        currentTabHost = null;
                        if (siteBar) siteBar.style.display = 'none';
                        return;
                    }
                    if (response && response.host) {
                        currentTabHost = String(response.host).toLowerCase();
                        updateSiteBarUI();
                    }
                });
            }
        });
    }

    if (toggleSiteExcludeBtn) {
        toggleSiteExcludeBtn.addEventListener('click', () => {
            if (!currentTabHost) return;
            const list = Array.isArray(state.excludedDomains) ? [...state.excludedDomains] : [];
            const excluded = isHostExcluded(currentTabHost, list);
            const updated = excluded
                ? list.filter(d => currentTabHost !== d && !currentTabHost.endsWith(`.${d}`))
                : [...new Set([...list, currentTabHost])];

            saveImmediate({ excludedDomains: updated });
            renderExcludedSites();
            updateSiteBarUI();
            showToast(excluded ? `Activado en ${currentTabHost}` : `Pausado en ${currentTabHost}`);
        });
    }

    if (addExcludeBtn && excludeDomainInput) {
        const handleAddExclude = () => {
            const domain = normalizeDomain(excludeDomainInput.value);
            if (!domain) {
                showToast('Ingresa un dominio válido (ej: docs.google.com)');
                return;
            }
            const list = Array.isArray(state.excludedDomains) ? state.excludedDomains : [];
            if (!list.includes(domain)) {
                saveImmediate({ excludedDomains: [...list, domain] });
                renderExcludedSites();
                updateSiteBarUI();
                showToast(`${domain} excluido`);
            }
            excludeDomainInput.value = '';
        };
        addExcludeBtn.addEventListener('click', handleAddExclude);
        excludeDomainInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleAddExclude();
            }
        });
    }

    // ── UI State Hydration ──────────────────────────────────────
    function updateStatus(isEnabled) {
        if (isEnabled) {
            statusMessage.textContent = 'Activo';
            statusMessage.style.color = 'var(--accent-1)';
        } else {
            statusMessage.textContent = 'Inactivo';
            statusMessage.style.color = 'var(--text-secondary)';
        }
        disableableTabs.forEach(tabEl => {
            tabEl.classList.toggle('is-disabled', !isEnabled);
        });
    }

    function updateAdvancedUI(isAdvanced) {
        if (advancedColorsCard) advancedColorsCard.classList.toggle('card-disabled', !isAdvanced);
        if (advancedPresetsCard) advancedPresetsCard.classList.toggle('card-disabled', !isAdvanced);
        if (advancedOverrideNotice) advancedOverrideNotice.style.display = isAdvanced ? 'block' : 'none';
    }

    function updateInternalOptionsUI(enableInternals) {
        if (separateInternalSizeOption) {
            separateInternalSizeOption.style.display = enableInternals ? 'flex' : 'none';
        }
        if (internalSizeContainer) {
            internalSizeContainer.style.display = (enableInternals && separateInternalSize?.checked) ? 'flex' : 'none';
        }
    }

    function updateSyncUI(isSync, browserThemeColors) {
        const headerRow = document.querySelector('.gradient-header-row');
        if (gradientGrid) gradientGrid.classList.toggle('card-disabled', isSync);
        if (headerRow) headerRow.classList.toggle('card-disabled', isSync);

        if (isSync) {
            if (browserThemeColors?.c1 && browserThemeColors?.c2) {
                root.style.setProperty('--accent-1', browserThemeColors.c1);
                root.style.setProperty('--accent-2', browserThemeColors.c2);
                root.style.setProperty('--sc-c1', browserThemeColors.c1);
                root.style.setProperty('--sc-c2', browserThemeColors.c2);
            }
        } else {
            activateTheme(state.theme || DEFAULT_SETTINGS.theme, true);
        }
        updateDimensionPreview();
    }

    function syncPresetDropdowns() {
        if (!advancedSelectsPopulated || !gradientsData.length) return;
        const findNameOrIndex = (nameKey, legacyIdxKey) => {
            const nameVal = state[nameKey];
            if (nameVal && gradientsData.some(g => g.name === nameVal)) return nameVal;
            const idx = state[legacyIdxKey];
            if (idx !== undefined && idx !== null && idx !== '' && gradientsData[idx]) {
                return gradientsData[idx].name;
            }
            return '';
        };
        if (presetThumb) presetThumb.value = findNameOrIndex('advancedThumbGradientName', 'advancedThumbGradientIndex');
        if (presetTrack) presetTrack.value = findNameOrIndex('advancedTrackGradientName', 'advancedTrackGradientIndex');
    }

    function populateAdvancedSelects() {
        if (advancedSelectsPopulated || !gradientsData.length || !presetThumb || !presetTrack) return;
        advancedSelectsPopulated = true;
        const frag1 = document.createDocumentFragment();
        const frag2 = document.createDocumentFragment();
        gradientsData.forEach((grad) => {
            const opt1 = document.createElement('option');
            opt1.value = grad.name;
            opt1.textContent = grad.name;
            frag1.appendChild(opt1);

            const opt2 = document.createElement('option');
            opt2.value = grad.name;
            opt2.textContent = grad.name;
            frag2.appendChild(opt2);
        });
        presetThumb.appendChild(frag1);
        presetTrack.appendChild(frag2);
        syncPresetDropdowns();
    }

    function syncUIFromState() {
        toggleExtension.checked = state.extensionEnabled !== false;
        updateStatus(toggleExtension.checked);

        if (toggleAutoHide) toggleAutoHide.checked = Boolean(state.autoHide);

        toggleText.checked = state.showText !== false;
        customTextContainer.style.display = toggleText.checked ? 'flex' : 'none';
        toggleTextInternal.checked = state.showTextInternal !== false;
        customTextInput.value = state.scrollbarText ?? '';
        textColorInput.value = state.textColor || '#ffffff';

        toggleSync.checked = Boolean(state.syncBrowserTheme);
        updateSyncUI(toggleSync.checked, state.browserThemeColors);

        toggleAdvancedColors.checked = Boolean(state.advancedColorsEnabled);
        updateAdvancedUI(toggleAdvancedColors.checked);
        if (toggleGlassEffect) toggleGlassEffect.checked = Boolean(state.glassEffect);

        trackColorInput.value = state.trackColor || '#141418';
        trackColor2Input.value = state.trackColor2 || '#141418';
        thumbColor1Input.value = state.thumbColor1 || '#a855f7';
        thumbColor2Input.value = state.thumbColor2 || '#3b82f6';

        const size = state.scrollbarSize ?? DEFAULT_SETTINGS.scrollbarSize;
        const radius = state.scrollbarRadius ?? DEFAULT_SETTINGS.scrollbarRadius;
        const internalSize = state.internalScrollbarSize ?? DEFAULT_SETTINGS.internalScrollbarSize;
        const minSize = state.thumbMinSize ?? DEFAULT_SETTINGS.thumbMinSize;

        scrollbarSizeInput.value = size;
        sizeVal.textContent = `${size}px`;

        if (enableHorizontalMain) enableHorizontalMain.checked = state.enableHorizontalMain !== false;

        scrollbarRadiusInput.value = radius;
        radiusVal.textContent = `${radius}px`;

        separateInternalSize.checked = Boolean(state.separateInternalSize);
        internalScrollbarSizeInput.value = internalSize;
        internalSizeVal.textContent = `${internalSize}px`;

        thumbMinSizeInput.value = minSize;
        thumbMinVal.textContent = `${minSize}px`;

        enableInternalScrollbars.checked = Boolean(state.enableInternalScrollbars);
        updateInternalOptionsUI(enableInternalScrollbars.checked);

        syncPresetDropdowns();
        updateStyleCardsSelection();
        updateEffectCardsSelection();
        renderExcludedSites();
        updateSiteBarUI();
        updateDimensionPreview();
    }

    // ── Initial Load ────────────────────────────────────────────
    const ALL_STORAGE_KEYS = [
        ...Object.keys(DEFAULT_SETTINGS),
        'animatedBgEnabled',
        'advancedThumbGradientIndex',
        'advancedTrackGradientIndex'
    ];

    detectCurrentTabHost();
    if (chrome.tabs?.onActivated) {
        chrome.tabs.onActivated.addListener(() => detectCurrentTabHost());
    }
    if (chrome.tabs?.onUpdated) {
        chrome.tabs.onUpdated.addListener((_tabId, changeInfo, tab) => {
            if (tab?.active && changeInfo.status === 'complete') {
                detectCurrentTabHost();
            }
        });
    }

    chrome.storage.local.get(ALL_STORAGE_KEYS, (result) => {
        state = {
            ...DEFAULT_SETTINGS,
            ...result,
            scrollbarSize: result.scrollbarSize ?? DEFAULT_SETTINGS.scrollbarSize,
            scrollbarRadius: result.scrollbarRadius ?? DEFAULT_SETTINGS.scrollbarRadius,
            internalScrollbarSize: result.internalScrollbarSize ?? DEFAULT_SETTINGS.internalScrollbarSize,
            thumbMinSize: result.thumbMinSize ?? DEFAULT_SETTINGS.thumbMinSize,
            enableHorizontalMain: result.enableHorizontalMain !== false,
            animatedSvgStyle: result.animatedSvgStyle || (result.animatedBgEnabled ? 'stripes' : 'none'),
            excludedDomains: Array.isArray(result.excludedDomains) ? result.excludedDomains : []
        };
        syncUIFromState();
    });

    // Load gradients.json
    fetch('../assets/gradients.json')
        .then(res => res.json())
        .then(data => {
            gradientsData = data;
            buildGradientGrid();
            filterGradients(gradientSearch?.value || '');
            if (document.getElementById('tab-advanced')?.classList.contains('active')) {
                populateAdvancedSelects();
            }
            activateTheme(state.theme || DEFAULT_SETTINGS.theme, !toggleSync.checked);
            updateDimensionPreview();

            setTimeout(() => {
                const activeEl = gradientGrid?.querySelector('.gradient-item.active');
                if (activeEl) activeEl.scrollIntoView({ block: 'nearest' });
            }, 80);
        })
        .catch(() => showToast('No se pudieron cargar los gradientes'));

    // ── Event Bindings ──────────────────────────────────────────
    if (gradientSearch) {
        gradientSearch.addEventListener('input', (e) => {
            const val = e.target.value;
            clearTimeout(searchTimer);
            searchTimer = setTimeout(() => filterGradients(val), 60);
        });
    }

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            const tabId = btn.dataset.tab;
            if (tabId === 'styles') {
                ensureStylesTabRendered();
            } else if (tabId === 'advanced') {
                populateAdvancedSelects();
            }
            const target = document.getElementById(`tab-${tabId}`);
            if (target) target.classList.add('active');
        });
    });

    toggleExtension.addEventListener('change', (e) => {
        const isEnabled = e.target.checked;
        saveImmediate({ extensionEnabled: isEnabled });
        updateStatus(isEnabled);
    });

    if (toggleAutoHide) {
        toggleAutoHide.addEventListener('change', (e) => {
            saveImmediate({ autoHide: e.target.checked });
        });
    }

    toggleText.addEventListener('change', (e) => {
        const show = e.target.checked;
        saveImmediate({ showText: show, activeStylePreset: '' });
        customTextContainer.style.display = show ? 'flex' : 'none';
        updateStyleCardsSelection();
        updateDimensionPreview();
    });

    toggleTextInternal.addEventListener('change', (e) => {
        saveImmediate({ showTextInternal: e.target.checked });
    });

    customTextInput.addEventListener('input', (e) => {
        saveDebounced({ scrollbarText: e.target.value, activeStylePreset: '' });
        updateStyleCardsSelection();
        updateDimensionPreview();
    });

    textColorInput.addEventListener('input', (e) => {
        saveDebounced({ textColor: e.target.value });
        updateDimensionPreview();
    });

    toggleSync.addEventListener('change', (e) => {
        const isSync = e.target.checked;
        const patch = { syncBrowserTheme: isSync };
        if (isSync && state.advancedColorsEnabled) {
            patch.advancedColorsEnabled = false;
            if (toggleAdvancedColors) toggleAdvancedColors.checked = false;
            updateAdvancedUI(false);
        }
        saveImmediate(patch);
        chrome.storage.local.get(['browserThemeColors'], (result) => {
            state.browserThemeColors = result.browserThemeColors || null;
            updateSyncUI(isSync, state.browserThemeColors);
        });
    });

    toggleAdvancedColors.addEventListener('change', (e) => {
        const isAdvanced = e.target.checked;
        saveImmediate({ advancedColorsEnabled: isAdvanced });
        updateAdvancedUI(isAdvanced);
        updateDimensionPreview();
    });

    if (toggleGlassEffect) {
        toggleGlassEffect.addEventListener('change', (e) => {
            const checked = e.target.checked;
            const patch = { glassEffect: checked, activeStylePreset: '' };
            if (!checked && state.styleVariant === 'glass') {
                patch.styleVariant = 'default';
            }
            saveImmediate(patch);
            updateStyleCardsSelection();
            updateDimensionPreview();
        });
    }

    if (clearStyleVariantBtn) {
        clearStyleVariantBtn.addEventListener('click', () => {
            saveImmediate({ styleVariant: 'default', activeStylePreset: '', glassEffect: false });
            syncUIFromState();
            showToast('Acabado estándar aplicado');
        });
    }

    presetThumb.addEventListener('change', (e) => {
        const name = e.target.value;
        if (!name) {
            removeStorageKeys(['advancedThumbGradientString', 'advancedThumbGradientName', 'advancedThumbGradientIndex']);
            updateDimensionPreview();
            return;
        }
        const grad = gradientsData.find(g => g.name === name);
        if (!grad) return;
        const colorsStr = grad.colors.join(', ');
        const c1 = grad.colors[0];
        const c2 = grad.colors[grad.colors.length - 1];
        saveImmediate({
            advancedThumbGradientString: colorsStr,
            advancedThumbGradientName: grad.name,
            thumbColor1: c1,
            thumbColor2: c2
        });
        thumbColor1Input.value = c1;
        thumbColor2Input.value = c2;
        updateDimensionPreview();
    });

    presetTrack.addEventListener('change', (e) => {
        const name = e.target.value;
        if (!name) {
            removeStorageKeys(['advancedTrackGradientString', 'advancedTrackGradientName', 'advancedTrackGradientIndex']);
            updateDimensionPreview();
            return;
        }
        const grad = gradientsData.find(g => g.name === name);
        if (!grad) return;
        const colorsStr = grad.colors.join(', ');
        const c1 = grad.colors[0];
        const c2 = grad.colors[grad.colors.length - 1];
        saveImmediate({
            advancedTrackGradientString: colorsStr,
            advancedTrackGradientName: grad.name,
            trackColor: c1,
            trackColor2: c2
        });
        trackColorInput.value = c1;
        trackColor2Input.value = c2;
        updateDimensionPreview();
    });

    trackColorInput.addEventListener('input', (e) => {
        saveDebounced({ trackColor: e.target.value });
        removeStorageKeys(['advancedTrackGradientString', 'advancedTrackGradientName', 'advancedTrackGradientIndex']);
        presetTrack.value = '';
        updateDimensionPreview();
    });

    trackColor2Input.addEventListener('input', (e) => {
        saveDebounced({ trackColor2: e.target.value });
        removeStorageKeys(['advancedTrackGradientString', 'advancedTrackGradientName', 'advancedTrackGradientIndex']);
        presetTrack.value = '';
        updateDimensionPreview();
    });

    thumbColor1Input.addEventListener('input', (e) => {
        saveDebounced({ thumbColor1: e.target.value });
        removeStorageKeys(['advancedThumbGradientString', 'advancedThumbGradientName', 'advancedThumbGradientIndex']);
        presetThumb.value = '';
        updateDimensionPreview();
    });

    thumbColor2Input.addEventListener('input', (e) => {
        saveDebounced({ thumbColor2: e.target.value });
        removeStorageKeys(['advancedThumbGradientString', 'advancedThumbGradientName', 'advancedThumbGradientIndex']);
        presetThumb.value = '';
        updateDimensionPreview();
    });

    scrollbarSizeInput.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        sizeVal.textContent = `${val}px`;
        saveDebounced({ scrollbarSize: val, activeStylePreset: '' });
        updateStyleCardsSelection();
        updateDimensionPreview();
    });

    if (enableHorizontalMain) {
        enableHorizontalMain.addEventListener('change', (e) => {
            saveImmediate({ enableHorizontalMain: e.target.checked });
        });
    }

    enableInternalScrollbars.addEventListener('change', (e) => {
        const isEnabled = e.target.checked;
        saveImmediate({ enableInternalScrollbars: isEnabled });
        updateInternalOptionsUI(isEnabled);
    });

    separateInternalSize.addEventListener('change', (e) => {
        const checked = e.target.checked;
        internalSizeContainer.style.display = checked ? 'flex' : 'none';
        saveImmediate({ separateInternalSize: checked });
    });

    internalScrollbarSizeInput.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        internalSizeVal.textContent = `${val}px`;
        saveDebounced({ internalScrollbarSize: val });
    });

    scrollbarRadiusInput.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        radiusVal.textContent = `${val}px`;
        saveDebounced({ scrollbarRadius: val, activeStylePreset: '' });
        updateStyleCardsSelection();
        updateDimensionPreview();
    });

    thumbMinSizeInput.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        thumbMinVal.textContent = `${val}px`;
        saveDebounced({ thumbMinSize: val, activeStylePreset: '' });
        updateStyleCardsSelection();
    });

    // ── Backup: Export / Import / Reset ─────────────────────────
    if (exportConfigBtn) {
        exportConfigBtn.addEventListener('click', () => {
            const exportData = {};
            for (const key of Object.keys(DEFAULT_SETTINGS)) {
                if (key !== 'browserThemeColors') {
                    exportData[key] = state[key];
                }
            }
            const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'scrollbar-chroma-config.json';
            a.click();
            URL.revokeObjectURL(url);
            showToast('Configuración exportada');
        });
    }

    if (importConfigBtn && importConfigFile) {
        importConfigBtn.addEventListener('click', () => {
            importConfigFile.click();
        });
        importConfigFile.addEventListener('change', (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                try {
                    const parsed = JSON.parse(String(reader.result));
                    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
                        throw new Error('Formato inválido');
                    }
                    const sanitized = {};
                    for (const key of Object.keys(DEFAULT_SETTINGS)) {
                        if (key !== 'browserThemeColors' && Object.prototype.hasOwnProperty.call(parsed, key)) {
                            sanitized[key] = parsed[key];
                        }
                    }
                    if (Object.keys(sanitized).length === 0) {
                        throw new Error('Sin claves válidas');
                    }
                    saveImmediate(sanitized, () => {
                        syncUIFromState();
                        activateTheme(state.theme, !state.syncBrowserTheme);
                        showToast('Configuración importada');
                    });
                } catch (_) {
                    showToast('Archivo JSON inválido');
                } finally {
                    importConfigFile.value = '';
                }
            };
            reader.readAsText(file);
        });
    }

    if (resetConfigBtn) {
        resetConfigBtn.addEventListener('click', () => {
            if (!resetAwaitingConfirm) {
                resetAwaitingConfirm = true;
                resetConfigBtn.textContent = '¿Confirmar?';
                resetConfigBtn.classList.add('confirm');
                clearTimeout(resetConfirmTimer);
                resetConfirmTimer = setTimeout(() => {
                    resetAwaitingConfirm = false;
                    resetConfigBtn.textContent = 'Restaurar';
                    resetConfigBtn.classList.remove('confirm');
                }, 3000);
                return;
            }

            clearTimeout(resetConfirmTimer);
            resetAwaitingConfirm = false;
            resetConfigBtn.textContent = 'Restaurar';
            resetConfigBtn.classList.remove('confirm');

            const preservedBrowserTheme = state.browserThemeColors;
            const cleanDefaults = { ...DEFAULT_SETTINGS, browserThemeColors: preservedBrowserTheme };
            chrome.storage.local.clear(() => {
                chrome.storage.local.set(cleanDefaults, () => {
                    state = { ...cleanDefaults };
                    syncUIFromState();
                    activateTheme(state.theme, !state.syncBrowserTheme);
                    showToast('Valores restaurados');
                });
            });
        });
    }

    // Listen for live browserThemeColors updates from background.js
    chrome.storage.onChanged.addListener((changes, namespace) => {
        if (namespace === 'local' && changes.browserThemeColors) {
            state.browserThemeColors = changes.browserThemeColors.newValue || null;
            if (toggleSync.checked) {
                updateSyncUI(true, state.browserThemeColors);
            }
        }
    });

    // ── Floating Window & Sidebar ───────────────────────────────
    const openWindowBtn = document.getElementById('open-window');
    if (openWindowBtn) {
        openWindowBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const popupUrl = chrome.runtime?.getURL
                ? chrome.runtime.getURL('popup/popup.html')
                : 'popup.html';
            chrome.windows.create({
                url: popupUrl,
                type: 'popup',
                width: 380,
                height: 640
            });
        });
    }

    const openSidebarBtn = document.getElementById('open-sidebar');
    if (openSidebarBtn) {
        openSidebarBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (typeof browser !== 'undefined' && browser.sidebarAction) {
                browser.sidebarAction.open();
                window.close();
            } else {
                showToast('Panel lateral disponible solo en Firefox');
            }
        });
    }

    // ── Lightbox Modal ──────────────────────────────────────────
    const openLightbox = document.getElementById('open-lightbox');
    const lightboxModal = document.getElementById('lightbox-modal');
    const lightboxClose = document.querySelector('.lightbox-close');

    if (openLightbox && lightboxModal) {
        openLightbox.addEventListener('click', () => lightboxModal.classList.add('active'));
        if (lightboxClose) {
            lightboxClose.addEventListener('click', () => lightboxModal.classList.remove('active'));
        }
        lightboxModal.addEventListener('click', (e) => {
            if (e.target === lightboxModal) lightboxModal.classList.remove('active');
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && lightboxModal.classList.contains('active')) {
                lightboxModal.classList.remove('active');
            }
        });
    }
});
