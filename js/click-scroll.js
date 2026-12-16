// jQuery click-scroll + active-link highlighting
// Original: by syamsul'isul' Arifin — fused with IntersectionObserver tracking

(function () {
    "use strict";

    // ---- Smooth scroll + scroll-based active link (original jQuery logic) ----
    var sectionArray = [1, 2, 3, 4, 5];

    $.each(sectionArray, function (index, value) {

        $(document).scroll(function () {
            var offsetSection = $('#' + 'section_' + value).offset().top - 154;
            var docScroll = $(document).scrollTop();
            var docScroll1 = docScroll + 1;

            if (docScroll1 >= offsetSection) {
                $('.navbar-nav .nav-link').removeClass('active');
                $('.navbar-nav .nav-link:link').addClass('inactive');
                $('.navbar-nav .nav-item .nav-link').eq(index).addClass('active');
                $('.navbar-nav .nav-item .nav-link').eq(index).removeClass('inactive');
            }
        });

        $('.click-scroll').eq(index).click(function (e) {
            var offsetClick = $('#' + 'section_' + value).offset().top - 154;
            e.preventDefault();
            $('html, body').animate({
                'scrollTop': offsetClick
            }, 300);
        });
    });

    $(document).ready(function () {
        $('.navbar-nav .nav-item .nav-link:link').addClass('inactive');
        $('.navbar-nav .nav-item .nav-link').eq(0).addClass('active');
        $('.navbar-nav .nav-item .nav-link:link').eq(0).removeClass('inactive');
    });

    // ---- IntersectionObserver fallback ----
    // Keeps the active link correct even if the jQuery scroll handler misses
    // (e.g. because a section is taller than the viewport, or the offset is off).
    // It toggles the same `.active` / `.inactive` classes the jQuery code uses.
    const links = [...document.querySelectorAll(".nav-link.click-scroll")];

    if (links.length) {
        const sections = links
            .map(link => {
                const href = link.getAttribute("href");
                if (!href || !href.startsWith("#")) return null;
                const el = document.querySelector(href);
                return el ? { link, section: el } : null;
            })
            .filter(Boolean);

        if (sections.length) {
            function setActive(activeLink) {
                links.forEach(l => {
                    l.classList.toggle("active", l === activeLink);
                    l.classList.toggle("inactive", l !== activeLink);
                });
            }

            const observer = new IntersectionObserver((entries) => {
                const visible = entries
                    .filter(e => e.isIntersecting)
                    .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

                if (!visible.length) return;

                const top = visible[0].target;
                const match = sections.find(s => s.section === top);
                if (match) setActive(match.link);
            }, {
                // Thin band at the viewport's vertical center decides the
                // "current" section — matches what the user is looking at.
                rootMargin: "-45% 0px -45% 0px",
                threshold: [0, 0.25, 0.5, 0.75, 1]
            });

            sections.forEach(s => observer.observe(s.section));
        }
    }
})();