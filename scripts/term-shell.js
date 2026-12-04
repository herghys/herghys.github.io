(function () {
    'use strict';

    var ROOT = window.HERGHYS_ROOT || '';
    var INITIAL_VIEW = window.HERGHYS_INITIAL_VIEW || 'about:whoami';
    var IS_HTTP = window.location.protocol === 'http:' || window.location.protocol === 'https:';

    var EXT_MAP = {
        cinda: 'png',
        duckybubble: 'jpg',
        duckypop: 'png',
        eksponengame: 'png',
        fortunehunter: 'jpg',
        logibot: 'png',
        periodictable: 'png',
        simurda: 'jpg'
    };

    var FEATURED_FALLBACK = [
        {
            title: 'Cinda: Virtual Dress Up',
            badge: 'Commercial · 3D Avatar',
            timeline: '2023–2024',
            description: '3D avatar generation from selfies, dress-up & AssetBundle streaming.',
            technologies: ['Unity3D', 'C#', 'Firebase'],
            link: 'https://play.google.com/store/apps/details?id=com.newfemmewanitaindonesia.cinda',
            linkText: 'Google Play',
            screenshot: { folder: 'cinda', ext: 'png', count: 20 }
        },
        {
            title: 'Duckie Bubble',
            badge: 'Telegram WebApp',
            timeline: '2024',
            description: 'Unity WebGL bubble shooter inside Telegram Bot via REST & JSLib bridge.',
            technologies: ['Unity WebGL', 'JSLib', 'REST API'],
            link: 'https://t.me/DuckieLandBot/DuckieBubbles/',
            linkText: 'Telegram',
            screenshot: { folder: 'duckybubble', ext: 'jpg', count: 9 }
        },
        {
            title: 'Fortune Hunter',
            badge: 'Open Source · 2D Game',
            timeline: '2020',
            description: '2D dungeon action-adventure with tilemap combat and AI patrols.',
            technologies: ['Unity2D', 'C#', 'Tilemap'],
            link: 'https://github.com/herghys/FortuneHunter',
            linkText: 'GitHub',
            screenshot: { folder: 'fortunehunter', ext: 'jpg', count: 10 }
        },
        {
            title: 'Periodic Table (Atomic)',
            badge: 'Open Source · AR',
            timeline: '2020',
            description: 'Augmented Reality chemistry app rendering 3D atomic models via Vuforia.',
            technologies: ['Unity3D', 'Vuforia AR', 'C#'],
            link: 'https://github.com/herghys/Periodic-Table',
            linkText: 'GitHub',
            screenshot: { folder: 'periodictable', ext: 'png', count: 3 }
        }
    ];

    var currentView = INITIAL_VIEW;
    var activeDockGroup = INITIAL_VIEW.split(':')[0] || 'about';
    var activePortfolioCat = 'all';
    var railSearchQuery = '';
    var railSearchRafId = null;

    var portfolioProjects = [];
    var portfolioCards = [];
    var portfolioLoaded = false;
    var currentCategory = 'all';
    var searchQuery = '';
    var searchRafId = null;
    var justFocusedViaSlash = false;

    var featuredItems = [];
    var aboutLoaded = false;

    var openWindows = {};
    var windowOrder = [];
    var focusedWinKey = null;
    var zCounter = 20;

    var activeLightbox = { title: '', images: [], index: 0 };

    function escapeHtml(value) {
        return String(value || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function parseViewFromHash() {
        var h = (window.location.hash || '').replace(/^#/, '');
        if (!h) return null;
        if (/^(about|portfolio):[a-z0-9-]+$/i.test(h)) {
            return h.toLowerCase();
        }
        return null;
    }

    function formatProjectTimeline(project) {
        if (!project || !project.projectTime) return '';
        var s = project.projectTime.startDate || '';
        var e = project.projectTime.currentlyWorking ? 'Present' : (project.projectTime.endDate || '');
        if (s && e) return s + ' – ' + e;
        return s || e;
    }

    function getProjectBadgeMeta(project) {
        if (project.isClientProject || project.isFreelanceProject) return { label: 'Client Project', cls: 'badge-client' };
        if (project.isOpenSource) return { label: 'Open Source', cls: 'badge-oss' };
        if (project.isPersonalProject && project.title !== 'Pong Evolved' && project.title !== 'Tap!') return { label: 'Personal', cls: 'badge-personal' };
        return { label: 'Commercial', cls: 'badge-commercial' };
    }

    function getProjectShotUrls(project) {
        if (!project || !project.screenshot || !project.screenshot.path || !Array.isArray(project.screenshot.images)) return [];
        var folder = project.screenshot.path;
        var ext = EXT_MAP[folder] || 'png';
        return project.screenshot.images.map(function (n) {
            return ROOT + 'portfolio/assets/portfolios/' + folder + '/' + n + '.' + ext;
        });
    }

    var CONTENT_TAB_GROUPS = {
        about: [
            { view: 'about:whoami', label: 'WhoAmI', sub: 'Profile, bio & core stack' },
            { view: 'about:highlights', label: 'Highlights', sub: 'Selected shipped works', count: '4' },
            { view: 'about:experience', label: 'Experience', sub: 'Studio & engineering roles', count: '3' },
            { view: 'about:contacts', label: 'Contacts', sub: 'Email, GitHub & LinkedIn' }
        ],
        portfolio: [
            { cat: 'all', view: 'portfolio:all', label: 'All Projects', sub: 'Complete shipped index', countKey: 'all', count: '34' },
            { cat: 'commercial', view: 'portfolio:commercial', label: 'Commercial', sub: 'Studio & client releases', countKey: 'commercial', count: '24' },
            { cat: 'client', view: 'portfolio:client', label: 'Client Projects', sub: 'Custom contract builds', countKey: 'client', count: '9' },
            { cat: 'games', view: 'portfolio:games', label: 'Games & Interactive', sub: '2D, 3D & WebGL titles', countKey: 'games', count: '24' },
            { cat: 'ar-vr-sim', view: 'portfolio:ar-vr-sim', label: 'AR / VR & Sim', sub: 'Vive, Quest & Vuforia', countKey: 'ar-vr-sim', count: '7' },
            { cat: 'multiplayer', view: 'portfolio:multiplayer', label: 'Multiplayer', sub: 'Photon & networked VR', countKey: 'multiplayer', count: '2' },
            { cat: 'personal', view: 'portfolio:personal', label: 'Personal', sub: 'Indie tools & experiments', countKey: 'personal', count: '12' },
            { cat: 'opensource', view: 'portfolio:opensource', label: 'Open Source', sub: 'Public GitHub repositories', countKey: 'opensource', count: '7' }
        ]
    };

    var GROUP_LABELS = {
        about: 'About',
        portfolio: 'Projects'
    };

    function getViewMeta(viewId) {
        if (viewId.indexOf('project:') === 0) {
            var idx = parseInt(viewId.split(':')[1], 10);
            var p = portfolioProjects[idx];
            var pTitle = p ? p.title : ('Project #' + idx);
            var slug = pTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
            return {
                panelId: null,
                group: 'portfolio',
                sub: slug || String(idx),
                groupLabel: 'Projects',
                subLabel: pTitle,
                dir: '~/projects',
                cmd: 'cat ./projects/' + (slug || idx) + '.md',
                title: 'herghys@dev: ~/projects/' + pTitle + ' — zsh'
            };
        }

        var parts = viewId.split(':');
        var group = parts[0];
        var sub = parts[1] || 'all';
        var defs = CONTENT_TAB_GROUPS[group] || [];
        var found = defs.filter(function (d) { return d.view === viewId; })[0];
        var subLabel = found ? found.label : sub;
        var cmds = {
            whoami: 'cat ./about/whoami.txt',
            highlights: 'ls -l ./about/highlights',
            experience: 'cat ./about/experience.log',
            contacts: 'cat ./about/contact.conf'
        };

        return {
            panelId: group === 'about' ? 'panel-about-' + sub : 'panel-' + group,
            group: group,
            sub: sub,
            groupLabel: GROUP_LABELS[group] || group,
            subLabel: subLabel,
            dir: group === 'about' ? '~/about' : '~/projects',
            cmd: group === 'about' ? (cmds[sub] || 'cat ./about/' + sub) : (sub === 'all' ? 'ls -la ./projects --all' : 'ls -la ./projects --filter=' + sub),
            title: 'herghys@dev: ~/' + (group === 'portfolio' ? 'projects/' + sub : group + '/' + sub) + ' — zsh'
        };
    }

    function windowKeyForView(viewId) {
        if (viewId.indexOf('portfolio:') === 0) return 'portfolio';
        return viewId;
    }

    var portfolioCounts = { all: 34, commercial: 24, client: 9, games: 24, 'ar-vr-sim': 7, multiplayer: 2, personal: 12, opensource: 7 };

    function renderDockState() {
        var wrap = document.getElementById('dock-rails-wrap');
        if (wrap) {
            wrap.classList.toggle('has-projects-rail', activeDockGroup === 'portfolio');
        }
        renderContentRail(activeDockGroup);
        if (activeDockGroup === 'portfolio') {
            renderProjectsRail();
        }
    }

    function getWindowStateFlag(winEntry, isFocused) {
        if (!winEntry) return '';
        if (winEntry.minimized) return '<span class="content-win-flag">[min]</span>';
        if (winEntry.pinned) return '<span class="content-win-flag">[pin]</span>';
        if (!isFocused) return '<span class="content-win-flag">[open]</span>';
        return '';
    }

    function renderProjectsRail() {
        var listEl = document.getElementById('projects-rail-list');
        var catEl = document.getElementById('projects-rail-cat');
        var countEl = document.getElementById('projects-rail-count');
        var gridBtn = document.getElementById('rail-grid-btn');

        var catDef = CONTENT_TAB_GROUPS.portfolio.filter(function (c) { return c.cat === activePortfolioCat; })[0];
        var catLabel = catDef ? catDef.label : 'All Projects';
        if (catEl) catEl.textContent = catLabel;

        if (!portfolioLoaded) {
            if (listEl) listEl.innerHTML = '<p class="loading-note">Loading projects...</p>';
            return;
        }

        var isAll = activePortfolioCat === 'all';
        var q = railSearchQuery;
        var filtered = portfolioProjects.filter(function (p) {
            var catOk = isAll || p._catSet.has(activePortfolioCat);
            var qOk = !q || p._searchIndex.indexOf(q) !== -1;
            return catOk && qOk;
        });

        if (countEl) countEl.textContent = filtered.length + (filtered.length === 1 ? ' project' : ' projects');
        if (gridBtn) gridBtn.textContent = '> open category grid (' + (portfolioCounts[activePortfolioCat] || filtered.length) + ')';

        if (!listEl) return;
        if (!filtered.length) {
            listEl.innerHTML = '<p class="loading-note">No matching projects.</p>';
            return;
        }

        listEl.innerHTML = filtered.map(function (p) {
            var winKey = 'project:' + p._index;
            var winEntry = openWindows[winKey];
            var isFocused = focusedWinKey === winKey && winEntry && !winEntry.minimized;
            var isMin = Boolean(winEntry && winEntry.minimized);
            var isBg = Boolean(winEntry && !winEntry.minimized && !isFocused);

            var cls = 'content-tab-card';
            if (isFocused) cls += ' is-active';
            else if (isMin) cls += ' is-minimized-tab';
            else if (isBg) cls += ' is-open-bg';

            var stateHtml = getWindowStateFlag(winEntry, isFocused);
            var badge = getProjectBadgeMeta(p).label;
            var shots = getProjectShotUrls(p).length;
            var shotMeta = shots ? (' · ' + shots + ' img') : '';
            var techSummary = (p.technologies || []).slice(0, 2).join(', ');
            var subLine = badge + shotMeta + (techSummary ? ' · ' + techSummary : '');

            return '<button type="button" class="' + cls + '" role="option" aria-selected="' + (isFocused ? 'true' : 'false') + '" data-project-idx="' + p._index + '">' +
                '<div class="content-tab-top">' +
                    '<span class="content-tab-title"><span class="content-tab-caret">&gt;</span><span>' + escapeHtml(p.title) + '</span></span>' +
                    '<span class="content-tab-meta">' + stateHtml + '</span>' +
                '</div>' +
                '<span class="content-tab-sub">' + escapeHtml(subLine) + '</span>' +
            '</button>';
        }).join('');
    }

    function renderContentRail(group) {
        var listEl = document.getElementById('content-tab-list');
        var pathEl = document.getElementById('content-rail-path');
        var countEl = document.getElementById('content-rail-count');
        var defs = CONTENT_TAB_GROUPS[group] || [];

        if (pathEl) pathEl.textContent = group === 'portfolio' ? '~/categories' : '~/about';
        if (countEl) countEl.textContent = defs.length + (defs.length === 1 ? ' item' : ' categories');

        document.querySelectorAll('.explorer-item[data-group]').forEach(function (btn) {
            var match = btn.getAttribute('data-group') === group;
            btn.classList.toggle('is-active', match);
            btn.setAttribute('aria-current', match ? 'true' : 'false');
        });

        if (!listEl) return;
        listEl.innerHTML = defs.map(function (tab) {
            var countVal = tab.countKey && portfolioCounts[tab.countKey] !== undefined
                ? portfolioCounts[tab.countKey]
                : tab.count;
            var countHtml = countVal !== undefined
                ? '<span class="content-tab-count">' + countVal + '</span>'
                : '';

            if (group === 'portfolio') {
                var selectedCat = tab.cat === activePortfolioCat;
                return '<button type="button" class="content-tab-card' + (selectedCat ? ' is-active' : '') + '" role="tab" aria-selected="' + (selectedCat ? 'true' : 'false') + '" data-cat="' + tab.cat + '">' +
                    '<div class="content-tab-top">' +
                        '<span class="content-tab-title"><span class="content-tab-caret">&gt;</span><span>' + escapeHtml(tab.label) + '</span></span>' +
                        '<span class="content-tab-meta">' + countHtml + '</span>' +
                    '</div>' +
                    '<span class="content-tab-sub">' + escapeHtml(tab.sub) + '</span>' +
                '</button>';
            }

            var winKey = windowKeyForView(tab.view);
            var winEntry = openWindows[winKey];
            var isFocused = focusedWinKey === winKey && winEntry && !winEntry.minimized;
            var isMin = Boolean(winEntry && winEntry.minimized);
            var isBg = Boolean(winEntry && !winEntry.minimized && !isFocused);

            var cls = 'content-tab-card';
            if (isFocused) cls += ' is-active';
            else if (isMin) cls += ' is-minimized-tab';
            else if (isBg) cls += ' is-open-bg';

            var stateHtml = getWindowStateFlag(winEntry, isFocused);

            return '<button type="button" class="' + cls + '" role="tab" aria-selected="' + (isFocused ? 'true' : 'false') + '" data-view="' + tab.view + '">' +
                '<div class="content-tab-top">' +
                    '<span class="content-tab-title"><span class="content-tab-caret">&gt;</span><span>' + escapeHtml(tab.label) + '</span></span>' +
                    '<span class="content-tab-meta">' + stateHtml + countHtml + '</span>' +
                '</div>' +
                '<span class="content-tab-sub">' + escapeHtml(tab.sub) + '</span>' +
            '</button>';
        }).join('');
    }

    function layoutMinimizedWindows() {
        var stage = document.getElementById('desktop-stage');
        var launcher = document.getElementById('desktop-launcher');
        var keys = windowOrder.filter(function (k) { return Boolean(openWindows[k]); });

        if (launcher) {
            launcher.classList.toggle('is-visible', keys.length === 0);
        }

        if (!stage) return;
        var minKeys = keys.filter(function (k) { return openWindows[k].minimized; });
        if (!minKeys.length || window.innerWidth <= 960) return;

        var slotWidth = 272;
        var rowHeight = 46;
        var cols = Math.max(1, Math.floor((stage.clientWidth - 28) / slotWidth));
        var stageH = stage.clientHeight || 600;

        minKeys.forEach(function (k, idx) {
            var entry = openWindows[k];
            var col = idx % cols;
            var row = Math.floor(idx / cols);
            entry.el.style.left = (16 + col * slotWidth) + 'px';
            entry.el.style.top = Math.max(12, stageH - 52 - row * rowHeight) + 'px';
        });
    }

    function syncWindowTitle(entry) {
        if (!entry) return;
        var meta = getViewMeta(entry.viewId);
        var titleEl = entry.el.querySelector('.ide-title');
        if (titleEl) {
            titleEl.textContent = entry.minimized ? meta.subLabel : meta.title;
        }
    }

    function applyWindowZIndex(entry) {
        if (!entry || !entry.el) return;
        entry.el.style.zIndex = String((entry.pinned ? 300 : 0) + entry.z);
    }

    function togglePinWindow(winKey) {
        var entry = openWindows[winKey];
        if (!entry) return;
        entry.pinned = !entry.pinned;
        entry.el.classList.toggle('is-pinned', entry.pinned);
        var pinBtn = entry.el.querySelector('.win-ctrl-pin');
        if (pinBtn) {
            pinBtn.classList.toggle('is-active', entry.pinned);
            pinBtn.setAttribute('aria-pressed', entry.pinned ? 'true' : 'false');
            pinBtn.setAttribute('title', entry.pinned ? 'Unpin Window' : 'Pin Always on Top');
        }
        focusWindow(winKey);
    }

    function focusWindow(winKey) {
        var entry = openWindows[winKey];
        if (!entry) return;

        if (entry.minimized) {
            entry.minimized = false;
            entry.el.classList.remove('is-minimized');
            if (entry.savedLeft) entry.el.style.left = entry.savedLeft;
            if (entry.savedTop) entry.el.style.top = entry.savedTop;
            if (entry.savedWidth) entry.el.style.width = entry.savedWidth;
            if (entry.savedHeight) entry.el.style.height = entry.savedHeight;
            var minBtn = entry.el.querySelector('.win-ctrl-min');
            if (minBtn) minBtn.setAttribute('title', 'Minimize');
        }
        syncWindowTitle(entry);

        zCounter++;
        entry.z = zCounter;
        applyWindowZIndex(entry);

        focusedWinKey = winKey;
        currentView = entry.viewId;

        Object.keys(openWindows).forEach(function (k) {
            openWindows[k].el.classList.toggle('is-focused', k === winKey);
        });

        var mobileLabel = document.getElementById('mobile-active-label');
        if (mobileLabel) mobileLabel.textContent = entry.viewId.replace(':', '/');

        layoutMinimizedWindows();
        renderDockState();
    }

    function minimizeWindow(winKey) {
        var entry = openWindows[winKey];
        if (!entry) return;
        if (entry.minimized) {
            focusWindow(winKey);
            return;
        }

        entry.savedLeft = entry.el.style.left || '28px';
        entry.savedTop = entry.el.style.top || '22px';
        entry.savedWidth = entry.el.style.width || '';
        entry.savedHeight = entry.el.style.height || '';
        entry.el.classList.remove('is-maximized', 'is-focused');
        var maxBtn = entry.el.querySelector('.win-ctrl-max');
        if (maxBtn) maxBtn.setAttribute('aria-pressed', 'false');

        entry.minimized = true;
        entry.el.classList.add('is-minimized');
        syncWindowTitle(entry);
        var minBtn = entry.el.querySelector('.win-ctrl-min');
        if (minBtn) minBtn.setAttribute('title', 'Restore');

        if (focusedWinKey === winKey) {
            focusedWinKey = findTopVisibleWindowKey();
            if (focusedWinKey) {
                openWindows[focusedWinKey].el.classList.add('is-focused');
                currentView = openWindows[focusedWinKey].viewId;
            }
        }
        layoutMinimizedWindows();
        renderDockState();
    }

    function closeWindow(winKey) {
        var entry = openWindows[winKey];
        if (!entry) return;

        var park = document.getElementById('panel-park');
        if (entry.panel && park) {
            entry.panel.classList.remove('is-active');
            park.appendChild(entry.panel);
        }
        if (entry.el && entry.el.parentNode) {
            entry.el.parentNode.removeChild(entry.el);
        }

        delete openWindows[winKey];
        windowOrder = windowOrder.filter(function (k) { return k !== winKey; });

        if (focusedWinKey === winKey) {
            focusedWinKey = findTopVisibleWindowKey();
            if (focusedWinKey) {
                openWindows[focusedWinKey].el.classList.add('is-focused');
                currentView = openWindows[focusedWinKey].viewId;
            }
        }

        layoutMinimizedWindows();
        renderDockState();
    }

    function findTopVisibleWindowKey() {
        var bestKey = null;
        var bestZ = -1;
        Object.keys(openWindows).forEach(function (k) {
            var e = openWindows[k];
            var visualZ = (e.pinned ? 300 : 0) + e.z;
            if (!e.minimized && visualZ > bestZ) {
                bestZ = visualZ;
                bestKey = k;
            }
        });
        return bestKey;
    }

    function bindWindowDragging(winEl, titlebarEl, winKey) {
        var startX = 0;
        var startY = 0;
        var baseLeft = 0;
        var baseTop = 0;
        var dragging = false;

        titlebarEl.addEventListener('pointerdown', function (e) {
            if (e.button !== 0 || e.target.closest('.win-ctrl-btn')) return;
            if (winEl.classList.contains('is-minimized')) {
                focusWindow(winKey);
                return;
            }
            if (winEl.classList.contains('is-maximized') || window.innerWidth <= 960) return;

            focusWindow(winKey);
            dragging = true;
            startX = e.clientX;
            startY = e.clientY;
            baseLeft = winEl.offsetLeft;
            baseTop = winEl.offsetTop;
            winEl.classList.add('is-dragging');
            try { titlebarEl.setPointerCapture(e.pointerId); } catch (err) {}
        });

        titlebarEl.addEventListener('pointermove', function (e) {
            if (!dragging) return;
            var stage = document.getElementById('desktop-stage');
            var maxX = stage ? Math.max(0, stage.clientWidth - 220) : 800;
            var maxY = stage ? Math.max(0, stage.clientHeight - 100) : 600;
            var nextLeft = Math.max(0, Math.min(maxX, baseLeft + (e.clientX - startX)));
            var nextTop = Math.max(0, Math.min(maxY, baseTop + (e.clientY - startY)));
            winEl.style.left = nextLeft + 'px';
            winEl.style.top = nextTop + 'px';
        });

        function stopDrag() {
            if (!dragging) return;
            dragging = false;
            winEl.classList.remove('is-dragging');
        }

        titlebarEl.addEventListener('pointerup', stopDrag);
        titlebarEl.addEventListener('pointercancel', stopDrag);
    }

    function bindWindowResize(winEl, winKey) {
        var dirs = ['n', 's', 'e', 'w', 'nw', 'ne', 'sw', 'se'];
        dirs.forEach(function (dir) {
            var handle = document.createElement('div');
            handle.className = 'win-resize-handle win-resize-' + dir;
            handle.setAttribute('data-resize', dir);
            winEl.appendChild(handle);
        });

        var resizing = false;
        var activeDir = '';
        var startX = 0;
        var startY = 0;
        var startRect = { left: 0, top: 0, width: 0, height: 0 };
        var MIN_W = 360;
        var MIN_H = 260;

        winEl.addEventListener('pointerdown', function (e) {
            var handle = e.target.closest('.win-resize-handle');
            if (!handle || e.button !== 0) return;
            if (winEl.classList.contains('is-minimized') || winEl.classList.contains('is-maximized') || window.innerWidth <= 960) return;

            e.preventDefault();
            e.stopPropagation();
            focusWindow(winKey);

            resizing = true;
            activeDir = handle.getAttribute('data-resize') || '';
            startX = e.clientX;
            startY = e.clientY;
            startRect = {
                left: winEl.offsetLeft,
                top: winEl.offsetTop,
                width: winEl.offsetWidth,
                height: winEl.offsetHeight
            };
            winEl.classList.add('is-resizing');
            try { handle.setPointerCapture(e.pointerId); } catch (err) {}
        });

        winEl.addEventListener('pointermove', function (e) {
            if (!resizing) return;
            var stage = document.getElementById('desktop-stage');
            var stageW = stage ? stage.clientWidth : window.innerWidth;
            var stageH = stage ? stage.clientHeight : window.innerHeight;
            var dx = e.clientX - startX;
            var dy = e.clientY - startY;

            var left = startRect.left;
            var top = startRect.top;
            var width = startRect.width;
            var height = startRect.height;

            if (activeDir.indexOf('e') !== -1) {
                width = Math.max(MIN_W, Math.min(stageW - left, startRect.width + dx));
            }
            if (activeDir.indexOf('s') !== -1) {
                height = Math.max(MIN_H, Math.min(stageH - top, startRect.height + dy));
            }
            if (activeDir.indexOf('w') !== -1) {
                var maxShiftLeft = startRect.width - MIN_W;
                var nextLeft = Math.max(0, Math.min(startRect.left + maxShiftLeft, startRect.left + dx));
                width = startRect.width + (startRect.left - nextLeft);
                left = nextLeft;
            }
            if (activeDir.indexOf('n') !== -1) {
                var maxShiftTop = startRect.height - MIN_H;
                var nextTop = Math.max(0, Math.min(startRect.top + maxShiftTop, startRect.top + dy));
                height = startRect.height + (startRect.top - nextTop);
                top = nextTop;
            }

            winEl.style.left = left + 'px';
            winEl.style.top = top + 'px';
            winEl.style.width = width + 'px';
            winEl.style.height = height + 'px';
        });

        function stopResize() {
            if (!resizing) return;
            resizing = false;
            winEl.classList.remove('is-resizing');
        }

        winEl.addEventListener('pointerup', stopResize);
        winEl.addEventListener('pointercancel', stopResize);
    }

    function mountPanelIntoWindow(winKey) {
        var entry = openWindows[winKey];
        if (!entry) return;
        var meta = getViewMeta(entry.viewId);
        var panel = document.getElementById(meta.panelId);
        if (!panel) return;
        var viewport = entry.el.querySelector('.ide-viewport');
        if (!viewport) return;

        if (panel.parentNode !== viewport) {
            panel.classList.add('is-active');
            viewport.appendChild(panel);
            entry.panel = panel;
        }
    }

    function createTerminalWindow(winKey, viewId) {
        var layer = document.getElementById('desktop-windows-layer');
        if (!layer) return null;

        var meta = getViewMeta(viewId);
        var cascade = windowOrder.length % 5;
        var winEl = document.createElement('section');
        winEl.className = 'ide-window';
        winEl.setAttribute('data-win-key', winKey);
        winEl.style.left = (28 + cascade * 26) + 'px';
        winEl.style.top = (22 + cascade * 22) + 'px';

        winEl.innerHTML =
            '<header class="ide-titlebar">' +
                '<div class="ide-titlebar-left">' +
                    '<span class="term-win-prompt-tag">&gt;_</span>' +
                    '<div class="ide-title">' + escapeHtml(meta.title) + '</div>' +
                '</div>' +
                '<div class="ide-titlebar-right">' +
                    '<div class="term-win-controls">' +
                        '<button type="button" class="win-ctrl-btn win-ctrl-pin" aria-label="Pin window on top" aria-pressed="false" title="Pin Always on Top">' +
                            '<svg class="win-pin-icon" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M9.828 1.5l4.672 4.672-1.06 1.06-.94-.94-3.182 3.182.94 2.828-1.06 1.06-2.828-2.828-3.89 3.89-.707-.707 3.89-3.89L2.824 6.999l1.06-1.06 2.828.94L9.894 3.7l-.94-.94 1.06-1.06z"/></svg>' +
                        '</button>' +
                        '<button type="button" class="win-ctrl-btn win-ctrl-min" aria-label="Minimize window" title="Minimize">_</button>' +
                        '<button type="button" class="win-ctrl-btn win-ctrl-max" aria-label="Maximize window" title="Maximize / Restore">&#9633;</button>' +
                        '<button type="button" class="win-ctrl-btn win-ctrl-close" aria-label="Close window" title="Close">&times;</button>' +
                    '</div>' +
                '</div>' +
            '</header>' +
            '<div class="ide-main">' +
                '<div class="ide-breadcrumb">' +
                    '<div class="cmd-prompt">' +
                        '<span class="prompt-user">herghys@dev</span><span class="prompt-sep">:</span><span class="prompt-dir">' + escapeHtml(meta.dir) + '</span><span class="prompt-sig">$</span>' +
                        '<span class="prompt-cmd">' + escapeHtml(meta.cmd) + '</span>' +
                    '</div>' +
                    '<div class="breadcrumb-actions">' +
                        '<button type="button" class="bc-btn" data-view="about:contacts">Contacts</button>' +
                        '<button type="button" class="bc-btn" data-view="portfolio:all">Projects (34)</button>' +
                    '</div>' +
                '</div>' +
                '<div class="ide-viewport"><p class="loading-note">Loading buffer...</p></div>' +
            '</div>' +
            '<footer class="win-details-pane">' +
                '<div class="details-left">' +
                    '<span class="details-badge">' + escapeHtml(meta.subLabel) + '</span>' +
                    '<span>' + escapeHtml(meta.dir + '/' + meta.sub) + '</span>' +
                '</div>' +
                '<div class="details-right"><span>window #' + (windowOrder.length + 1) + '</span></div>' +
            '</footer>';

        var pinBtn = winEl.querySelector('.win-ctrl-pin');
        var minBtn = winEl.querySelector('.win-ctrl-min');
        var maxBtn = winEl.querySelector('.win-ctrl-max');
        var closeBtn = winEl.querySelector('.win-ctrl-close');
        var titlebar = winEl.querySelector('.ide-titlebar');

        winEl.addEventListener('pointerdown', function () {
            if (focusedWinKey !== winKey) focusWindow(winKey);
        });
        if (pinBtn) {
            pinBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                togglePinWindow(winKey);
            });
        }
        if (minBtn) {
            minBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                minimizeWindow(winKey);
            });
        }
        if (maxBtn) {
            maxBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                var wasMin = entry.minimized;
                focusWindow(winKey);
                if (wasMin) {
                    winEl.classList.add('is-maximized');
                } else {
                    winEl.classList.toggle('is-maximized');
                }
                maxBtn.setAttribute('aria-pressed', winEl.classList.contains('is-maximized') ? 'true' : 'false');
            });
        }
        if (closeBtn) {
            closeBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                closeWindow(winKey);
            });
        }
        if (titlebar) bindWindowDragging(winEl, titlebar, winKey);
        bindWindowResize(winEl, winKey);

        var entry = {
            key: winKey,
            viewId: viewId,
            el: winEl,
            panel: null,
            minimized: false,
            pinned: false,
            z: zCounter
        };

        openWindows[winKey] = entry;
        windowOrder.push(winKey);
        layer.appendChild(winEl);

        var viewport = winEl.querySelector('.ide-viewport');
        var existingPanel = document.getElementById(meta.panelId);
        if (existingPanel && viewport) {
            viewport.innerHTML = '';
            existingPanel.classList.add('is-active');
            viewport.appendChild(existingPanel);
            entry.panel = existingPanel;
        }

        return entry;
    }

    function renderProjectWindowContent(winEl, idx) {
        var project = portfolioProjects[idx];
        var viewport = winEl.querySelector('.ide-viewport');
        if (!viewport) return;
        if (!project) {
            viewport.innerHTML = '<p class="loading-note">Loading project #' + idx + '...</p>';
            return;
        }

        var timeline = formatProjectTimeline(project);
        var badge = getProjectBadgeMeta(project);
        var isCommercialOrClient = project.isWorkProject || project.isClientProject || project.isFreelanceProject;
        var shots = getProjectShotUrls(project);

        var tasksHtml = (project.tasks && project.tasks.length)
            ? '<div><div class="proj-detail-section-title">Key Contributions</div><ul class="proj-tasks-list">' +
                project.tasks.map(function (t) { return '<li>' + escapeHtml(t) + '</li>'; }).join('') +
              '</ul></div>'
            : '';

        var techHtml = (project.technologies && project.technologies.length)
            ? '<div><div class="proj-detail-section-title">Tech Stack</div><div class="tech-pills">' +
                project.technologies.map(function (t) { return '<span class="tech-pill">' + escapeHtml(t) + '</span>'; }).join('') +
              '</div></div>'
            : '';

        var repoHtml = (project.repo && project.repo.link && !project.repo.isPrivate)
            ? '<a href="' + escapeHtml(project.repo.link) + '" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Repository &nearr;</a>'
            : '<span class="badge-private">' + (isCommercialOrClient ? 'Confidential' : 'Private Source') + '</span>';

        var storeHtml = '';
        if (project.store && project.store.isAvailable && project.store.link) {
            var label = project.store.buttonText || 'Live Demo';
            var lower = project.store.link.toLowerCase();
            if (lower.indexOf('play.google.com') !== -1) label = 'Google Play';
            else if (lower.indexOf('t.me') !== -1) label = 'Telegram App';
            storeHtml = '<a href="' + escapeHtml(project.store.link) + '" target="_blank" rel="noopener noreferrer" class="btn btn-primary">' + escapeHtml(label) + ' &nearr;</a>';
        }

        var shotsHtml = shots.length
            ? '<div><div class="proj-detail-section-title">Screenshots (' + shots.length + ')</div><div class="proj-shot-gallery">' +
                shots.map(function (src, sIdx) {
                    return '<button type="button" class="proj-shot-btn" data-shot-idx="' + sIdx + '" aria-label="View screenshot ' + (sIdx + 1) + ' of ' + escapeHtml(project.title) + '">' +
                        '<img src="' + escapeHtml(src) + '" alt="' + escapeHtml(project.title) + ' screenshot ' + (sIdx + 1) + '" loading="lazy" decoding="async" />' +
                    '</button>';
                }).join('') +
              '</div></div>'
            : '';

        viewport.innerHTML =
            '<div class="proj-detail-wrap">' +
                '<div class="view-header">' +
                    '<div>' +
                        '<div class="proj-detail-badges">' +
                            '<span class="badge ' + badge.cls + '">' + escapeHtml(badge.label) + '</span>' +
                            (timeline ? '<span class="timeline-badge">' + timeline + '</span>' : '') +
                        '</div>' +
                        '<h1 class="view-title">' + escapeHtml(project.title) + '</h1>' +
                    '</div>' +
                '</div>' +
                '<p class="proj-detail-desc">' + escapeHtml(project.description) + '</p>' +
                tasksHtml +
                techHtml +
                '<div class="btn-row">' + storeHtml + repoHtml + '</div>' +
                shotsHtml +
            '</div>';

        if (shots.length) {
            viewport.querySelectorAll('.proj-shot-btn').forEach(function (btn) {
                btn.addEventListener('click', function () {
                    var sIdx = parseInt(btn.getAttribute('data-shot-idx'), 10) || 0;
                    openLightbox(project.title, shots, sIdx);
                });
            });
        }
    }

    function setMobileMenuOpen(open) {
        var railsWrap = document.getElementById('dock-rails-wrap');
        var mobileBtn = document.getElementById('mobile-tree-toggle');
        if (railsWrap) railsWrap.classList.toggle('is-mobile-open', Boolean(open));
        if (mobileBtn) mobileBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    function activateView(viewId, updateHash) {
        var isProject = viewId.indexOf('project:') === 0;
        var parts = viewId.split(':');
        var group = isProject ? 'portfolio' : parts[0];
        if (!CONTENT_TAB_GROUPS[group]) {
            viewId = 'about:whoami';
            parts = viewId.split(':');
            group = 'about';
            isProject = false;
        }
        var sub = parts[1] || 'all';
        activeDockGroup = group;
        if (group === 'portfolio' && !isProject) {
            activePortfolioCat = sub;
        }

        var winKey = windowKeyForView(viewId);
        var entry = openWindows[winKey];
        var meta = getViewMeta(viewId);

        if (!entry) {
            entry = createTerminalWindow(winKey, viewId);
        } else {
            entry.viewId = viewId;
            var titleEl = entry.el.querySelector('.ide-title');
            var dirEl = entry.el.querySelector('.prompt-dir');
            var cmdEl = entry.el.querySelector('.prompt-cmd');
            var badgeEl = entry.el.querySelector('.details-badge');
            if (titleEl) titleEl.textContent = meta.title;
            if (dirEl) dirEl.textContent = meta.dir;
            if (cmdEl) cmdEl.textContent = meta.cmd;
            if (badgeEl) badgeEl.textContent = meta.subLabel;
        }

        focusWindow(winKey);
        setMobileMenuOpen(false);

        if (isProject) {
            var pIdx = parseInt(sub, 10);
            ensurePortfolioLoaded(function () {
                var freshMeta = getViewMeta(viewId);
                var tEl = entry.el.querySelector('.ide-title');
                var bEl = entry.el.querySelector('.details-badge');
                if (tEl) tEl.textContent = freshMeta.title;
                if (bEl) bEl.textContent = freshMeta.subLabel;
                renderProjectWindowContent(entry.el, pIdx);
            });
        } else if (group === 'about') {
            ensureAboutLoaded(function () {
                mountPanelIntoWindow(winKey);
            });
        } else if (group === 'portfolio') {
            currentCategory = sub;
            mountPanelIntoWindow(winKey);
            ensurePortfolioLoaded(function () {
                filterPortfolio();
            });
        }

        if (updateHash !== false && !isProject && window.history && window.history.replaceState) {
            try {
                window.history.replaceState(null, '', '#' + viewId);
            } catch (e) {}
        }
    }

    function initTreeNavigation() {
        document.querySelectorAll('.explorer-item[data-group]').forEach(function (groupBtn) {
            groupBtn.addEventListener('click', function () {
                var group = groupBtn.getAttribute('data-group');
                if (!group || !CONTENT_TAB_GROUPS[group]) return;
                activeDockGroup = group;
                renderDockState();

                if (group === 'portfolio') {
                    ensurePortfolioLoaded(renderDockState);
                    if (window.innerWidth <= 960) {
                        var pRail = document.getElementById('projects-rail');
                        if (pRail && pRail.scrollIntoView) {
                            pRail.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                        }
                    }
                } else {
                    var defaultView = CONTENT_TAB_GROUPS[group][0].view;
                    var defaultKey = windowKeyForView(defaultView);
                    if (!openWindows[defaultKey] || openWindows[defaultKey].minimized) {
                        activateView(defaultView, true);
                    }
                }
            });
        });

        document.addEventListener('click', function (e) {
            var catBtn = e.target.closest('[data-cat]');
            if (catBtn) {
                e.preventDefault();
                activePortfolioCat = catBtn.getAttribute('data-cat') || 'all';
                currentCategory = activePortfolioCat;
                renderDockState();
                if (openWindows.portfolio) {
                    activateView('portfolio:' + activePortfolioCat, true);
                }
                return;
            }

            var projBtn = e.target.closest('[data-project-idx]');
            if (projBtn) {
                e.preventDefault();
                var pIdx = projBtn.getAttribute('data-project-idx');
                if (pIdx !== null) activateView('project:' + pIdx, false);
                return;
            }

            var trigger = e.target.closest('[data-view]');
            if (!trigger) return;
            e.preventDefault();
            var viewId = trigger.getAttribute('data-view');
            if (viewId) activateView(viewId, true);
        });

        var railSearch = document.getElementById('rail-project-search');
        if (railSearch) {
            railSearch.addEventListener('input', function () {
                railSearchQuery = railSearch.value.trim().toLowerCase();
                if (railSearchRafId) cancelAnimationFrame(railSearchRafId);
                railSearchRafId = requestAnimationFrame(renderProjectsRail);
            });
        }

        var railGridBtn = document.getElementById('rail-grid-btn');
        if (railGridBtn) {
            railGridBtn.addEventListener('click', function () {
                activateView('portfolio:' + activePortfolioCat, true);
            });
        }

        window.addEventListener('resize', layoutMinimizedWindows);

        var contentList = document.getElementById('content-tab-list');
        if (contentList) {
            contentList.addEventListener('keydown', function (e) {
                if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
                var cards = Array.prototype.slice.call(contentList.querySelectorAll('.content-tab-card'));
                var idx = cards.indexOf(document.activeElement);
                if (idx === -1) return;
                e.preventDefault();
                var nextIdx = e.key === 'ArrowDown'
                    ? (idx + 1) % cards.length
                    : (idx - 1 + cards.length) % cards.length;
                cards[nextIdx].focus();
            });
        }

        var mobileBtn = document.getElementById('mobile-tree-toggle');
        var railsWrap = document.getElementById('dock-rails-wrap');
        if (mobileBtn && railsWrap) {
            mobileBtn.setAttribute('aria-expanded', 'false');
            mobileBtn.addEventListener('click', function () {
                setMobileMenuOpen(!railsWrap.classList.contains('is-mobile-open'));
            });
        }
    }

    /* ======================================================================
       About -> Highlights & Copy Email
       ====================================================================== */
    function renderHighlights(items) {
        var container = document.getElementById('about-highlights-list');
        if (!container || !items || !items.length) return;
        featuredItems = items;

        container.innerHTML = items.map(function (item, idx) {
            var shot = item.screenshot || {};
            var folder = shot.folder || '';
            var ext = shot.ext || 'png';
            var count = shot.count || 1;
            var src = folder ? (ROOT + 'portfolio/assets/portfolios/' + folder + '/1.' + ext) : '';
            var stackText = (item.technologies || []).slice(0, 3).join(' · ');

            var thumb = src
                ? '<button type="button" class="hl-thumb" data-hl-idx="' + idx + '" aria-label="Preview screenshots for ' + escapeHtml(item.title) + '">' +
                    '<img src="' + escapeHtml(src) + '" alt="' + escapeHtml(item.title) + ' screenshot" loading="lazy" decoding="async" />' +
                    '<span class="hl-thumb-count">' + count + '</span>' +
                  '</button>'
                : '';

            return '<article class="hl-row">' +
                thumb +
                '<div class="hl-main">' +
                    '<span class="hl-badge">' + escapeHtml(item.badge || 'Project') + (item.timeline ? ' · ' + escapeHtml(item.timeline) : '') + '</span>' +
                    '<h3 class="hl-title">' + escapeHtml(item.title) + '</h3>' +
                    '<p class="hl-desc">' + escapeHtml(item.description) + '</p>' +
                '</div>' +
                '<div class="hl-actions">' +
                    '<a class="hl-link" href="' + escapeHtml(item.link) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(item.linkText || 'Open') + ' &nearr;</a>' +
                    '<span class="hl-stack">' + escapeHtml(stackText) + '</span>' +
                '</div>' +
            '</article>';
        }).join('');
    }

    function initHighlights() {
        var container = document.getElementById('about-highlights-list');
        if (!container) return;
        renderHighlights(FEATURED_FALLBACK);

        container.addEventListener('click', function (e) {
            var btn = e.target.closest('.hl-thumb');
            if (!btn) return;
            var idx = parseInt(btn.getAttribute('data-hl-idx'), 10);
            var item = featuredItems[idx];
            if (!item || !item.screenshot || !item.screenshot.folder) return;

            var images = [];
            for (var i = 1; i <= (item.screenshot.count || 1); i++) {
                images.push(ROOT + 'portfolio/assets/portfolios/' + item.screenshot.folder + '/' + i + '.' + (item.screenshot.ext || 'png'));
            }
            openLightbox(item.title, images, 0);
        });

        if (IS_HTTP) {
            fetch(ROOT + 'data/featured.json?v=6', { cache: 'no-store' })
                .then(function (r) { return r.ok ? r.json() : null; })
                .then(function (items) {
                    if (Array.isArray(items) && items.length) renderHighlights(items);
                })
                .catch(function () {});
        }
    }

    function initCopyEmail() {
        var btn = document.getElementById('copy-email-btn');
        if (!btn) return;
        var timer = null;
        btn.addEventListener('click', function () {
            var val = btn.getAttribute('data-copy');
            if (!val || !navigator.clipboard) return;
            navigator.clipboard.writeText(val).then(function () {
                btn.textContent = 'Copied';
                btn.classList.add('is-copied');
                if (timer) clearTimeout(timer);
                timer = setTimeout(function () {
                    btn.textContent = 'Copy';
                    btn.classList.remove('is-copied');
                }, 1800);
            }).catch(function () {});
        });
    }

    /* ======================================================================
       Portfolio Buffer (Reworked to Match Left-Tree Terminal UI)
       ====================================================================== */
    function getProjectCategories(project) {
        var cats = ['all'];
        var techStr = (project.technologies || []).join(' ');
        var fullText = (project.title + ' ' + (project.description || '') + ' ' + techStr).toLowerCase();

        if (project.isWorkProject) {
            cats.push('work', 'commercial');
        }
        if (project.isClientProject || project.isFreelanceProject) {
            cats.push('client', 'commercial');
        }
        if (project.isPersonalProject) {
            cats.push('personal');
            if (project.title === 'Pong Evolved' || project.title === 'Tap!') cats.push('commercial');
        }
        if (project.isOpenSource) cats.push('opensource', 'tools');
        if (/\b(ar|vr|vuforia|augmented reality|virtual reality|simulation|simulator|avatar)\b/i.test(fullText)) cats.push('ar-vr-sim');
        if (project.IsMultiplayerGame || project.isMultiplayerGame || /\bmultiplayer\b/i.test(fullText)) cats.push('multiplayer');
        if ((project.isApplication && !project.isGame) || /\b(tool|wpf|winforms|extension|helper|comparer|monitoring|module|linq|utility)\b/i.test(fullText)) {
            if (cats.indexOf('tools') === -1) cats.push('tools');
        }
        if (project.isGame === true || (project.isGame !== false && (/\b(game|arcade|dress up|puzzle|racer|admob|bubble|lands|runner)\b/i.test(fullText) ||
            ((project.technologies || []).indexOf('Unity3D') !== -1 && cats.indexOf('tools') === -1)))) {
            cats.push('games');
        }
        return cats;
    }

    function createPortfolioCard(project, idx) {
        var card = document.createElement('article');
        card.className = 'project-card';
        card.setAttribute('data-index', idx);

        var isCommercialOrClient = project.isWorkProject || project.isClientProject || project.isFreelanceProject;
        var timeline = '';
        if (project.projectTime) {
            var s = project.projectTime.startDate || '';
            var e = project.projectTime.currentlyWorking ? 'Present' : (project.projectTime.endDate || '');
            timeline = (s && e) ? (s + ' &ndash; ' + e) : (s || e);
        }

        var mediaHtml = '';
        if (project.screenshot && project.screenshot.path && Array.isArray(project.screenshot.images) && project.screenshot.images.length) {
            var folder = project.screenshot.path;
            var ext = EXT_MAP[folder] || 'png';
            var images = project.screenshot.images;
            var firstSrc = ROOT + 'portfolio/assets/portfolios/' + folder + '/' + images[0] + '.' + ext;
            var maxThumbs = Math.min(5, images.length);
            var thumbsHtml = '';
            for (var i = 0; i < maxThumbs; i++) {
                var tSrc = ROOT + 'portfolio/assets/portfolios/' + folder + '/' + images[i] + '.' + ext;
                thumbsHtml += '<button type="button" class="thumb-btn ' + (i === 0 ? 'active' : '') + '" data-img-idx="' + i + '" data-proj-idx="' + idx + '" aria-label="View screenshot ' + (i + 1) + '">' +
                    '<img src="' + tSrc + '" alt="' + escapeHtml(project.title) + ' preview ' + (i + 1) + '" loading="lazy" decoding="async" />' +
                '</button>';
            }
            if (images.length > maxThumbs) {
                thumbsHtml += '<button type="button" class="thumb-btn thumb-more" data-img-idx="' + maxThumbs + '" data-proj-idx="' + idx + '" aria-label="View all ' + images.length + ' screenshots">+' + (images.length - maxThumbs) + '</button>';
            }
            mediaHtml =
                '<div class="card-media">' +
                    '<div class="media-preview" data-proj-idx="' + idx + '" data-img-idx="0">' +
                        '<img src="' + firstSrc + '" alt="' + escapeHtml(project.title) + ' showcase" class="hero-preview-img" loading="' + (idx < 4 ? 'eager' : 'lazy') + '" decoding="async" />' +
                        '<div class="media-overlay"><span class="media-zoom-hint">View Gallery</span></div>' +
                        '<span class="gallery-badge">' + images.length + ' shots</span>' +
                    '</div>' +
                    '<div class="thumb-strip">' + thumbsHtml + '</div>' +
                '</div>';
        }

        var badgeHtml = '<span class="badge badge-commercial">Commercial</span>';
        if (project.isClientProject || project.isFreelanceProject) badgeHtml = '<span class="badge badge-client">Client Project</span>';
        else if (project.isOpenSource) badgeHtml = '<span class="badge badge-oss">Open Source</span>';
        else if (project.isPersonalProject && project.title !== 'Pong Evolved' && project.title !== 'Tap!') badgeHtml = '<span class="badge badge-personal">Personal</span>';

        var tasksHtml = (project.tasks && project.tasks.length)
            ? '<div class="card-section"><div class="section-label">Key Contributions</div><ul class="task-list">' +
                project.tasks.map(function (t) { return '<li>' + escapeHtml(t) + '</li>'; }).join('') +
              '</ul></div>'
            : '';

        var techHtml = (project.technologies && project.technologies.length)
            ? '<div class="card-section"><div class="section-label">Tech Stack</div><div class="tech-pills">' +
                project.technologies.map(function (t) { return '<span class="tech-pill">' + escapeHtml(t) + '</span>'; }).join('') +
              '</div></div>'
            : '';

        var repoHtml = (project.repo && project.repo.link && !project.repo.isPrivate)
            ? '<a href="' + escapeHtml(project.repo.link) + '" target="_blank" rel="noopener noreferrer" class="btn-card btn-outline">Repository &nearr;</a>'
            : '<span class="badge-private">' + (isCommercialOrClient ? 'Confidential' : 'Private Source') + '</span>';

        var storeHtml = '';
        if (project.store && project.store.isAvailable && project.store.link) {
            var label = project.store.buttonText || 'Live Demo';
            var lower = project.store.link.toLowerCase();
            if (lower.indexOf('play.google.com') !== -1) label = 'Google Play';
            else if (lower.indexOf('t.me') !== -1) label = 'Telegram App';
            storeHtml = '<a href="' + escapeHtml(project.store.link) + '" target="_blank" rel="noopener noreferrer" class="btn-card btn-primary">' + escapeHtml(label) + ' &nearr;</a>';
        }

        card.innerHTML = mediaHtml +
            '<div class="card-body">' +
                '<div class="card-meta">' + badgeHtml + (timeline ? '<span class="timeline-badge">' + timeline + '</span>' : '') + '</div>' +
                '<h3 class="card-title">' + escapeHtml(project.title) + '</h3>' +
                '<p class="card-desc">' + escapeHtml(project.description) + '</p>' +
                tasksHtml + techHtml +
                '<div class="card-actions">' + repoHtml + storeHtml + '</div>' +
            '</div>';

        return card;
    }

    function renderPortfolio(projects) {
        portfolioProjects = projects.map(function (p, i) {
            var cats = getProjectCategories(p);
            p._catSet = new Set(cats);
            p._searchIndex = (p.title + ' ' + (p.description || '') + ' ' + (p.technologies || []).join(' ') + ' ' + (p.tasks || []).join(' ')).toLowerCase();
            p._index = i;
            return p;
        });

        var grid = document.getElementById('pf-grid');
        if (!grid) return;

        var frag = document.createDocumentFragment();
        portfolioCards = portfolioProjects.map(function (p, i) {
            var el = createPortfolioCard(p, i);
            frag.appendChild(el);
            return el;
        });
        grid.replaceChildren(frag);

        // Update tree & reader tab counts
        var counts = { all: portfolioProjects.length, commercial: 0, client: 0, games: 0, 'ar-vr-sim': 0, multiplayer: 0, personal: 0, opensource: 0 };
        portfolioProjects.forEach(function (p) {
            Object.keys(counts).forEach(function (k) {
                if (k !== 'all' && p._catSet.has(k)) counts[k]++;
            });
        });
        portfolioCounts = counts;
        portfolioLoaded = true;
        if (activeDockGroup === 'portfolio') {
            renderDockState();
        }

        setupPortfolioGridEvents(grid);
        filterPortfolio();
    }

    function filterPortfolio() {
        if (!portfolioCards.length) return;
        var visible = 0;
        var isAll = currentCategory === 'all';
        var q = searchQuery;

        for (var i = 0; i < portfolioCards.length; i++) {
            var p = portfolioProjects[i];
            var show = (isAll || p._catSet.has(currentCategory)) && (!q || p._searchIndex.indexOf(q) !== -1);
            portfolioCards[i].classList.toggle('is-hidden', !show);
            if (show) visible++;
        }

        var countEl = document.getElementById('pf-visible-count');
        var totalEl = document.getElementById('pf-total-count');
        var emptyEl = document.getElementById('pf-empty-state');
        if (countEl) countEl.textContent = visible;
        if (totalEl) totalEl.textContent = portfolioProjects.length;
        if (emptyEl) emptyEl.style.display = visible === 0 ? 'block' : 'none';
    }

    function setupPortfolioGridEvents(grid) {
        if (grid.dataset.ready) return;
        grid.dataset.ready = '1';

        grid.addEventListener('click', function (e) {
            var thumb = e.target.closest('.thumb-btn');
            if (thumb) {
                var pIdx = parseInt(thumb.getAttribute('data-proj-idx'), 10);
                var iIdx = parseInt(thumb.getAttribute('data-img-idx'), 10);
                var proj = portfolioProjects[pIdx];
                if (!proj || !proj.screenshot) return;
                var ext = EXT_MAP[proj.screenshot.path] || 'png';
                var src = ROOT + 'portfolio/assets/portfolios/' + proj.screenshot.path + '/' + proj.screenshot.images[iIdx] + '.' + ext;

                var card = thumb.closest('.project-card');
                if (card) {
                    var hero = card.querySelector('.hero-preview-img');
                    var preview = card.querySelector('.media-preview');
                    if (hero) hero.src = src;
                    if (preview) preview.setAttribute('data-img-idx', iIdx);
                    var prevActive = card.querySelector('.thumb-btn.active');
                    if (prevActive) prevActive.classList.remove('active');
                    thumb.classList.add('active');
                }
                return;
            }

            var previewEl = e.target.closest('.media-preview');
            if (previewEl) {
                var projIdx = parseInt(previewEl.getAttribute('data-proj-idx'), 10);
                var imgIdx = parseInt(previewEl.getAttribute('data-img-idx') || '0', 10);
                var project = portfolioProjects[projIdx];
                if (!project || !project.screenshot) return;
                var fileExt = EXT_MAP[project.screenshot.path] || 'png';
                var imgs = project.screenshot.images.map(function (n) {
                    return ROOT + 'portfolio/assets/portfolios/' + project.screenshot.path + '/' + n + '.' + fileExt;
                });
                openLightbox(project.title, imgs, imgIdx);
            }
        });
    }

    function initPortfolioControls() {
        var searchInput = document.getElementById('pf-search');
        var clearBtn = document.getElementById('pf-clear-search');
        var resetBtn = document.getElementById('pf-reset-filter');

        if (searchInput) {
            searchInput.addEventListener('input', function () {
                if (justFocusedViaSlash && searchInput.value === '/') {
                    searchInput.value = '';
                }
                justFocusedViaSlash = false;
                searchQuery = searchInput.value.trim().toLowerCase();
                if (searchInput.parentElement) searchInput.parentElement.classList.toggle('has-query', Boolean(searchQuery));
                if (clearBtn) clearBtn.style.display = searchQuery ? 'flex' : 'none';
                if (searchRafId) cancelAnimationFrame(searchRafId);
                searchRafId = requestAnimationFrame(filterPortfolio);
            });
        }

        if (clearBtn) {
            clearBtn.addEventListener('click', function () {
                if (searchInput) {
                    searchInput.value = '';
                    searchInput.focus();
                    if (searchInput.parentElement) searchInput.parentElement.classList.remove('has-query');
                }
                searchQuery = '';
                clearBtn.style.display = 'none';
                filterPortfolio();
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', function () {
                if (searchInput) {
                    searchInput.value = '';
                    if (searchInput.parentElement) searchInput.parentElement.classList.remove('has-query');
                }
                searchQuery = '';
                if (clearBtn) clearBtn.style.display = 'none';
                activateView('portfolio:all', true);
            });
        }
    }

    function ensurePortfolioLoaded(cb) {
        if (portfolioLoaded) {
            if (cb) cb();
            return;
        }
        fetch(ROOT + 'portfolio/data/portfolio.json')
            .then(function (r) {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.json();
            })
            .then(function (data) {
                if (Array.isArray(data)) renderPortfolio(data);
                if (cb) cb();
            })
            .catch(function () {});
    }

    /* ======================================================================
       Shared Lightbox
       ====================================================================== */
    function openLightbox(title, images, index) {
        activeLightbox = { title: title, images: images || [], index: index || 0 };
        var modal = document.getElementById('ide-lightbox');
        if (!modal || !activeLightbox.images.length) return;
        modal.classList.add('is-active');
        modal.setAttribute('aria-hidden', 'false');
        updateLightbox();
    }

    function updateLightbox() {
        var img = document.getElementById('ide-lightbox-img');
        var titleEl = document.getElementById('ide-lightbox-title');
        var counterEl = document.getElementById('ide-lightbox-counter');
        if (!img || !activeLightbox.images.length) return;
        img.src = activeLightbox.images[activeLightbox.index];
        img.alt = activeLightbox.title + ' - Screenshot ' + (activeLightbox.index + 1);
        if (titleEl) titleEl.textContent = activeLightbox.title;
        if (counterEl) counterEl.textContent = 'Screenshot ' + (activeLightbox.index + 1) + ' of ' + activeLightbox.images.length;
    }

    function closeLightbox() {
        var modal = document.getElementById('ide-lightbox');
        if (!modal) return;
        modal.classList.remove('is-active');
        modal.setAttribute('aria-hidden', 'true');
    }

    function initLightbox() {
        var modal = document.getElementById('ide-lightbox');
        var closeBtn = document.getElementById('ide-lightbox-close');
        var prevBtn = document.getElementById('ide-lightbox-prev');
        var nextBtn = document.getElementById('ide-lightbox-next');
        if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
        if (prevBtn) {
            prevBtn.addEventListener('click', function () {
                if (!activeLightbox.images.length) return;
                activeLightbox.index = (activeLightbox.index - 1 + activeLightbox.images.length) % activeLightbox.images.length;
                updateLightbox();
            });
        }
        if (nextBtn) {
            nextBtn.addEventListener('click', function () {
                if (!activeLightbox.images.length) return;
                activeLightbox.index = (activeLightbox.index + 1) % activeLightbox.images.length;
                updateLightbox();
            });
        }
        if (modal) {
            modal.addEventListener('click', function (e) {
                if (e.target.classList.contains('lightbox-overlay') || e.target.classList.contains('lightbox-container')) {
                    closeLightbox();
                }
            });
        }
    }

    /* ======================================================================
       Global Keyboard Shortcuts & Silent Idle Preloading
       ====================================================================== */
    function initKeyboard() {
        var searchInput = document.getElementById('pf-search');
        document.addEventListener('keydown', function (e) {
            var modal = document.getElementById('ide-lightbox');
            if (modal && modal.classList.contains('is-active')) {
                if (e.key === 'Escape') closeLightbox();
                if (e.key === 'ArrowLeft') document.getElementById('ide-lightbox-prev').click();
                if (e.key === 'ArrowRight') document.getElementById('ide-lightbox-next').click();
                return;
            }

            if (e.key === '/' && currentView.indexOf('portfolio:') === 0 &&
                !e.ctrlKey && !e.metaKey && !e.altKey && searchInput &&
                document.activeElement !== searchInput &&
                (!document.activeElement || !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))) {
                e.preventDefault();
                justFocusedViaSlash = true;
                searchInput.focus();
                setTimeout(function () { justFocusedViaSlash = false; }, 60);
            } else if (e.key === 'Escape' && searchInput && document.activeElement === searchInput) {
                searchInput.blur();
            }
        });
    }

    function ensureAboutLoaded(cb) {
        var park = document.getElementById('panel-park');
        if (!park) return;
        if (aboutLoaded || document.getElementById('panel-about-whoami')) {
            aboutLoaded = true;
            if (cb) cb();
            return;
        }
        if (!IS_HTTP) return;

        fetch(ROOT + 'index.html')
            .then(function (r) { return r.ok ? r.text() : ''; })
            .then(function (html) {
                if (!html) return;
                var doc = new DOMParser().parseFromString(html, 'text/html');
                var aboutPanels = doc.querySelectorAll('[id^="panel-about-"]');
                if (!aboutPanels.length) return;

                var frag = document.createDocumentFragment();
                aboutPanels.forEach(function (sec) {
                    var imported = document.importNode(sec, true);
                    imported.classList.remove('is-active');
                    imported.querySelectorAll('img[src^="assets/"]').forEach(function (img) {
                        img.setAttribute('src', ROOT + img.getAttribute('src'));
                    });
                    frag.appendChild(imported);
                });
                park.appendChild(frag);
                aboutLoaded = true;
                initHighlights();
                initCopyEmail();
                if (cb) cb();
            })
            .catch(function () {});
    }

    function preloadIdle() {
        var run = function () {
            ensureAboutLoaded();
            ensurePortfolioLoaded();
        };
        if (typeof window.requestIdleCallback === 'function') {
            window.requestIdleCallback(run, { timeout: 900 });
        } else {
            setTimeout(run, 180);
        }
    }

    /* ======================================================================
       Desktop Launcher Action (when all windows closed)
       ====================================================================== */
    function initWindowControls() {
        var relaunchBtn = document.getElementById('win-relaunch-btn');
        if (relaunchBtn) {
            relaunchBtn.addEventListener('click', function () {
                activateView(INITIAL_VIEW, true);
            });
        }
    }

    /* ======================================================================
       Animated Background Canvas (Calm Engine Wireframe Grid + Drift Nodes)
       ====================================================================== */
    function initBackgroundAnimation() {
        var canvas = document.getElementById('desktop-bg-canvas');
        if (!canvas || !canvas.getContext) return;
        var ctx = canvas.getContext('2d');
        var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        var width = 0;
        var height = 0;
        var dpr = 1;
        var gridOffset = 0;
        var nodes = [];
        var rafId = null;

        function seedNodes() {
            var count = Math.min(28, Math.max(14, Math.floor((width * height) / 65000)));
            nodes = [];
            for (var i = 0; i < count; i++) {
                nodes.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    vx: (Math.random() - 0.5) * 0.35,
                    vy: (Math.random() - 0.5) * 0.35,
                    accent: i % 5 === 0 ? 'amber' : 'green'
                });
            }
        }

        function resize() {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            seedNodes();
        }

        function drawFrame() {
            ctx.clearRect(0, 0, width, height);

            // Subtle drifting orthogonal engine grid
            var spacing = 48;
            ctx.strokeStyle = 'rgba(41, 53, 74, 0.28)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (var x = (gridOffset % spacing) - spacing; x < width; x += spacing) {
                ctx.moveTo(x, 0);
                ctx.lineTo(x, height);
            }
            for (var y = (gridOffset % spacing) - spacing; y < height; y += spacing) {
                ctx.moveTo(0, y);
                ctx.lineTo(width, y);
            }
            ctx.stroke();

            // Drift nodes & subtle connections
            for (var i = 0; i < nodes.length; i++) {
                var a = nodes[i];
                if (!reducedMotion) {
                    a.x += a.vx;
                    a.y += a.vy;
                    if (a.x < 0 || a.x > width) a.vx *= -1;
                    if (a.y < 0 || a.y > height) a.vy *= -1;
                }

                for (var j = i + 1; j < nodes.length; j++) {
                    var b = nodes[j];
                    var dx = a.x - b.x;
                    var dy = a.y - b.y;
                    var distSq = dx * dx + dy * dy;
                    if (distSq < 26000) {
                        var alpha = (1 - distSq / 26000) * 0.16;
                        ctx.strokeStyle = 'rgba(108, 182, 255, ' + alpha.toFixed(3) + ')';
                        ctx.beginPath();
                        ctx.moveTo(a.x, a.y);
                        ctx.lineTo(b.x, b.y);
                        ctx.stroke();
                    }
                }

                ctx.fillStyle = a.accent === 'amber' ? 'rgba(227, 168, 59, 0.45)' : 'rgba(63, 185, 80, 0.42)';
                ctx.fillRect(Math.round(a.x) - 1, Math.round(a.y) - 1, 3, 3);
            }

            if (!reducedMotion) {
                gridOffset = (gridOffset + 0.18) % spacing;
            }
        }

        function tick() {
            if (!document.hidden) drawFrame();
            if (!reducedMotion) rafId = requestAnimationFrame(tick);
        }

        resize();
        window.addEventListener('resize', resize);
        if (reducedMotion) {
            drawFrame();
        } else {
            rafId = requestAnimationFrame(tick);
        }
    }

    document.addEventListener('DOMContentLoaded', function () {
        initBackgroundAnimation();
        initWindowControls();
        initTreeNavigation();
        initHighlights();
        initCopyEmail();
        initPortfolioControls();
        initLightbox();
        initKeyboard();

        var startView = parseViewFromHash() || INITIAL_VIEW;
        activateView(startView, false);
        preloadIdle();
    });
})();
