document.addEventListener('DOMContentLoaded', function () {
    loadFeaturedProjects();
});

var FEATURED_PROJECTS_FALLBACK = [
    {
        title: "Pong Evolved",
        badge: "Mobile Game",
        description: "Arcade mobile game with infinite levels, particle effects, AdMob.",
        technologies: ["Unity3D", "C#", "AdMob"],
        link: "https://play.google.com/store/apps/details?id=com.HerghysStudio.PongEvolved"
    },
    {
        title: "Tap!",
        badge: "Mobile Game",
        description: "Fast-paced reflex arcade game for Android with custom audio.",
        technologies: ["Unity3D", "C#", "AdMob"],
        link: "https://play.google.com/store/apps/details?id=com.HerghysStudio.Game.Tap"
    },
    {
        title: "Linjun Nail Art",
        badge: "Web Platform",
        description: "Product catalog and digital lookbook for handmade press-on nail studio.",
        technologies: ["PHP", "Laravel", "JS"],
        link: "https://linjunnailart.com/"
    },
    {
        title: "Cinda: Virtual Dress Up",
        badge: "Mobile / AI",
        description: "3D avatar generation from selfies, dress-up, AssetBundle streaming.",
        technologies: ["Unity3D", "Firebase"],
        link: "https://play.google.com/store/apps/details?id=com.newfemmewanitaindonesia.cinda"
    },
    {
        title: "Duckie Bubble",
        badge: "Telegram WebApp",
        description: "Bubble shooter in Telegram WebApp with REST client & JSLib bridge.",
        technologies: ["Unity WebGL", "JSLib"],
        link: "https://t.me/DuckieLandBot/DuckieBubbles/"
    },
    {
        title: "Keystore Helper",
        badge: "Desktop Tool",
        description: "Windows WPF utility for Android Keystore creation and SHA-1/256 export.",
        technologies: ["C#", "WPF", ".NET"],
        link: "https://github.com/herghys/Keystore-Helper"
    }
];

function renderFeatured(items, container) {
    if (!container || !items || !items.length) return;

    container.innerHTML = items.map(function (item, idx) {
        var num = String(idx + 1).padStart(2, '0');
        var stack = (item.technologies || []).join('/');
        return '<div class="term-row">' +
            '<span class="row-idx">[' + num + ']</span>' +
            '<a class="row-title" href="' + item.link + '" target="_blank" rel="noopener noreferrer">' + item.title + '</a>' +
            '<span class="row-type">' + (item.badge || '') + '</span>' +
            '<span class="row-desc">' + item.description + '</span>' +
            '<span class="row-stack">' + stack + '</span>' +
        '</div>';
    }).join('');
}

function loadFeaturedProjects() {
    var container = document.getElementById('featured-grid');
    if (!container) return;

    renderFeatured(FEATURED_PROJECTS_FALLBACK, container);

    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
        fetch('data/featured.json')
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
