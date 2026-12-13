// ---------- smooth momentum scrolling ----------
let lenisInstance = null;
if (typeof Lenis !== 'undefined') {
  const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  });
  lenisInstance = lenis;

  const raf = (time) => {
    lenis.raf(time);
    requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const hash = link.getAttribute('href');
      if (hash.length <= 1) return;
      const target = document.querySelector(hash);
      if (target) {
        e.preventDefault();
        lenis.scrollTo(target);
      }
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  // ---------- back to top ----------
  const backToTop = document.getElementById('back-to-top');

  if (backToTop) {
    let backToTopTicking = false;
    const toggleBackToTop = () => {
      backToTop.classList.toggle('is-visible', window.scrollY > 400);
      backToTopTicking = false;
    };
    const requestBackToTopToggle = () => {
      if (backToTopTicking) return;
      backToTopTicking = true;
      requestAnimationFrame(toggleBackToTop);
    };
    toggleBackToTop();
    window.addEventListener('scroll', requestBackToTopToggle, { passive: true });

    backToTop.addEventListener('click', () => {
      if (lenisInstance) {
        lenisInstance.scrollTo(0);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  // ---------- mobile nav ----------
  const hamburger = document.getElementById('hamburger-btn');
  const mobileNav = document.getElementById('mobile-nav');

  if (hamburger && mobileNav) {
    const closeMobileNav = () => {
      mobileNav.classList.remove('is-open');
      hamburger.classList.remove('is-active');
      hamburger.setAttribute('aria-expanded', 'false');
    };

    hamburger.addEventListener('click', () => {
      const isOpen = mobileNav.classList.toggle('is-open');
      hamburger.classList.toggle('is-active', isOpen);
      hamburger.setAttribute('aria-expanded', String(isOpen));
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMobileNav);
    });
  }

  // ---------- gallery scroll ----------
  const originCards = document.querySelector('.origin-cards');
  const originTrack = document.querySelector('.origin-cards-track');

  if (originCards && originTrack) {
    // ---------- click-and-drag scrolling (mouse) ----------
    let isDragging = false;
    let dragStartX = 0;
    let dragStartScroll = 0;

    originCards.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      isDragging = true;
      dragStartX = e.clientX;
      dragStartScroll = originCards.scrollLeft;
      originCards.classList.add('is-dragging');
      originCards.setPointerCapture(e.pointerId);
    });

    originCards.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      originCards.scrollLeft = dragStartScroll - (e.clientX - dragStartX);
    });

    const endDrag = () => {
      isDragging = false;
      originCards.classList.remove('is-dragging');
    };
    originCards.addEventListener('pointerup', endDrag);
    originCards.addEventListener('pointercancel', endDrag);

    // ---------- scrollable hint (auto nudge) ----------
    let hintCancelled = false;
    const cancelHint = () => { hintCancelled = true; };
    originCards.addEventListener('pointerdown', cancelHint, { once: true });
    originCards.addEventListener('wheel', cancelHint, { once: true });
    originCards.addEventListener('touchstart', cancelHint, { once: true });

    const playScrollHint = () => {
      if (hintCancelled) return;
      const distance = 90;
      const duration = 650;
      const start = performance.now();
      const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

      const step = (now) => {
        if (hintCancelled) return;
        const elapsed = now - start;
        if (elapsed < duration) {
          originCards.scrollLeft = distance * easeOutCubic(elapsed / duration);
        } else if (elapsed < duration * 2) {
          originCards.scrollLeft = distance * (1 - easeOutCubic((elapsed - duration) / duration));
        } else {
          originCards.scrollLeft = 0;
          return;
        }
        requestAnimationFrame(step);
      };

      requestAnimationFrame(step);
    };

    const hintObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setTimeout(playScrollHint, 500);
          hintObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    hintObserver.observe(originCards);
  }

  // ---------- stat-value count-up ----------
  const statValues = document.querySelectorAll('.stat-value');

  if (statValues.length) {
    const parsed = Array.from(statValues).map((el) => {
      const match = el.textContent.match(/^([^\d]*)([\d.]+)([^\d]*)$/);
      if (!match) return null;
      const [, prefix, number, suffix] = match;
      const decimals = number.includes('.') ? number.split('.')[1].length : 0;
      return { el, prefix, suffix, decimals, target: parseFloat(number) };
    });

    const animateStat = (stat) => {
      if (!stat) return;
      const duration = 1200;
      const start = performance.now();

      const step = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = (stat.target * eased).toFixed(stat.decimals);
        stat.el.textContent = `${stat.prefix}${current}${stat.suffix}`;
        if (progress < 1) requestAnimationFrame(step);
      };

      requestAnimationFrame(step);
    };

    const statsSection = document.querySelector('.journey-stats');
    if (statsSection) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            parsed.forEach(animateStat);
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.4 });

      observer.observe(statsSection);
    }
  }

  // ---------- products slider ----------
  const slider = document.querySelector('.slider');
  if (!slider) return;

  const slides = Array.from(slider.querySelectorAll('.slide'));
  const dots = Array.from(slider.querySelectorAll('.dot'));
  let active = slides.findIndex((s) => s.classList.contains('is-active'));
  if (active < 0) active = 0;
  let timer = null;

  const goTo = (index) => {
    active = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle('is-active', i === active));
    dots.forEach((dot, i) => dot.classList.toggle('is-active', i === active));
  };

  const startAutoplay = () => {
    stopAutoplay();
    timer = setInterval(() => goTo(active + 1), 6000);
  };
  const stopAutoplay = () => { if (timer) clearInterval(timer); };

  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => {
      goTo(i);
      startAutoplay();
    });
  });

  const prevArrow = slider.querySelector('.slider-arrow--prev');
  const nextArrow = slider.querySelector('.slider-arrow--next');

  if (prevArrow) {
    prevArrow.addEventListener('click', () => {
      goTo(active - 1);
      startAutoplay();
    });
  }
  if (nextArrow) {
    nextArrow.addEventListener('click', () => {
      goTo(active + 1);
      startAutoplay();
    });
  }

  slider.addEventListener('mouseenter', stopAutoplay);
  slider.addEventListener('mouseleave', startAutoplay);

  if (slides.length > 1) startAutoplay();
});

