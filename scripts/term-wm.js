(function () {
    'use strict';

    if (window.location.search.indexOf('embed=1') !== -1) {
        document.documentElement.classList.add('is-embed');
    }

    var isHttp = window.location.protocol === 'http:' || window.location.protocol === 'https:';
    var currentPath = window.location.pathname.replace(/\/index\.html$/, '/');
    var inSubdir = /\/(portfolio|resume)\/?$/.test(currentPath);
    var prefix = inSubdir ? '../' : '';

    var TAB_DEFS = [
        { key: 'about', num: '01', label: 'about', url: prefix || './', embedUrl: (prefix || './') + '?embed=1', title: 'herghys@dev: ~/about — popup' },
        { key: 'portfolio', num: '02', label: 'portfolio', count: '34', url: prefix + 'portfolio/', embedUrl: prefix + 'portfolio/?embed=1', title: 'herghys@dev: ~/portfolio — popup' },
        { key: 'resume', num: '03', label: 'resume', url: prefix + 'resume/', embedUrl: prefix + 'resume/?embed=1', title: 'herghys@dev: ~/resume — popup' },
        { key: 'privacy', num: '04', label: 'privacy', url: prefix + 'PrivacyPolicyCollection/', embedUrl: prefix + 'PrivacyPolicyCollection/', title: 'herghys@dev: ~/privacy — popup' }
    ];

    function getHostKey() {
        if (/\/portfolio\/?$/.test(currentPath)) return 'portfolio';
        if (/\/resume\/?$/.test(currentPath)) return 'resume';
        return 'about';
    }

    var hostKey = getHostKey();
    var popupOverlay = null;
    var popupWindow = null;
    var popupTitle = null;
    var popupOpenFull = null;
    var popupMaxBtn = null;
    var popupBody = null;
    var frameMap = {};
    var activePopupKey = null;
    var preloaded = false;

    function buildPopupModal() {
        if (document.documentElement.classList.contains('is-embed') || popupOverlay) return;

        popupOverlay = document.createElement('div');
        popupOverlay.className = 'wm-popup-overlay';
        popupOverlay.id = 'wm-popup-overlay';
        popupOverlay.setAttribute('role', 'dialog');
        popupOverlay.setAttribute('aria-modal', 'true');
        popupOverlay.setAttribute('aria-hidden', 'true');

        var tabsHtml = TAB_DEFS.map(function (t) {
            var countHtml = t.count ? '<span class="term-nav-count">' + t.count + '</span>' : '';
            return '<button type="button" class="term-tab" data-wm-tab="' + t.key + '">' +
                '<span class="tab-prefix">' + t.num + ':</span>' +
                '<span>' + t.label + '</span>' +
                countHtml +
            '</button>';
        }).join('');

        popupOverlay.innerHTML =
            '<div class="wm-popup-window" id="wm-popup-window">' +
                '<div class="wm-popup-header">' +
                    '<div class="wm-popup-top">' +
                        '<div class="term-win-controls" aria-hidden="true">' +
                            '<span class="win-box win-close"></span>' +
                            '<span class="win-box win-min"></span>' +
                            '<span class="win-box win-max"></span>' +
                        '</div>' +
                        '<div class="wm-popup-title" id="wm-popup-title">herghys@dev: ~/popup</div>' +
                        '<div class="wm-popup-actions">' +
                            '<a href="./" class="term-win-action" id="wm-open-full" title="Open as full page">Full Page &nearr;</a>' +
                            '<button type="button" class="win-btn" id="wm-max-btn" aria-label="Maximize popup window" title="Maximize / Restore">&#9633;</button>' +
                            '<button type="button" class="win-btn win-btn-close" id="wm-close-btn" aria-label="Close popup window" title="Close (Esc)">&times;</button>' +
                        '</div>' +
                    '</div>' +
                    '<div class="term-tabstrip" role="tablist" aria-label="Popup window tabs">' +
                        tabsHtml +
                    '</div>' +
                '</div>' +
                '<div class="wm-popup-body" id="wm-popup-body"></div>' +
            '</div>';

        document.body.appendChild(popupOverlay);

        popupWindow = document.getElementById('wm-popup-window');
        popupTitle = document.getElementById('wm-popup-title');
        popupOpenFull = document.getElementById('wm-open-full');
        popupMaxBtn = document.getElementById('wm-max-btn');
        popupBody = document.getElementById('wm-popup-body');

        document.getElementById('wm-close-btn').addEventListener('click', closePopup);
        popupMaxBtn.addEventListener('click', function () {
            if (popupWindow) popupWindow.classList.toggle('is-maximized');
        });

        popupOverlay.addEventListener('click', function (e) {
            if (e.target === popupOverlay) closePopup();
        });

        popupOverlay.querySelectorAll('[data-wm-tab]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var key = btn.getAttribute('data-wm-tab');
                if (key === hostKey) {
                    closePopup();
                } else {
                    openPopup(key);
                }
            });
        });
    }

    function ensureFrame(tabDef) {
        if (!popupBody || frameMap[tabDef.key]) return frameMap[tabDef.key];
        var iframe = document.createElement('iframe');
        iframe.className = 'wm-popup-frame';
        iframe.src = tabDef.embedUrl;
        iframe.title = tabDef.title;
        iframe.setAttribute('loading', 'eager');
        popupBody.appendChild(iframe);
        frameMap[tabDef.key] = iframe;
        return iframe;
    }

    function preloadOtherTabs() {
        if (!isHttp || preloaded || document.documentElement.classList.contains('is-embed')) return;
        preloaded = true;
        buildPopupModal();

        var runPreload = function () {
            TAB_DEFS.forEach(function (t) {
                if (t.key !== hostKey) {
                    ensureFrame(t);
                }
            });
        };

        if (typeof window.requestIdleCallback === 'function') {
            window.requestIdleCallback(runPreload, { timeout: 1200 });
        } else {
            setTimeout(runPreload, 250);
        }
    }

    function syncTopTabHighlights(activeKey) {
        var targetKey = activeKey || hostKey;
        document.querySelectorAll('.term-nav-dock .term-tab, .term-titlebar > .term-tabstrip .term-tab').forEach(function (link, idx) {
            var tabDef = TAB_DEFS[idx];
            if (tabDef) {
                link.classList.toggle('active', tabDef.key === targetKey);
            }
        });
        if (popupOverlay) {
            popupOverlay.querySelectorAll('[data-wm-tab]').forEach(function (btn) {
                btn.classList.toggle('active', btn.getAttribute('data-wm-tab') === targetKey);
            });
        }
    }

    function openPopup(key) {
        var tabDef = TAB_DEFS.find(function (t) { return t.key === key; });
        if (!tabDef) return;

        if (key === hostKey) {
            closePopup();
            return;
        }

        buildPopupModal();
        ensureFrame(tabDef);

        activePopupKey = key;
        if (popupTitle) popupTitle.textContent = tabDef.title;
        if (popupOpenFull) popupOpenFull.href = tabDef.url;

        Object.keys(frameMap).forEach(function (k) {
            frameMap[k].classList.toggle('is-active', k === key);
        });

        popupOverlay.classList.add('is-open');
        popupOverlay.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        syncTopTabHighlights(key);
    }

    function closePopup() {
        if (!popupOverlay) return;
        activePopupKey = null;
        popupOverlay.classList.remove('is-open');
        popupOverlay.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        syncTopTabHighlights(hostKey);
    }

    function attachTabLinks() {
        var navLinks = document.querySelectorAll('.term-nav-dock .term-tab, .term-titlebar > .term-tabstrip .term-tab, .statusbar-right a, .section-link, .term-win-action[href], .about-cta a[href], .btn-more-projects');
        navLinks.forEach(function (link) {
            var href = link.getAttribute('href') || '';
            if (!href || href.charAt(0) === '#' || link.target === '_blank') return;

            var matchedKey = null;
            if (href === './' || href === '../') {
                matchedKey = (hostKey === 'about' && href === './') ? 'about' : (href === '../' ? 'about' : null);
            } else if (href.indexOf('portfolio/') !== -1) {
                matchedKey = 'portfolio';
            } else if (href.indexOf('resume/') !== -1 && href.indexOf('print.html') === -1) {
                matchedKey = 'resume';
            } else if (href.indexOf('PrivacyPolicyCollection') !== -1) {
                matchedKey = 'privacy';
            }

            if (!matchedKey) return;

            link.addEventListener('click', function (e) {
                if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
                if (!isHttp) return;

                if (document.documentElement.classList.contains('is-embed')) {
                    e.preventDefault();
                    window.parent.postMessage({ type: 'wm-tab', tab: matchedKey }, '*');
                    return;
                }

                e.preventDefault();
                openPopup(matchedKey);
            });
        });
    }

    function handleHotkeys(e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        var active = document.activeElement;
        if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return;

        var localLightbox = document.querySelector('.lightbox-modal.is-active');
        if (localLightbox) return;

        var isEmbed = document.documentElement.classList.contains('is-embed');

        if (e.key === 'Escape') {
            if (isEmbed) {
                window.parent.postMessage({ type: 'wm-close' }, '*');
            } else if (activePopupKey) {
                closePopup();
            }
            return;
        }

        var map = { '1': 'about', '2': 'portfolio', '3': 'resume', '4': 'privacy' };
        var key = map[e.key];
        if (!key) return;

        e.preventDefault();
        if (isEmbed) {
            window.parent.postMessage({ type: 'wm-tab', tab: key }, '*');
        } else if (isHttp) {
            openPopup(key);
        } else {
            var tabDef = TAB_DEFS.find(function (t) { return t.key === key; });
            if (tabDef && key !== hostKey) window.location.href = tabDef.url;
        }
    }

    window.addEventListener('message', function (e) {
        if (!e.data || typeof e.data !== 'object') return;
        if (e.data.type === 'wm-close') closePopup();
        if (e.data.type === 'wm-tab' && e.data.tab) openPopup(e.data.tab);
    });

    document.addEventListener('DOMContentLoaded', function () {
        attachTabLinks();
        document.addEventListener('keydown', handleHotkeys);
        if (!document.documentElement.classList.contains('is-embed')) {
            preloadOtherTabs();
        }
    });
})();
