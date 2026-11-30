document.addEventListener('DOMContentLoaded', function () {
    loadFeaturedProjects();
    initHighlightTabs();
    initFloatingWindows();
    initCopyEmail();
    initLightboxControls();
});

var FEATURED_PROJECTS_FALLBACK = [
    {
        title: 'Cinda: Virtual Dress Up',
        badge: 'Commercial · 3D Avatar',
        category: 'mobile-ar',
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
        category: 'games',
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
        category: 'games',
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
        category: 'mobile-ar',
        timeline: '2020',
        description: 'Augmented Reality chemistry app rendering 3D atomic models via Vuforia.',
        technologies: ['Unity3D', 'Vuforia AR', 'C#'],
        link: 'https://github.com/herghys/Periodic-Table',
        linkText: 'GitHub',
        screenshot: { folder: 'periodictable', ext: 'png', count: 3 }
    }
];

var showcaseItems = [];
var activeHighlightTab = 'all';
var activeLightbox = { title: '', images: [], index: 0 };

function escapeHtml(value) {
    return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function inferHighlightCategory(item) {
    if (item.category) return item.category;
    var text = (item.title + ' ' + (item.badge || '')).toLowerCase();
    if (text.indexOf('ar') !== -1 || text.indexOf('avatar') !== -1) return 'mobile-ar';
    return 'games';
}

function renderFeatured(items, container) {
    if (!container || !items || !items.length) return;
    showcaseItems = items;

    container.innerHTML = items.map(function (item, idx) {
        var shot = item.screenshot || {};
        var folder = shot.folder || '';
        var ext = shot.ext || 'png';
        var count = shot.count || 1;
        var previewSrc = folder ? ('portfolio/assets/portfolios/' + folder + '/1.' + ext) : '';
        var stackText = (item.technologies || []).slice(0, 2).join(' · ');
        var cat = inferHighlightCategory(item);
        var hiddenClass = (activeHighlightTab !== 'all' && cat !== activeHighlightTab) ? ' is-hidden' : '';

        var thumbHtml = previewSrc
            ? '<button type="button" class="hl-thumb" data-idx="' + idx + '" aria-label="Preview screenshots for ' + escapeHtml(item.title) + '">' +
                '<img src="' + escapeHtml(previewSrc) + '" alt="' + escapeHtml(item.title) + ' screenshot" loading="eager" decoding="async" />' +
                '<span class="hl-thumb-count">' + count + '</span>' +
              '</button>'
            : '';

        return '<article class="hl-row' + hiddenClass + '" data-hl-cat="' + escapeHtml(cat) + '">' +
            thumbHtml +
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

function initHighlightTabs() {
    var tabs = document.querySelectorAll('.subwindow-tabs [data-hl-tab]');
    var cmdLabel = document.getElementById('hl-cmd-label');
    if (!tabs.length) return;

    tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            var target = tab.getAttribute('data-hl-tab') || 'all';
            activeHighlightTab = target;

            tabs.forEach(function (t) {
                var isActive = t === tab;
                t.classList.toggle('active', isActive);
                t.setAttribute('aria-selected', isActive ? 'true' : 'false');
            });

            if (cmdLabel) {
                cmdLabel.textContent = target === 'all'
                    ? 'ls -l ./selected_work'
                    : 'ls -l ./selected_work --filter=' + target;
            }

            var rows = document.querySelectorAll('#featured-grid .hl-row');
            rows.forEach(function (row) {
                var cat = row.getAttribute('data-hl-cat');
                row.classList.toggle('is-hidden', target !== 'all' && cat !== target);
            });
        });
    });
}

function initFloatingWindows() {
    var windows = Array.prototype.slice.call(document.querySelectorAll('.term-float'));
    var dockButtons = Array.prototype.slice.call(document.querySelectorAll('.win-dock-btn[data-focus-win]'));
    var tileBtn = document.getElementById('tile-windows-btn');
    if (!windows.length) return;

    var topZ = 20;

    function focusWindow(winId, shouldScroll) {
        var target = document.getElementById(winId);
        if (!target) return;

        topZ += 1;
        windows.forEach(function (w) {
            w.classList.toggle('is-focused', w === target);
        });
        target.classList.remove('is-minimized');
        target.style.zIndex = String(topZ);

        dockButtons.forEach(function (btn) {
            btn.classList.toggle('active', btn.getAttribute('data-focus-win') === winId);
        });

        if (shouldScroll) {
            target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }

    windows.forEach(function (win) {
        win.addEventListener('pointerdown', function () {
            focusWindow(win.id, false);
        });
    });

    document.querySelectorAll('[data-focus-win]').forEach(function (trigger) {
        trigger.addEventListener('click', function (e) {
            var winId = trigger.getAttribute('data-focus-win');
            if (!winId) return;
            if (trigger.tagName === 'A') e.preventDefault();
            focusWindow(winId, true);
        });
    });

    document.querySelectorAll('[data-win-min]').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            var winId = btn.getAttribute('data-win-min');
            var target = document.getElementById(winId);
            if (!target) return;
            target.classList.toggle('is-minimized');
        });
    });

    document.querySelectorAll('[data-win-max]').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            var winId = btn.getAttribute('data-win-max');
            var target = document.getElementById(winId);
            if (!target) return;
            target.classList.remove('is-minimized');
            target.classList.toggle('is-maximized');
            target.style.transform = '';
            target.dataset.dx = '0';
            target.dataset.dy = '0';
            focusWindow(winId, false);
        });
    });

    // Drag by titlebar on desktop (> 960px)
    windows.forEach(function (win) {
        var handle = win.querySelector('.term-drag-handle');
        if (!handle) return;

        handle.addEventListener('pointerdown', function (e) {
            if (window.innerWidth <= 960) return;
            if (e.target.closest('button, a')) return;

            e.preventDefault();
            focusWindow(win.id, false);
            win.classList.add('is-dragging');

            var startX = e.clientX;
            var startY = e.clientY;
            var baseX = parseFloat(win.dataset.dx || '0') || 0;
            var baseY = parseFloat(win.dataset.dy || '0') || 0;

            function onMove(ev) {
                var dx = baseX + (ev.clientX - startX);
                var dy = baseY + (ev.clientY - startY);
                win.dataset.dx = String(dx);
                win.dataset.dy = String(dy);
                win.style.transform = 'translate3d(' + dx + 'px, ' + dy + 'px, 0)';
            }

            function onUp() {
                win.classList.remove('is-dragging');
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
            }

            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
        });
    });

    if (tileBtn) {
        tileBtn.addEventListener('click', function () {
            windows.forEach(function (win) {
                win.classList.remove('is-minimized', 'is-maximized');
                win.style.transform = '';
                win.style.zIndex = '';
                win.dataset.dx = '0';
                win.dataset.dy = '0';
            });
            focusWindow('win-about', false);
        });
    }
}