// Desktop keeps the journey video autoplaying. Below 768px the file stays
// off the network until someone taps the poster.
(function setupJourneyVideo() {
  const video = document.querySelector('.journey-video video');
  if (!video) return;
  const src = video.getAttribute('data-video-src');
  if (!src) return;

  const play = () => {
    if (!video.getAttribute('src')) video.src = src;
    video.muted = true;
    const attempt = video.play();
    if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {});
  };

  if (window.matchMedia('(min-width: 768px)').matches) {
    video.autoplay = true;
    play();
    return;
  }

  video.preload = 'none';
  video.tabIndex = 0;
  video.setAttribute('role', 'button');
  if (!video.getAttribute('aria-label')) video.setAttribute('aria-label', '播放影片');
  const start = () => {
    video.removeAttribute('role');
    play();
  };
  video.addEventListener('click', start, { once: true });
  video.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    start();
  });
})();

// Termly stays off the first paint. Analytics loads only after the page has
// loaded and Termly says analytics or performance cookies are allowed.
(function setupConsentAndAnalytics() {
  const TERMLY = 'https://app.termly.io/resource-blocker/5fd48f58-a974-4d3a-a889-28d9e87449be?autoBlock=on';
  const GA_ID = 'G-L8LL1X6E76';
  let termlyStarted = false;
  let gaStarted = false;

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
  }

  function analyticsAllowed(detail) {
    if (!detail) return false;
    const categories = Array.isArray(detail) ? detail
      : Array.isArray(detail.categories) ? detail.categories
      : null;
    if (categories) return categories.includes('analytics') || categories.includes('performance');
    return typeof detail === 'object' && (detail.analytics === true || detail.performance === true);
  }

  function startAnalytics() {
    if (gaStarted) return;
    if (document.readyState !== 'complete') {
      window.addEventListener('load', startAnalytics, { once: true });
      return;
    }
    gaStarted = true;
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
  }

  function embedsAllowed(detail) {
    if (!detail) return false;
    const categories = Array.isArray(detail) ? detail
      : Array.isArray(detail.categories) ? detail.categories
      : null;
    if (categories) return categories.includes('social_networking') || categories.includes('unclassified');
    return typeof detail === 'object' && (detail.social_networking === true || detail.unclassified === true);
  }

  function releaseEmbeds(detail) {
    if (!embedsAllowed(detail)) return;
    document.querySelectorAll('iframe[data-src]').forEach((frame) => {
      const next = frame.getAttribute('data-src');
      if (next && frame.getAttribute('src') !== next) frame.setAttribute('src', next);
    });
  }

  function readConsent() {
    try {
      if (!window.Termly || typeof window.Termly.getConsentState !== 'function') return;
      const state = window.Termly.getConsentState();
      if (analyticsAllowed(state)) startAnalytics();
      releaseEmbeds(state);
    } catch (err) { /* consent API not ready yet */ }
  }

  document.addEventListener('termlyConsent', (event) => {
    if (analyticsAllowed(event.detail)) startAnalytics();
    releaseEmbeds(event.detail);
    readConsent();
  });

  function loadTermly() {
    if (termlyStarted) return;
    termlyStarted = true;
    const s = document.createElement('script');
    s.src = TERMLY;
    s.async = true;
    s.onload = () => {
      readConsent();
      setTimeout(readConsent, 800);
    };
    document.head.appendChild(s);
  }

  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => {
    window.addEventListener(ev, loadTermly, { once: true, passive: true });
  });
  window.addEventListener('load', () => {
    if ('requestIdleCallback' in window) requestIdleCallback(loadTermly, { timeout: 2000 });
    else setTimeout(loadTermly, 1200);
  });
})();
