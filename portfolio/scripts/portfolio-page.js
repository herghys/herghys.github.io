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

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function matchesFilter(project, filter) {
        if (filter === 'all') return true;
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

    function formatDate(projectTime) {
        if (!projectTime) return '';
        var start = projectTime.startDate || '';
        var end = projectTime.currentlyWorking ? 'Present' : (projectTime.endDate || '');
        if (start && end && start !== end) return start + ' – ' + end;
        return start || end;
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
        var pageItems = filtered.slice(startIdx, startIdx + pageSize);

        if (tocList) {
            var groups = [
                { key: 'vr-ar', label: 'VR / AR', items: [] },
                { key: 'game', label: 'Games', items: [] },
                { key: 'app', label: 'Apps & Tools', items: [] },
                { key: 'opensource', label: 'Open Source', items: [] },
                { key: 'other', label: 'Other', items: [] }
            ];
            filtered.forEach(function (p, idx) {
                var entry = { p: p, idx: idx };
                if (matchesFilter(p, 'vr-ar')) groups[0].items.push(entry);
                else if (p.isOpenSource) groups[3].items.push(entry);
                else if (p.isApplication) groups[2].items.push(entry);
                else if (p.isGame) groups[1].items.push(entry);
                else groups[4].items.push(entry);
            });

            tocList.innerHTML = groups.filter(function (g) { return g.items.length > 0; }).map(function (g, gIdx) {
                var lis = g.items.map(function (entry) {
                    var onCurrentPage = entry.idx >= startIdx && entry.idx < startIdx + pageSize;
                    return '<li><button type="button" class="portfolio-toc-btn' + (onCurrentPage ? ' is-current' : '') + '" data-idx="' + entry.idx + '">' + escapeHtml(entry.p.title) + '</button></li>';
                }).join('');
                return '<details class="portfolio-toc-group"' + (gIdx === 0 ? ' open' : '') + '><summary>' + escapeHtml(g.label + ' (' + g.items.length + ')') + '</summary><ul class="portfolio-toc-list">' + lis + '</ul></details>';
            }).join('');

            tocList.querySelectorAll('.portfolio-toc-btn').forEach(function (btn) {
                btn.addEventListener('click', function () {
                    var idx = parseInt(btn.getAttribute('data-idx'), 10);
                    currentPage = Math.floor(idx / pageSize) + 1;
                    render();
                    var card = document.getElementById('project-' + idx);
                    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
            });
        }

        if (paginationInfo) {
            paginationInfo.textContent = 'Showing ' + (startIdx + 1) + '–' + (startIdx + pageItems.length) + ' of ' + filtered.length + ' (Page ' + currentPage + ' of ' + totalPages + ')';
        }
        if (prevBtn) prevBtn.disabled = currentPage <= 1;
        if (nextBtn) nextBtn.disabled = currentPage >= totalPages;

        grid.innerHTML = pageItems.map(function (p, localIdx) {
            var globalIdx = startIdx + localIdx;
            var dateLabel = formatDate(p.projectTime);
            var techs = (p.technologies || []).slice(0, 6).map(function (t) {
                return '<span class="tech-pill">' + escapeHtml(t) + '</span>';
            }).join('');

            var links = [];
            if (p.repo && p.repo.link && !p.repo.isPrivate) {
                links.push('<a href="' + escapeHtml(p.repo.link) + '" target="_blank" rel="noopener noreferrer">Repository &nearr;</a>');
            }
            if (p.store && p.store.link && p.store.isAvailable) {
                links.push('<a href="' + escapeHtml(p.store.link) + '" target="_blank" rel="noopener noreferrer">Live / Store &nearr;</a>');
            }

            var thumbHtml = '';
            if (p.screenshot && p.screenshot.path && Array.isArray(p.screenshot.images) && p.screenshot.images.length > 0) {
                var basePath = 'assets/portfolios/' + p.screenshot.path.replace(/^\/+/, '');
                var orientClass = p.screenshot.orientation === 'portrait' ? ' is-portrait' : ' is-landscape';
                var imgs = p.screenshot.images.map(function (img, idx) {
                    var name = String(img);
                    var hasExt = /\.[a-z0-9]+$/i.test(name);
                    var src = basePath + '/' + (hasExt ? name : name + '.png');
                    var fallback = hasExt
                        ? "this.style.display='none'"
                        : "if(!this.dataset.tried){this.dataset.tried=1;this.src='" + escapeHtml(basePath + '/' + name + '.jpg') + "';}else{this.style.display='none';}";
                    return '<img class="project-thumb' + orientClass + '" src="' + escapeHtml(src) + '" alt="' + escapeHtml(p.title) + ' screenshot ' + (idx + 1) + '" loading="lazy" onerror="' + fallback + '" />';
                }).join('');
                thumbHtml = '<div class="project-gallery">' + imgs + '</div>';
            }

            return (
                '<article class="project-card" id="project-' + globalIdx + '">' +
                    '<div class="project-head">' +
                        '<h2 class="project-title">' + escapeHtml(p.title) + '</h2>' +
                        (dateLabel ? '<span class="project-tag">' + escapeHtml(dateLabel) + '</span>' : '') +
                    '</div>' +
                    '<p class="project-desc">' + escapeHtml(p.description) + '</p>' +
                    '<div class="project-card-footer">' +
                        (techs ? '<div class="project-tech-list">' + techs + '</div>' : '') +
                        (links.length ? '<div class="project-links">' + links.join('') + '</div>' : '') +
                        thumbHtml +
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
            currentPage = 1;
            render();
        });
    });

    if (searchInput) {
        searchInput.addEventListener('input', function (e) {
            searchQuery = (e.target.value || '').trim().toLowerCase();
            currentPage = 1;
            render();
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

    var lightbox = document.getElementById('img-lightbox');
    var lightboxImg = document.getElementById('img-lightbox-img');
    var lightboxClose = document.getElementById('img-lightbox-close');

    if (grid && lightbox && lightboxImg) {
        grid.addEventListener('click', function (e) {
            var thumb = e.target.closest('.project-thumb');
            if (!thumb) return;
            lightboxImg.src = thumb.src;
            lightboxImg.alt = thumb.alt || 'Full screenshot';
            lightbox.classList.add('is-open');
        });
        lightbox.addEventListener('click', function (e) {
            if (e.target === lightbox || e.target === lightboxClose) {
                lightbox.classList.remove('is-open');
                lightboxImg.src = '';
            }
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && lightbox.classList.contains('is-open')) {
                lightbox.classList.remove('is-open');
                lightboxImg.src = '';
            }
        });
    }

    var resizeTimer;
    window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(render, 120);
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