function loadFeaturedProjects() {
    var container = document.getElementById('featured-grid');
    if (!container) return;

    renderFeatured(FEATURED_PROJECTS_FALLBACK, container);

    container.addEventListener('click', function (e) {
        var btn = e.target.closest('.hl-thumb');
        if (!btn) return;
        var idx = parseInt(btn.getAttribute('data-idx'), 10);
        if (!isNaN(idx) && showcaseItems[idx]) {
            openHomeLightbox(showcaseItems[idx]);
        }
    });

    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
        fetch('data/featured.json?v=5', { cache: 'no-store' })
            .then(function (res) {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res.json();
            })
            .then(function (items) {
                if (Array.isArray(items) && items.length > 0) {
                    renderFeatured(items, container);
                }
            })
            .catch(function () {});
    }
}

function openHomeLightbox(item) {
    if (!item || !item.screenshot || !item.screenshot.folder) return;
    var count = item.screenshot.count || 1;
    var folder = item.screenshot.folder;
    var ext = item.screenshot.ext || 'png';
    var images = [];
    for (var i = 1; i <= count; i++) {
        images.push('portfolio/assets/portfolios/' + folder + '/' + i + '.' + ext);
    }

    activeLightbox = { title: item.title, images: images, index: 0 };
    var modal = document.getElementById('home-lightbox');
    if (!modal) return;
    modal.classList.add('is-active');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    updateHomeLightbox();
}

function updateHomeLightbox() {
    var img = document.getElementById('home-lightbox-img');
    var titleEl = document.getElementById('home-lightbox-title');
    var counterEl = document.getElementById('home-lightbox-counter');
    if (!img || !activeLightbox.images.length) return;

    img.src = activeLightbox.images[activeLightbox.index];
    img.alt = activeLightbox.title + ' - Screenshot ' + (activeLightbox.index + 1);
    if (titleEl) titleEl.textContent = activeLightbox.title;
    if (counterEl) counterEl.textContent = 'Screenshot ' + (activeLightbox.index + 1) + ' of ' + activeLightbox.images.length;
}

function closeHomeLightbox() {
    var modal = document.getElementById('home-lightbox');
    if (!modal) return;
    modal.classList.remove('is-active');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
}

function initLightboxControls() {
    var modal = document.getElementById('home-lightbox');
    var closeBtn = document.getElementById('home-lightbox-close');
    var prevBtn = document.getElementById('home-lightbox-prev');
    var nextBtn = document.getElementById('home-lightbox-next');

    if (closeBtn) closeBtn.addEventListener('click', closeHomeLightbox);
    if (prevBtn) {
        prevBtn.addEventListener('click', function () {
            if (!activeLightbox.images.length) return;
            activeLightbox.index = (activeLightbox.index - 1 + activeLightbox.images.length) % activeLightbox.images.length;
            updateHomeLightbox();
        });
    }
    if (nextBtn) {
        nextBtn.addEventListener('click', function () {
            if (!activeLightbox.images.length) return;
            activeLightbox.index = (activeLightbox.index + 1) % activeLightbox.images.length;
            updateHomeLightbox();
        });
    }
    if (modal) {
        modal.addEventListener('click', function (e) {
            if (e.target.classList.contains('lightbox-overlay') || e.target.classList.contains('lightbox-container')) {
                closeHomeLightbox();
            }
        });
    }
    document.addEventListener('keydown', function (e) {
        if (!modal || !modal.classList.contains('is-active')) return;
        if (e.key === 'Escape') closeHomeLightbox();
        if (e.key === 'ArrowLeft' && prevBtn) prevBtn.click();
        if (e.key === 'ArrowRight' && nextBtn) nextBtn.click();
    });
}

function initCopyEmail() {
    var btn = document.getElementById('copy-email-btn');
    if (!btn) return;

    var resetTimer = null;
    btn.addEventListener('click', function () {
        var value = btn.getAttribute('data-copy');
        if (!value || !navigator.clipboard) return;

        navigator.clipboard.writeText(value).then(function () {
            btn.textContent = 'Copied';
            btn.classList.add('is-copied');
            if (resetTimer) clearTimeout(resetTimer);
            resetTimer = setTimeout(function () {
                btn.textContent = 'Copy';
                btn.classList.remove('is-copied');
            }, 1800);
        }).catch(function () {});
    });
}
