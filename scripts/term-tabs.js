(function () {
    'use strict';

    document.addEventListener('keydown', function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;

        var active = document.activeElement;
        if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return;

        var modal = document.querySelector('.lightbox-modal.is-active');
        if (modal) return;

        var tabIndex = null;
        if (e.key === '1') tabIndex = 0;
        if (e.key === '2') tabIndex = 1;
        if (e.key === '3') tabIndex = 2;
        if (e.key === '4') tabIndex = 3;
        if (tabIndex === null) return;

        var tabs = document.querySelectorAll('.term-tabstrip .term-tab');
        var target = tabs[tabIndex];
        if (target && !target.classList.contains('active') && target.href) {
            window.location.href = target.href;
        }
    });
})();
