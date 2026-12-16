(function () {
    var grid = document.getElementById('portfolio-grid');
    var tocList = document.getElementById('portfolio-toc-list');
    var paginationInfo = document.getElementById('pagination-info');
    var prevBtn = document.getElementById('prev-page-btn');
    var nextBtn = document.getElementById('next-page-btn');
    var searchInput = document.getElementById('portfolio-search');
    var filterButtons = document.querySelectorAll('#portfolio-filters .filter-btn');

    function getPageSize() {
        if (!grid || !grid.clientWidth) return 10;
        var cols = Math.max(1, Math.floor((grid.clientWidth + 16) / (320 + 16)));
        return cols * 2;
    }

    var allProjects = [];
    var activeFilter = 'all';
    var searchQuery = '';
    var currentPage = 1;
    var selectedIdx = null;

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function matchesFilter(project, filter) {
        if (filter === 'all') return true;
        if (filter === 'playable') {
            return Boolean(project.isGame && project.store && project.store.isAvailable && project.store.link);
        }
        if (filter === 'game') return Boolean(project.isGame);
        if (filter === 'app') return Boolean(project.isApplication);
        if (filter === 'opensource') return Boolean(project.isOpenSource);
        if (filter === 'vr-ar') {
            var techs = (project.technologies || []).join(' ').toLowerCase();
            return /\b(vr|ar|vuforia|steamvr|quest)\b/.test(techs);
        }
        return true;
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
        return badges;
    }

    function render() {
        var filtered = allProjects.filter(function (p) {
            return matchesFilter(p, activeFilter) && matchesSearch(p, searchQuery);
        });

        if (filtered.length === 0) {
            grid.innerHTML = '<p class="portfolio-empty">No projects match the current filter.</p>';
            if (tocList) tocList.innerHTML = '';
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
        var isSingleSelected = selectedIdx !== null && selectedIdx >= 0 && selectedIdx < filtered.length;
        var pageItems = isSingleSelected ? [filtered[selectedIdx]] : filtered.slice(startIdx, startIdx + pageSize);

        if (tocList) {
            var groups = [
                { key: 'playable', label: 'Playable', items: [] },
                { key: 'vr-ar', label: 'VR / AR', items: [] },
                { key: 'game', label: 'Games', items: [] },
                { key: 'app', label: 'Apps & Tools', items: [] },
                { key: 'opensource', label: 'Open Source', items: [] },
                { key: 'other', label: 'Other', items: [] }
            ];
            filtered.forEach(function (p, idx) {
                var entry = { p: p, idx: idx };
                if (matchesFilter(p, 'playable')) groups[0].items.push(entry);
                if (matchesFilter(p, 'vr-ar')) groups[1].items.push(entry);
                else if (p.isOpenSource) groups[4].items.push(entry);
                else if (p.isApplication) groups[3].items.push(entry);
                else if (p.isGame) groups[2].items.push(entry);
                else groups[5].items.push(entry);
            });

            tocList.innerHTML = groups.filter(function (g) { return g.items.length > 0; }).map(function (g, gIdx) {
                var lis = g.items.map(function (entry) {
                    var isSelected = entry.idx === selectedIdx;
                    return '<li><button type="button" class="portfolio-toc-btn' + (isSelected ? ' is-current' : '') + '" data-idx="' + entry.idx + '">' + escapeHtml(entry.p.title) + '</button></li>';
                }).join('');
                return '<details class="portfolio-toc-group"' + (gIdx === 0 ? ' open' : '') + '><summary>' + escapeHtml(g.label + ' (' + g.items.length + ')') + '</summary><ul class="portfolio-toc-list">' + lis + '</ul></details>';
            }).join('');

            tocList.querySelectorAll('.portfolio-toc-btn').forEach(function (btn) {
                btn.addEventListener('click', function () {
                    var idx = parseInt(btn.getAttribute('data-idx'), 10);
                    selectedIdx = selectedIdx === idx ? null : idx;
                    if (selectedIdx === null) {
                        currentPage = Math.floor(idx / pageSize) + 1;
                    }
                    render();
                });
            });
        }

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
            if (p.repo && p.repo.link && !p.repo.isPrivate) {
                links.push('<a href="' + escapeHtml(p.repo.link) + '" target="_blank" rel="noopener noreferrer">Repository &nearr;</a>');
            }
            if (p.store && p.store.link && p.store.isAvailable) {
                var storeLabel = p.store.buttonText ? escapeHtml(p.store.buttonText) + ' &nearr;' : 'Live / Store &nearr;';
                links.push('<a href="' + escapeHtml(p.store.link) + '" target="_blank" rel="noopener noreferrer">' + storeLabel + '</a>');
            }

            var thumbHtml = buildScreenshotsHtml(p, 'project-gallery', 2);

            return (
                '<article class="project-card" id="project-' + globalIdx + '" data-project-idx="' + allIdx + '" tabindex="0" role="button" aria-label="View full details for ' + escapeHtml(p.title) + '">' +
                    '<div class="project-head">' +
                        '<h2 class="project-title">' + escapeHtml(p.title) + '</h2>' +
                        (dateLabel ? '<span class="project-tag">' + escapeHtml(dateLabel) + '</span>' : '') +
                    '</div>' +
                    '<p class="project-desc">' + escapeHtml(p.description) + '</p>' +
                    '<div class="project-card-footer">' +
                        (techs ? '<div class="project-tech-list">' + techs + '</div>' : '') +
                        (links.length ? '<div class="project-links">' + links.join('') + '</div>' : '') +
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
            selectedIdx = null;
            currentPage = 1;
            render();
        });
    });

    if (searchInput) {
        var searchTimer;
        searchInput.addEventListener('input', function (e) {
            var val = (e.target.value || '').trim().toLowerCase();
            clearTimeout(searchTimer);
            searchTimer = setTimeout(function () {
                if (val === searchQuery) return;
                searchQuery = val;
                selectedIdx = null;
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

        var linkParts = [];
        if (project.store && project.store.link && project.store.isAvailable) {
            var storeText = project.store.buttonText ? escapeHtml(project.store.buttonText) : 'Live / Store';
            linkParts.push('<a class="project-modal-link-btn" href="' + escapeHtml(project.store.link) + '" target="_blank" rel="noopener noreferrer">' + storeText + ' &nearr;</a>');
        }
        if (project.repo && project.repo.link && !project.repo.isPrivate) {
            linkParts.push('<a class="project-modal-link-secondary" href="' + escapeHtml(project.repo.link) + '" target="_blank" rel="noopener noreferrer">Repository &nearr;</a>');
        } else if (project.repo && project.repo.isPrivate) {
            linkParts.push('<span class="project-modal-private">Private Repository</span>');
        }
        if (linkParts.length > 0) {
            sections.push(
                '<div class="project-modal-section">' +
                    '<h3>Links</h3>' +
                    '<div class="project-modal-links">' + linkParts.join('') + '</div>' +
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
            render();
        })
        .catch(function () {
            grid.innerHTML = '<p class="portfolio-empty">Unable to load project data.</p>';
        });
})();
