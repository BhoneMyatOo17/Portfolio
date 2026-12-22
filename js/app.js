const CHEVRON_PATHS = {
    prev: 'M15 19l-7-7 7-7',
    next: 'M9 5l7 7-7 7',
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

function easeInOut(progress) {
    return progress < 0.5
        ? 2 * progress ** 2
        : 1 - (-2 * progress + 2) ** 2 / 2;
}

function createElement(tag, className, ...children) {
    const element = document.createElement(tag);
    element.className = className;
    element.append(...children);
    return element;
}

function createButton(className, label, onClick) {
    const button = createElement('button', className);
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.addEventListener('click', onClick);
    return button;
}

function createSlider({ slides, arrowClass, dotClass, iconSize, strokeWidth = 2, onChange }) {
    let current = 0;

    function goTo(index) {
        current = (index + slides.length) % slides.length;
        [slides, dots].forEach(items => {
            items.forEach((item, i) => item.classList.toggle('active', i === current));
        });
        onChange?.(slides[current], current);
    }

    function createArrow(direction, label, step) {
        const arrow = createButton(`${arrowClass} ${direction}`, label, () => goTo(current + step));
        arrow.innerHTML = `
            <svg width="${iconSize}" height="${iconSize}" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="${CHEVRON_PATHS[direction]}"/>
            </svg>`;
        return arrow;
    }

    const dots = slides.map((_, i) => createButton(dotClass, `Slide ${i + 1}`, () => goTo(i)));
    const prev = createArrow('prev', 'Previous slide', -1);
    const next = createArrow('next', 'Next slide', 1);

    goTo(0);
    return { dots, prev, next, step: offset => goTo(current + offset) };
}

function initProjectSlideshows() {
    document.querySelectorAll('[data-slideshow]').forEach(container => {
        const { dots, prev, next } = createSlider({
            slides: [...container.querySelectorAll('.slide')],
            arrowClass: 'slide-btn',
            dotClass: 'dot',
            iconSize: 20,
        });
        container.append(prev, next, createElement('div', 'slide-dots', ...dots));
    });
}

function initMascotSlideshows() {
    document.querySelectorAll('.mascot-show').forEach(container => {
        const caption = createElement('p', 'mascot-caption');
        const { dots, prev, next, step } = createSlider({
            slides: [...container.querySelectorAll('.slide')],
            arrowClass: 'mascot-show-btn',
            dotClass: 'mascot-show-dot',
            iconSize: 14,
            strokeWidth: 2.5,
            onChange: slide => { caption.textContent = slide.querySelector('img').alt; },
        });
        const dotList = createElement('div', 'mascot-show-dots', ...dots);
        const controls = createElement('div', 'mascot-show-nav scroll-fade', prev, dotList, next);

        container.addEventListener('click', () => step(1));
        container.after(controls, caption);
    });
}

function initCarousel() {
    const carousel = document.querySelector('.carousel');
    if (!carousel) return;

    const wrap = carousel.querySelector('.carousel-track-wrap');
    const track = carousel.querySelector('.carousel-track');
    const slides = [...track.querySelectorAll('.carousel-slide')];
    const counter = createElement('span', 'carousel-counter');
    const caption = createElement('p', 'carousel-caption');
    const { dots, prev, next, step } = createSlider({
        slides,
        arrowClass: 'carousel-btn',
        dotClass: 'carousel-dot',
        iconSize: 18,
        onChange: (slide, index) => {
            track.style.transform = `translateX(-${index * 100}%)`;
            counter.textContent = `${index + 1} / ${slides.length}`;
            caption.textContent = slide.dataset.caption;
        },
    });

    wrap.append(prev, next, counter);
    carousel.append(createElement('div', 'carousel-dots', ...dots), caption);

    let touchStartX = 0;
    track.addEventListener('touchstart', event => {
        touchStartX = event.touches[0].clientX;
    }, { passive: true });
    track.addEventListener('touchend', event => {
        const distance = event.changedTouches[0].clientX - touchStartX;
        if (Math.abs(distance) > 40) step(distance < 0 ? 1 : -1);
    });

    initLightbox(slides);
}

function initLightbox(slides) {
    const lightbox = document.getElementById('lightbox');
    if (!lightbox) return;

    const lightboxImage = document.getElementById('lightbox-img');

    function setOpen(isOpen) {
        lightbox.classList.toggle('open', isOpen);
        document.body.style.overflow = isOpen ? 'hidden' : '';
    }

    slides.forEach(slide => slide.addEventListener('click', () => {
        const { src, alt } = slide.querySelector('img');
        Object.assign(lightboxImage, { src, alt });
        setOpen(true);
    }));
    lightbox.addEventListener('click', event => {
        if (event.target !== lightboxImage) setOpen(false);
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') setOpen(false);
    });
}

function initParallax({ items, getSettled, fadeIn = false }) {
    const targets = items
        .map(item => ({ ...item, element: document.getElementById(item.id) }))
        .filter(({ element }) => element)
        .map(item => ({ ...item, opacity: Number(getComputedStyle(item.element).opacity) }));
    if (!targets.length) return;

    function tick(time) {
        const settled = getSettled();
        const away = 1 - settled;

        targets.forEach(({ element, opacity, base = '', offset, float, speed, phase }) => {
            const x = Math.sin(time * speed + phase) * float.x * settled + offset.x * away;
            const y = Math.sin(time * speed * 1.3 + phase + 1) * float.y * settled + offset.y * away;
            const rotation = Math.sin(time * speed * 0.7 + phase + 2) * float.rotate * settled + offset.rotate * away;

            element.style.transform = `${base} translate(${x}px, ${y}px) rotate(${rotation}deg)`;
            if (fadeIn) element.style.opacity = opacity * settled;
        });

        requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
}

function initHeroParallax() {
    const hero = document.getElementById('hero');
    if (!hero) return;

    initParallax({
        getSettled: () => 1 - Math.min(window.scrollY / (hero.offsetHeight * 0.6), 1),
        items: [
            { id: 'sn-tree', offset: { x: -60, y: 80, rotate: 0 }, float: { x: 3, y: 4, rotate: 0.4 }, speed: 0.0007, phase: 0 },
            { id: 'sn-moon', offset: { x: 80, y: -60, rotate: 45 }, float: { x: 4, y: 3, rotate: 0.5 }, speed: 0.0009, phase: 1.1 },
            { id: 'sn-houses', offset: { x: 100, y: 60, rotate: 0 }, float: { x: 3, y: 5, rotate: 0.3 }, speed: 0.0008, phase: 2.2 },
            { id: 'sn-left-swirl', offset: { x: -120, y: -40, rotate: -60 }, float: { x: 5, y: 3, rotate: 0.6 }, speed: 0.0006, phase: 3.3 },
            { id: 'sn-right-swirl', offset: { x: 120, y: 40, rotate: 60 }, float: { x: 4, y: 4, rotate: 0.5 }, speed: 0.0007, phase: 4.4, base: 'translateY(-50%)' },
        ],
    });
}

function initFooterParallax() {
    const contact = document.getElementById('contact');
    if (!contact) return;

    function getSettled() {
        const start = contact.offsetTop - window.innerHeight;
        const pageBottom = document.documentElement.scrollHeight - window.innerHeight;
        const end = Math.min(start + contact.offsetHeight, pageBottom);
        return easeInOut(clamp((window.scrollY - start) / Math.max(end - start, 1), 0, 1));
    }

    initParallax({
        getSettled,
        fadeIn: true,
        items: [
            { id: 'fn-star', offset: { x: -80, y: -30, rotate: -15 }, float: { x: 2.5, y: 3, rotate: 0.35 }, speed: 0.0007, phase: 0.5 },
            { id: 'fn-wave', offset: { x: 90, y: 35, rotate: 8 }, float: { x: 3, y: 2.5, rotate: 0.3 }, speed: 0.0008, phase: 1.8 },
            { id: 'fn-smallstar', offset: { x: 70, y: -28, rotate: 18 }, float: { x: 2, y: 2, rotate: 0.4 }, speed: 0.0006, phase: 3.1 },
        ],
    });
}

function initScrollFade() {
    const observer = new IntersectionObserver(entries => {
        entries.filter(entry => entry.isIntersecting).forEach(({ target }) => {
            target.classList.add('visible');
            observer.unobserve(target);
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    document.querySelectorAll('.scroll-fade').forEach(element => observer.observe(element));
}

function initNavbar() {
    const navbar = document.querySelector('.navbar');
    window.addEventListener('scroll', () => {
        navbar.classList.toggle('scrolled', window.scrollY > 60);
    }, { passive: true });
}

function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(link => {
        link.addEventListener('click', event => {
            event.preventDefault();
            document.querySelector(link.hash)?.scrollIntoView({ behavior: 'smooth' });
        });
    });

    document.querySelector('[data-scroll-top]')?.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

function initReadProgress() {
    const bar = document.getElementById('read-progress');
    const body = document.getElementById('project-body');
    if (!bar || !body) return;

    window.addEventListener('scroll', () => {
        const scrollRange = Math.max(body.offsetHeight - window.innerHeight, 1);
        const progress = clamp((window.scrollY - body.offsetTop) / scrollRange, 0, 1);
        bar.style.transform = `scaleX(${progress})`;
    }, { passive: true });
}

function initThumbnailFallbacks() {
    function showFallback(image) {
        const fallback = createElement('div', 'work-thumb-fallback');
        fallback.innerHTML = `
            <svg width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"/>
            </svg>`;
        image.replaceWith(fallback);
    }

    document.querySelectorAll('.work-thumb img').forEach(image => {
        if (image.complete && !image.naturalWidth) showFallback(image);
        else image.addEventListener('error', () => showFallback(image), { once: true });
    });
}

function initWorkFilter() {
    const pills = document.querySelectorAll('.filter-pill');
    if (!pills.length) return;

    const cards = document.querySelectorAll('#work-grid [data-category]');
    const emptyState = document.getElementById('empty-state');
    const resultCount = document.getElementById('result-count');

    function applyFilter(filter) {
        let visible = 0;
        cards.forEach(card => {
            const isMatch = filter === 'all' || card.dataset.category === filter;
            card.style.display = isMatch ? '' : 'none';
            if (isMatch) visible++;
        });
        emptyState.classList.toggle('visible', visible === 0);
        resultCount.textContent = visible === cards.length
            ? `${visible} items`
            : `${visible} of ${cards.length} items`;
    }

    pills.forEach(pill => pill.addEventListener('click', () => {
        pills.forEach(other => other.classList.toggle('active', other === pill));
        applyFilter(pill.dataset.filter);
    }));
    applyFilter('all');
}

initProjectSlideshows();
initMascotSlideshows();
initCarousel();
initHeroParallax();
initFooterParallax();
initNavbar();
initSmoothScroll();
initReadProgress();
initThumbnailFallbacks();
initWorkFilter();
initScrollFade();
