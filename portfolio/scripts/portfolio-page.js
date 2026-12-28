(function () {
    var grid = document.getElementById('portfolio-grid');
    var tocList = document.getElementById('portfolio-toc-list');
    var paginationInfo = document.getElementById('pagination-info');
    var prevBtn = document.getElementById('prev-page-btn');
    var nextBtn = document.getElementById('next-page-btn');
    var searchInput = document.getElementById('portfolio-search');
    var tagPillsContainer = document.getElementById('portfolio-tag-pills');
    var tagFilterWrap = document.getElementById('tag-filter-wrap');
    var tagFilterToggle = document.getElementById('tag-filter-toggle');
    var tagFilterLabel = document.getElementById('tag-filter-label');
    var filterButtons = document.querySelectorAll('#portfolio-filters .filter-btn');

    function getPageSize() {
        if (!grid || !grid.clientWidth) return 10;
        var cols = Math.max(1, Math.floor((grid.clientWidth + 16) / (320 + 16)));
        return cols * 2;
    }

    var allProjects = [];
    var activeFilter = 'all';
    var activeTags = [];
    var tagMode = 'any';
    var searchQuery = '';
    var currentPage = 1;
    var selectedAllIdx = null;

    var ICONS = {
        android: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M17.523 15.341a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5m-11.046 0a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5m11.405-6.02 1.997-3.46a.416.416 0 0 0-.152-.567.416.416 0 0 0-.568.152l-2.022 3.503C15.59 8.244 13.853 7.85 12 7.85s-3.59.394-5.137 1.099L4.841 5.446a.416.416 0 0 0-.568-.152.416.416 0 0 0-.152.567l1.997 3.46C2.688 11.186.343 14.658 0 18.761h24c-.343-4.103-2.688-7.575-6.118-9.44"/></svg>',
        ios: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.79-.96 2.84 1.04.08 2.08-.52 2.72-1.3"/></svg>',
        itch: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M3.13 1.338C2.08 1.96.02 4.328 0 4.95v1.03c0 1.303 1.22 2.45 2.325 2.45 1.33 0 2.436-1.102 2.436-2.41 0 1.308 1.07 2.41 2.4 2.41 1.328 0 2.362-1.102 2.362-2.41 0 1.308 1.137 2.41 2.466 2.41h.024c1.33 0 2.466-1.102 2.466-2.41 0 1.308 1.034 2.41 2.363 2.41 1.33 0 2.4-1.102 2.4-2.41 0 1.308 1.106 2.41 2.435 2.41C22.78 8.43 24 7.282 24 5.98V4.95c-.02-.62-2.082-2.99-3.13-3.612-3.253-.114-5.508-.134-8.87-.133-3.362 0-7.945.053-8.87.133m6.376 6.477a2.74 2.74 0 0 1-.468.602c-.5.49-1.19.795-1.947.795a2.786 2.786 0 0 1-1.95-.795c-.182-.178-.32-.37-.446-.59-.127.222-.303.412-.486.59a2.788 2.788 0 0 1-1.95.795c-.092 0-.187-.025-.264-.052-.107 1.113-.152 2.18-.168 2.95v.005l-.006 1.167c.02 2.334-.23 7.564 1.03 8.85 1.952.454 5.545.662 9.15.663 3.605 0 7.198-.21 9.15-.664 1.26-1.284 1.01-6.514 1.03-8.848l-.006-1.167v-.004c-.016-.77-.06-1.838-.168-2.95-.077.026-.172.052-.263.052a2.788 2.788 0 0 1-1.95-.795c-.184-.178-.36-.368-.486-.59-.127.22-.265.412-.447.59a2.786 2.786 0 0 1-1.95.794c-.76 0-1.446-.303-1.948-.793a2.74 2.74 0 0 1-.468-.602 2.738 2.738 0 0 1-.463.602 2.787 2.787 0 0 1-1.95.794h-.16a2.787 2.787 0 0 1-1.95-.793 2.738 2.738 0 0 1-.463-.602zm-2.004 2.59v.002c.795.002 1.5 0 2.373.953.687-.072 1.406-.108 2.125-.107.72 0 1.438.035 2.125.107.873-.953 1.578-.95 2.372-.953.376 0 1.876 0 2.92 2.934l1.123 4.028c.832 2.995-.266 3.068-1.636 3.07-2.03-.075-3.156-1.55-3.156-3.025-1.124.184-2.436.276-3.748.277-1.312 0-2.624-.093-3.748-.277 0 1.475-1.125 2.95-3.156 3.026-1.37-.004-2.468-.077-1.636-3.072l1.122-4.027c1.045-2.934 2.545-2.934 2.92-2.934zm4.498 2.414c-.002.002-1.74 1.602-2.054 2.17l1.138-.045v.985c0 .045.458.027.916.008.458.02.916.037.916-.008v-.985l1.138.046c-.314-.57-2.052-2.169-2.054-2.17z"/></svg>',
        telegram: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>',
        github: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>',
        globe: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>'
    };

    function getStoreLinkInfo(url) {
        var u = String(url || '').toLowerCase();
        if (u.indexOf('play.google.com') !== -1) return { icon: ICONS.android, label: 'Google Play', brand: 'android' };
        if (u.indexOf('apps.apple.com') !== -1 || u.indexOf('itunes.apple.com') !== -1) return { icon: ICONS.ios, label: 'App Store', brand: 'ios' };
        if (u.indexOf('itch.io') !== -1) return { icon: ICONS.itch, label: 'itch.io', brand: 'itch' };
        if (u.indexOf('t.me/') !== -1 || u.indexOf('telegram.me/') !== -1) return { icon: ICONS.telegram, label: 'Telegram', brand: 'telegram' };
        return { icon: ICONS.globe, label: 'Website', brand: 'globe' };
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function isWebProject(project) {
        var techs = (project.technologies || []).join(' ').toLowerCase();
        return /\b(php|laravel|moodle|html5|css3|responsive web design|web administration|asp\.net|blazor)\b/.test(techs);
    }

    function matchesFilter(project, filter) {
        if (filter === 'all') return true;
        if (filter === 'playable') {
            return Boolean(project.isGame && project.store && project.store.isAvailable && project.store.link);
        }
        if (filter === 'itch') return Boolean(project.itch);
        if (filter === 'game') return Boolean(project.isGame);
        if (filter === 'web') return Boolean(!project.isGame && isWebProject(project));
        if (filter === 'app') return Boolean(!project.isGame && project.isApplication && !isWebProject(project));
        if (filter === 'tools' || filter === 'opensource') return Boolean(project.isOpenSource);
        if (filter === 'vr-ar') {
            var techs = (project.technologies || []).join(' ').toLowerCase();
            return /\b(vr|ar|vuforia|steamvr|quest)\b/.test(techs);
        }
        return true;
    }

    var CURATED_TAGS = [
        { key: 'games', label: 'Games' },
        { key: 'opensource', label: 'Open Source' },
        { key: 'playable', label: 'Playable' },
        { key: 'itch', label: 'itch' },
        { key: 'vr', label: 'VR' },
        { key: 'ar', label: 'AR' },
        { key: 'bot', label: 'Bot' },
        { key: 'plugin', label: 'Plugin' },
        { key: 'unity', label: 'Unity' }
    ];

    function projectText(project) {
        return [
            project.title || '',
            project.description || '',
            (project.technologies || []).join(' ')
        ].join(' ').toLowerCase();
    }

    function matchesTag(project, tag) {
        if (!tag) return true;
        if (tag === 'games') return Boolean(project.isGame);
        if (tag === 'opensource') return Boolean(project.isOpenSource);
        if (tag === 'playable') return Boolean(project.isGame && project.store && project.store.isAvailable && project.store.link);
        if (tag === 'itch') return Boolean(project.itch);
        if (tag === 'vr') return /\b(vr|steamvr|quest|virtual reality)\b/.test(projectText(project));
        if (tag === 'ar') return /\b(ar|vuforia|augmented reality)\b/.test(projectText(project));
        if (tag === 'bot') return /\b(bot|telegram)\b/.test(projectText(project));
        if (tag === 'plugin') return Boolean(project.isOpenSource && !project.isApplication);
        if (tag === 'unity') return /\b(unity|unity3d)\b/.test((project.technologies || []).join(' ').toLowerCase());
        return true;
    }

    function matchesTags(project, tags) {
        if (!tags || tags.length === 0) return true;
        if (tagMode === 'all') {
            return tags.every(function (t) { return matchesTag(project, t); });
        }
        return tags.some(function (t) { return matchesTag(project, t); });
    }

    function syncTagToggle() {
        if (!tagFilterToggle) return;
        tagFilterToggle.classList.toggle('has-active', activeTags.length > 0);
        if (tagFilterLabel) {
            tagFilterLabel.textContent = activeTags.length > 0 ? 'Filter (' + activeTags.length + ')' : 'Filter';
        }
    }

    function renderTagPills(projects) {
        if (!tagPillsContainer) return;
        syncTagToggle();
        var clearHtml = activeTags.length > 0 ? '<button type="button" class="tag-pill-clear">Clear</button>' : '';
        var pillsHtml = CURATED_TAGS.map(function (t) {
            var count = projects.filter(function (p) { return matchesTag(p, t.key); }).length;
            var isActive = activeTags.indexOf(t.key) !== -1;
            return '<button type="button" class="tag-pill-btn' + (isActive ? ' is-active' : '') + '" data-tag="' + escapeHtml(t.key) + '" aria-pressed="' + (isActive ? 'true' : 'false') + '">' + escapeHtml(t.label) + ' (' + count + ')</button>';
        }).join('');
        tagPillsContainer.innerHTML =
            '<div class="tag-popover-header"><span>Filter by tag</span>' + clearHtml + '</div>' +
            '<div class="tag-popover-grid">' + pillsHtml + '</div>' +
            '<div class="tag-popover-footer">' +
                '<span>Match mode</span>' +
                '<div class="tag-mode-switch" role="group" aria-label="Tag match mode">' +
                    '<button type="button" class="tag-mode-btn' + (tagMode === 'any' ? ' is-active' : '') + '" data-mode="any" aria-pressed="' + (tagMode === 'any' ? 'true' : 'false') + '">Any</button>' +
                    '<button type="button" class="tag-mode-btn' + (tagMode === 'all' ? ' is-active' : '') + '" data-mode="all" aria-pressed="' + (tagMode === 'all' ? 'true' : 'false') + '">All</button>' +
                '</div>' +
            '</div>';

        tagPillsContainer.querySelectorAll('.tag-mode-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var nextMode = btn.getAttribute('data-mode') === 'all' ? 'all' : 'any';
                if (nextMode === tagMode) return;
                tagMode = nextMode;
                selectedAllIdx = null;
                currentPage = 1;
                updateUrlParams();
                renderTagPills(allProjects);
                render();
            });
        });

        tagPillsContainer.querySelectorAll('.tag-pill-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var key = btn.getAttribute('data-tag');
                var idx = activeTags.indexOf(key);
                if (idx === -1) activeTags.push(key);
                else activeTags.splice(idx, 1);
                selectedAllIdx = null;
                currentPage = 1;
                updateUrlParams();
                renderTagPills(allProjects);
                render();
            });
        });

        var clearBtn = tagPillsContainer.querySelector('.tag-pill-clear');
        if (clearBtn) {
            clearBtn.addEventListener('click', function () {
                activeTags = [];
                selectedAllIdx = null;
                currentPage = 1;
                updateUrlParams();
                renderTagPills(allProjects);
                render();
            });
        }
    }

    var VALID_CATEGORIES = ['all', 'playable', 'game', 'app', 'web', 'tools', 'vr-ar', 'itch', 'opensource'];
    var CATEGORY_ALIASES = {
        'games': 'game',
        'apps': 'app',
        'tool': 'tools',
        'vr': 'vr-ar',
        'ar': 'vr-ar',
        'vr/ar': 'vr-ar',
        'itch.io': 'itch',
        'open-source': 'opensource'
    };

    function normalizeCategory(val) {
        var k = String(val || '').trim().toLowerCase();
        if (!k) return 'all';
        if (CATEGORY_ALIASES[k]) return CATEGORY_ALIASES[k];
        return VALID_CATEGORIES.indexOf(k) !== -1 ? k : 'all';
    }

    function updateUrlParams() {
        if (!window.history || !window.history.replaceState) return;
        var params = new URLSearchParams(window.location.search);
        if (activeFilter && activeFilter !== 'all') params.set('category', activeFilter);
        else params.delete('category');
        if (activeTags.length > 0) params.set('tag', activeTags.join(','));
        else params.delete('tag');
        if (activeTags.length > 0 && tagMode === 'all') params.set('mode', 'all');
        else params.delete('mode');
        var qs = params.toString();
        var nextUrl = window.location.pathname + (qs ? '?' + qs : '') + window.location.hash;
        window.history.replaceState(null, '', nextUrl);
    }

    function applyInitialUrlParams() {
        var params = new URLSearchParams(window.location.search);
        var cat = params.get('category');
        if (cat) {
            activeFilter = normalizeCategory(cat);
            syncFilterButtons();
        }
        var tagParam = params.get('tag');
        if (tagParam) {
            var validKeys = CURATED_TAGS.map(function (t) { return t.key; });
            activeTags = tagParam.split(',').map(function (s) {
                return s.trim().toLowerCase();
            }).filter(function (s, i, arr) {
                return validKeys.indexOf(s) !== -1 && arr.indexOf(s) === i;
            });
            if (activeTags.length > 0 && tagPillsContainer && tagFilterToggle) {
                tagPillsContainer.classList.add('is-open');
                tagFilterToggle.classList.add('is-open');
                tagFilterToggle.setAttribute('aria-expanded', 'true');
            }
        }
        var modeParam = (params.get('mode') || '').trim().toLowerCase();
        tagMode = modeParam === 'all' ? 'all' : 'any';
    }

    function syncFilterButtons() {
        filterButtons.forEach(function (b) {
            b.classList.toggle('is-active', (b.getAttribute('data-filter') || 'all') === activeFilter);
        });
    }

    function matchesSearch(project, query) {
        if (!query) return true;
        var haystack = [
            project.title,
            project.description,
            (project.technologies || []).join(' ')
        ].join(' ').toLowerCase();
        return haystack.indexOf(query) !== -1;
    }

    var MONTH_NAMES = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];

    function normalizeDatePart(value) {
        if (!value) return '';
        var str = String(value).trim();
        if (!str) return '';
        if (/^(now|present)$/i.test(str)) return 'Present';
        // DD/MM/YYYY or D/M/YYYY
        var dmy = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        if (dmy) {
            var mIdx = parseInt(dmy[2], 10) - 1;
            if (mIdx >= 0 && mIdx < 12) return MONTH_NAMES[mIdx] + ' ' + dmy[3];
        }
        // YYYY-MM-DD or YYYY-MM
        var iso = str.match(/^(\d{4})-(\d{1,2})(?:-\d{1,2})?$/);
        if (iso) {
            var isoIdx = parseInt(iso[2], 10) - 1;
            if (isoIdx >= 0 && isoIdx < 12) return MONTH_NAMES[isoIdx] + ' ' + iso[1];
        }
        return str;
    }

    function formatDate(projectTime) {
        if (!projectTime) return '';
        var start = normalizeDatePart(projectTime.startDate);
        var end = projectTime.currentlyWorking ? 'Present' : normalizeDatePart(projectTime.endDate);
        if (start && end && start !== end) return start + ' – ' + end;
        return start || end;
    }

    function buildScreenshotsHtml(p, wrapperClass, maxCount) {
        if (!p.screenshot || !p.screenshot.path || !Array.isArray(p.screenshot.images) || p.screenshot.images.length === 0) {
            return '';
        }
        var basePath = 'assets/portfolios/' + p.screenshot.path.replace(/^\/+/, '');
        var isPortrait = p.screenshot.orientation === 'portrait';
        var orientClass = isPortrait ? ' is-portrait' : ' is-landscape';
        var dimAttrs = isPortrait ? ' width="110" height="196"' : ' width="220" height="124"';
        var allImages = p.screenshot.images;
        var visibleImages = (typeof maxCount === 'number' && maxCount > 0) ? allImages.slice(0, maxCount) : allImages;
        var remaining = allImages.length - visibleImages.length;

        var imgs = visibleImages.map(function (img, idx) {
            var name = String(img);
            var hasExt = /\.[a-z0-9]+$/i.test(name);
            var stem = hasExt ? name.replace(/\.[a-z0-9]+$/i, '') : name;
            var thumbSrc = basePath + '/thumbs/' + stem + '.webp';
            var fullSrc = basePath + '/' + (hasExt ? name : name + '.png');
            var jpgFallback = hasExt ? '' : (basePath + '/' + name + '.jpg');
            var fallback = "if(!this.dataset.t1){this.dataset.t1=1;this.src='" + escapeHtml(fullSrc) + "';}" +
                (jpgFallback ? "else if(!this.dataset.t2){this.dataset.t2=1;this.src='" + escapeHtml(jpgFallback) + "';}" : '') +
                "else{this.style.display='none';}";
            return (
                '<img class="project-thumb' + orientClass + '"' + dimAttrs +
                ' src="' + escapeHtml(thumbSrc) + '"' +
                ' data-full-src="' + escapeHtml(fullSrc) + '"' +
                (jpgFallback ? ' data-fallback-src="' + escapeHtml(jpgFallback) + '"' : '') +
                ' alt="' + escapeHtml(p.title) + ' screenshot ' + (idx + 1) + '"' +
                ' loading="lazy" decoding="async" fetchpriority="low"' +
                ' onerror="' + fallback + '" />'
            );
        }).join('');

        var moreBadge = remaining > 0 ? '<span class="project-thumb-more">+' + remaining + ' more</span>' : '';
        return '<div class="' + wrapperClass + '">' + imgs + moreBadge + '</div>';
    }

    function getProjectBadges(p) {
        var badges = [];
        if (matchesFilter(p, 'vr-ar')) badges.push('VR / AR');
        if (p.isGame) badges.push(p.isMultiplayerGame ? 'Multiplayer Game' : 'Game');
        if (p.isApplication) badges.push('App / Tool');
        if (p.isWorkProject) badges.push('Work');
        if (p.isClientProject) badges.push('Client');
        if (p.isFreelanceProject) badges.push('Freelance');
        if (p.isPersonalProject) badges.push('Personal');
        if (p.isOpenSource) badges.push('Open Source');
        if (p.itch) badges.push('itch.io');
        return badges;
    }

    function renderToc() {
        if (!tocList) return;
        var categories = [
            { key: 'all', label: 'All', count: allProjects.length },
            { key: 'game', label: 'Games', count: allProjects.filter(function (p) { return matchesFilter(p, 'game'); }).length },
            { key: 'app', label: 'App', count: allProjects.filter(function (p) { return matchesFilter(p, 'app'); }).length },
            { key: 'web', label: 'Web', count: allProjects.filter(function (p) { return matchesFilter(p, 'web'); }).length },
            { key: 'tools', label: 'Tools', count: allProjects.filter(function (p) { return matchesFilter(p, 'tools'); }).length }
        ];

        tocList.innerHTML = '<ul class="portfolio-toc-list">' + categories.map(function (c) {
            var isActive = activeFilter === c.key && selectedAllIdx === null;
            return '<li><button type="button" class="portfolio-toc-btn portfolio-toc-cat-btn' + (isActive ? ' is-active' : '') + '" data-cat="' + c.key + '">' + escapeHtml(c.label + ' (' + c.count + ')') + '</button></li>';
        }).join('') + '</ul>';

        tocList.querySelectorAll('.portfolio-toc-cat-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var cat = btn.getAttribute('data-cat');
                activeFilter = cat;
                selectedAllIdx = null;
                currentPage = 1;
                syncFilterButtons();
                updateUrlParams();
                render();
            });
        });
    }

    function render() {
        renderToc();

        var isSingleSelected = selectedAllIdx !== null && selectedAllIdx >= 0 && selectedAllIdx < allProjects.length;
        var filtered = isSingleSelected
            ? [allProjects[selectedAllIdx]]
            : allProjects.filter(function (p) {
                return matchesFilter(p, activeFilter) && matchesTags(p, activeTags) && matchesSearch(p, searchQuery);
            });

        if (filtered.length === 0) {
            grid.innerHTML = '<p class="portfolio-empty">No projects match the current filter.</p>';
            if (paginationInfo) paginationInfo.textContent = '0 projects';
            if (prevBtn) prevBtn.disabled = true;
            if (nextBtn) nextBtn.disabled = true;
            return;
        }

        var pageSize = getPageSize();
        var totalPages = Math.ceil(filtered.length / pageSize);
        if (currentPage > totalPages) currentPage = totalPages;
        if (currentPage < 1) currentPage = 1;

        var startIdx = (currentPage - 1) * pageSize;
        var pageItems = isSingleSelected ? filtered : filtered.slice(startIdx, startIdx + pageSize);

        if (paginationInfo) {
            paginationInfo.textContent = isSingleSelected
                ? 'Showing 1 selected project (click again to show all)'
                : 'Showing ' + (startIdx + 1) + '–' + (startIdx + pageItems.length) + ' of ' + filtered.length + ' (Page ' + currentPage + ' of ' + totalPages + ')';
        }
        if (prevBtn) prevBtn.disabled = isSingleSelected || currentPage <= 1;
        if (nextBtn) nextBtn.disabled = isSingleSelected || currentPage >= totalPages;

        grid.innerHTML = pageItems.map(function (p, localIdx) {
            var globalIdx = startIdx + localIdx;
            var allIdx = allProjects.indexOf(p);
            var dateLabel = formatDate(p.projectTime);
            var techs = (p.technologies || []).slice(0, 6).map(function (t) {
                return '<span class="tech-pill">' + escapeHtml(t) + '</span>';
            }).join('');

            var links = [];
            if (p.store && p.store.link && p.store.isAvailable) {
                var storeInfo = getStoreLinkInfo(p.store.link);
                var storeTitle = p.store.buttonText || storeInfo.label;
                links.push('<a class="project-link-icon is-' + storeInfo.brand + '" href="' + escapeHtml(p.store.link) + '" target="_blank" rel="noopener noreferrer" title="' + escapeHtml(storeTitle) + '" aria-label="' + escapeHtml(storeTitle) + '">' + storeInfo.icon + '</a>');
            }
            if (p.itch) {
                links.push('<a class="project-link-icon is-itch" href="' + escapeHtml(p.itch) + '" target="_blank" rel="noopener noreferrer" title="itch.io" aria-label="itch.io">' + ICONS.itch + '</a>');
            }
            if (p.repo && p.repo.link && !p.repo.isPrivate) {
                links.push('<a class="project-link-icon is-github" href="' + escapeHtml(p.repo.link) + '" target="_blank" rel="noopener noreferrer" title="GitHub Repository" aria-label="GitHub Repository">' + ICONS.github + '</a>');
            }

            var thumbHtml = buildScreenshotsHtml(p, 'project-gallery', 2);

            return (
                '<article class="project-card" id="project-' + globalIdx + '" data-project-idx="' + allIdx + '" tabindex="0" role="button" aria-label="View full details for ' + escapeHtml(p.title) + '">' +
                    '<div class="project-head">' +
                        '<h2 class="project-title">' + escapeHtml(p.title) + '</h2>' +
                        (dateLabel ? '<span class="project-tag">' + escapeHtml(dateLabel) + '</span>' : '') +
                        (links.length ? '<div class="project-links">' + links.join('') + '</div>' : '') +
                    '</div>' +
                    '<p class="project-desc">' + escapeHtml(p.description) + '</p>' +
                    '<div class="project-card-footer">' +
                        (techs ? '<div class="project-tech-list">' + techs + '</div>' : '') +
                        thumbHtml +
                        '<span class="project-card-hint">View full details &rarr;</span>' +
                    '</div>' +
                '</article>'
            );
        }).join('');
    }

    filterButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            filterButtons.forEach(function (b) { b.classList.remove('is-active'); });
            btn.classList.add('is-active');
            activeFilter = btn.getAttribute('data-filter') || 'all';
            selectedAllIdx = null;
            currentPage = 1;
            updateUrlParams();
            render();
        });
    });

    function closeTagPopover() {
        if (!tagPillsContainer || !tagFilterToggle) return;
        tagPillsContainer.classList.remove('is-open');
        tagFilterToggle.classList.remove('is-open');
        tagFilterToggle.setAttribute('aria-expanded', 'false');
    }

    if (tagFilterToggle && tagPillsContainer) {
        tagFilterToggle.addEventListener('click', function (e) {
            e.stopPropagation();
            var isOpen = tagPillsContainer.classList.toggle('is-open');
            tagFilterToggle.classList.toggle('is-open', isOpen);
            tagFilterToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        });
        tagPillsContainer.addEventListener('click', function (e) {
            e.stopPropagation();
        });
        document.addEventListener('click', function (e) {
            if (tagFilterWrap && !tagFilterWrap.contains(e.target)) {
                closeTagPopover();
            }
        });
    }

    if (searchInput) {
        var searchTimer;
        searchInput.addEventListener('input', function (e) {
            var val = (e.target.value || '').trim().toLowerCase();
            clearTimeout(searchTimer);
            searchTimer = setTimeout(function () {
                if (val === searchQuery) return;
                searchQuery = val;
                selectedAllIdx = null;
                currentPage = 1;
                render();
            }, 150);
        });
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', function () {
            if (currentPage > 1) {
                currentPage--;
                render();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', function () {
            currentPage++;
            render();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    var modal = document.getElementById('project-modal');
    var modalTitle = document.getElementById('project-modal-title');
    var modalMeta = document.getElementById('project-modal-meta');
    var modalBody = document.getElementById('project-modal-body');
    var modalClose = document.getElementById('project-modal-close');
    var lastFocusedCard = null;

    var lightbox = document.getElementById('img-lightbox');
    var lightboxImg = document.getElementById('img-lightbox-img');
    var lightboxClose = document.getElementById('img-lightbox-close');

    function openLightbox(thumb) {
        if (!lightbox || !lightboxImg || !thumb) return;
        var fullSrc = thumb.getAttribute('data-full-src') || thumb.src;
        var fallbackSrc = thumb.getAttribute('data-fallback-src') || '';
        lightboxImg.onerror = function () {
            if (fallbackSrc && lightboxImg.src.indexOf(fallbackSrc) === -1) {
                lightboxImg.src = fallbackSrc;
            } else if (lightboxImg.src !== thumb.src) {
                lightboxImg.src = thumb.src;
            }
            lightboxImg.onerror = null;
        };
        lightboxImg.src = fullSrc;
        lightboxImg.alt = thumb.alt || 'Full screenshot';
        lightbox.classList.add('is-open');
    }

    function closeLightbox() {
        if (!lightbox || !lightboxImg) return;
        lightbox.classList.remove('is-open');
        lightboxImg.src = '';
    }

    function openProjectModal(project, triggerEl) {
        if (!modal || !modalTitle || !modalMeta || !modalBody || !project) return;
        lastFocusedCard = triggerEl || null;

        modalTitle.textContent = project.title || '';

        var metaParts = [];
        var dateLabel = formatDate(project.projectTime);
        if (dateLabel) {
            metaParts.push('<span class="project-modal-date">' + escapeHtml(dateLabel) + '</span>');
        }
        getProjectBadges(project).forEach(function (badge) {
            metaParts.push('<span class="project-modal-badge">' + escapeHtml(badge) + '</span>');
        });
        modalMeta.innerHTML = metaParts.join('');

        var sections = [];

        var linkParts = [];
        if (project.store && project.store.link && project.store.isAvailable) {
            var modalStoreInfo = getStoreLinkInfo(project.store.link);
            var storeText = project.store.buttonText || modalStoreInfo.label;
            linkParts.push('<a class="project-link-icon is-' + modalStoreInfo.brand + '" href="' + escapeHtml(project.store.link) + '" target="_blank" rel="noopener noreferrer" title="' + escapeHtml(storeText) + '" aria-label="' + escapeHtml(storeText) + '">' + modalStoreInfo.icon + '</a>');
        }
        if (project.itch) {
            linkParts.push('<a class="project-link-icon is-itch" href="' + escapeHtml(project.itch) + '" target="_blank" rel="noopener noreferrer" title="itch.io" aria-label="itch.io">' + ICONS.itch + '</a>');
        }
        if (project.repo && project.repo.link && !project.repo.isPrivate) {
            linkParts.push('<a class="project-link-icon is-github" href="' + escapeHtml(project.repo.link) + '" target="_blank" rel="noopener noreferrer" title="GitHub Repository" aria-label="GitHub Repository">' + ICONS.github + '</a>');
        } else if (project.repo && project.repo.isPrivate) {
            linkParts.push('<span class="project-modal-private">Private Repository</span>');
        }
        if (linkParts.length > 0) {
            sections.push(
                '<div class="project-modal-section">' +
                    '<h3>Links</h3>' +
                    '<div class="project-links">' + linkParts.join('') + '</div>' +
                '</div>'
            );
        }

        if (project.description) {
            sections.push(
                '<div class="project-modal-section">' +
                    '<h3>Overview</h3>' +
                    '<p class="project-modal-desc">' + escapeHtml(project.description) + '</p>' +
                '</div>'
            );
        }

        if (Array.isArray(project.tasks) && project.tasks.length > 0) {
            var taskItems = project.tasks.map(function (t) {
                return '<li>' + escapeHtml(t) + '</li>';
            }).join('');
            sections.push(
                '<div class="project-modal-section">' +
                    '<h3>Responsibility</h3>' +
                    '<ul class="project-modal-tasks">' + taskItems + '</ul>' +
                '</div>'
            );
        }

        if (Array.isArray(project.technologies) && project.technologies.length > 0) {
            var techPills = project.technologies.map(function (t) {
                return '<span class="tech-pill">' + escapeHtml(t) + '</span>';
            }).join('');
            sections.push(
                '<div class="project-modal-section">' +
                    '<h3>Technologies</h3>' +
                    '<div class="project-modal-techs">' + techPills + '</div>' +
                '</div>'
            );
        }

        var galleryHtml = buildScreenshotsHtml(project, 'project-modal-gallery');
        if (galleryHtml) {
            sections.push(
                '<div class="project-modal-section">' +
                    '<h3>Screenshots</h3>' +
                    galleryHtml +
                '</div>'
            );
        }

        modalBody.innerHTML = sections.join('');
        modalBody.scrollTop = 0;
        modal.classList.add('is-open');
        document.body.style.overflow = 'hidden';
        if (modalClose) modalClose.focus();
    }

    function closeProjectModal() {
        if (!modal || !modal.classList.contains('is-open')) return;
        modal.classList.remove('is-open');
        document.body.style.overflow = '';
        if (lastFocusedCard && typeof lastFocusedCard.focus === 'function') {
            lastFocusedCard.focus();
        }
        lastFocusedCard = null;
    }

    if (grid) {
        grid.addEventListener('click', function (e) {
            var thumb = e.target.closest('.project-thumb');
            if (thumb) {
                openLightbox(thumb);
                return;
            }
            if (e.target.closest('a')) return;
            var card = e.target.closest('.project-card');
            if (!card) return;
            var idx = parseInt(card.getAttribute('data-project-idx'), 10);
            if (!isNaN(idx) && allProjects[idx]) {
                openProjectModal(allProjects[idx], card);
            }
        });

        grid.addEventListener('keydown', function (e) {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            if (e.target.closest('a')) return;
            var card = e.target.closest('.project-card');
            if (!card) return;
            e.preventDefault();
            var idx = parseInt(card.getAttribute('data-project-idx'), 10);
            if (!isNaN(idx) && allProjects[idx]) {
                openProjectModal(allProjects[idx], card);
            }
        });
    }

    if (modal) {
        modal.addEventListener('click', function (e) {
            var thumb = e.target.closest('.project-thumb');
            if (thumb) {
                openLightbox(thumb);
                return;
            }
            if (e.target === modal || e.target === modalClose) {
                closeProjectModal();
            }
        });
    }

    if (lightbox) {
        lightbox.addEventListener('click', function (e) {
            if (e.target === lightbox || e.target === lightboxClose) {
                closeLightbox();
            }
        });
    }

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            if (lightbox && lightbox.classList.contains('is-open')) {
                closeLightbox();
            } else if (modal && modal.classList.contains('is-open')) {
                closeProjectModal();
            } else if (tagPillsContainer && tagPillsContainer.classList.contains('is-open')) {
                closeTagPopover();
            }
        }
    });

    var resizeTimer;
    var lastPageSize = getPageSize();
    window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
            var nextPageSize = getPageSize();
            if (nextPageSize !== lastPageSize) {
                lastPageSize = nextPageSize;
                render();
            }
        }, 150);
    });

    fetch('data/portfolio.json')
        .then(function (res) { return res.json(); })
        .then(function (data) {
            allProjects = Array.isArray(data) ? data : [];
            applyInitialUrlParams();
            renderTagPills(allProjects);
            render();
        })
        .catch(function () {
            grid.innerHTML = '<p class="portfolio-empty">Unable to load project data.</p>';
        });
})();
