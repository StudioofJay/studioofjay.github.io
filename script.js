(function () {
  "use strict";

  const INTRO_DURATION_MS = 3000;
  const TRANSITION_DURATION_MS = 1150;
  const REDUCED_DURATION_MS = 450;
  const SLIDESHOW_INTERVAL_MS = 500;
  const MAX_AUTO_CYCLES = 6;
  const TRANSITION_FLAG = "soj-page-transition";

  const preloader = document.getElementById("preloader");
  const replayBtn = document.getElementById("replay-intro");
  const slides = Array.from(document.querySelectorAll(".landing-slide"));
  const toggleSlideshowBtn = document.getElementById("toggle-slideshow");
  const workGrid = document.getElementById("work-grid");
  const workSentinel = document.getElementById("work-sentinel");
  const workMoreWrap = document.getElementById("work-more-wrap");
  const loadMoreBtn = document.getElementById("load-more-cubes");
  const filterStatus = document.getElementById("work-filter-status");
  const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));
  const yearEl = document.getElementById("current-year");

  const sheet = document.getElementById("work-sheet");
  const sheetMeta = document.getElementById("sheet-meta");
  const sheetVisual = document.getElementById("sheet-visual");
  const sheetTitle = document.getElementById("sheet-title");
  const sheetNotes = document.getElementById("sheet-notes");
  const sheetCloseBtn = document.getElementById("sheet-close");

  let preloaderTimer = null;
  let slideshowTimer = null;
  let activeSlideIndex = 0;
  let slideshowPaused = false;
  let lastTriggerEl = null;

  function prefersReducedMotion() {
    return (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function showSlide(index) {
    if (slides.length === 0) return;
    activeSlideIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, idx) => {
      slide.classList.toggle("is-active", idx === activeSlideIndex);
    });
  }

  function stopSlideshow() {
    clearInterval(slideshowTimer);
    slideshowTimer = null;
  }

  function startSlideshow() {
    if (slides.length <= 1 || slideshowPaused || prefersReducedMotion()) return;
    stopSlideshow();
    slideshowTimer = setInterval(() => {
      showSlide(activeSlideIndex + 1);
    }, SLIDESHOW_INTERVAL_MS);
  }

  function syncSlideshowButton() {
    if (!toggleSlideshowBtn) return;
    toggleSlideshowBtn.textContent = slideshowPaused ? "Play reel" : "Pause reel";
    toggleSlideshowBtn.setAttribute("aria-pressed", String(slideshowPaused));
  }

  function finishPreloader() {
    if (!preloader) return;
    clearTimeout(preloaderTimer);
    preloader.classList.add("is-done");
    document.body.style.overflow = "";
    startSlideshow();
    setTimeout(() => {
      if (preloader.classList.contains("is-done")) {
        preloader.hidden = true;
      }
    }, 680);
  }

  function startPreloader(options) {
    if (!preloader) return;
    const isQuick = Boolean(options && options.quick);
    clearTimeout(preloaderTimer);
    stopSlideshow();

    preloader.hidden = false;
    preloader.classList.remove("is-done", "is-animating", "is-leaving");
    preloader.classList.toggle("preloader--quick", isQuick);
    document.body.style.overflow = "hidden";

    // Force reflow so SVG draw animations replay cleanly from 0%
    void preloader.offsetWidth;
    preloader.classList.add("is-animating");

    const fullWait = isQuick ? TRANSITION_DURATION_MS : INTRO_DURATION_MS;
    const waitMs = prefersReducedMotion() ? REDUCED_DURATION_MS : fullWait;
    preloaderTimer = setTimeout(finishPreloader, waitMs);
  }

  function consumeTransitionFlag() {
    try {
      const flagged = sessionStorage.getItem(TRANSITION_FLAG) === "1";
      sessionStorage.removeItem(TRANSITION_FLAG);
      return flagged;
    } catch (_) {
      return false;
    }
  }

  function isInternalPageLink(anchor) {
    if (!anchor) return false;
    if (anchor.target && anchor.target !== "_self") return false;
    if (anchor.hasAttribute("download")) return false;
    const rawHref = anchor.getAttribute("href") || "";
    if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
      return false;
    }
    try {
      const targetUrl = new URL(anchor.href, window.location.href);
      if (targetUrl.origin !== window.location.origin && window.location.protocol !== "file:") {
        return false;
      }
      return targetUrl.pathname !== window.location.pathname && targetUrl.pathname.endsWith(".html");
    } catch (_) {
      return /\.html(#.*)?$/i.test(rawHref);
    }
  }

  function initPageTransitions() {
    document.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target.closest("a[href]");
      if (!isInternalPageLink(anchor)) return;

      event.preventDefault();
      const destination = anchor.href;
      try {
        sessionStorage.setItem(TRANSITION_FLAG, "1");
      } catch (_) {}

      if (preloader) {
        clearTimeout(preloaderTimer);
        stopSlideshow();
        preloader.hidden = false;
        preloader.classList.remove("is-done", "is-animating");
        void preloader.offsetWidth;
        preloader.classList.add("is-leaving");
        setTimeout(() => {
          window.location.href = destination;
        }, prefersReducedMotion() ? 0 : 180);
      } else {
        window.location.href = destination;
      }
    });

    // Clear transition curtain if user returns via browser Back/Forward cache
    window.addEventListener("pageshow", (event) => {
      if (event.persisted && preloader) {
        preloader.hidden = true;
        preloader.classList.remove("is-leaving", "is-animating");
        preloader.classList.add("is-done");
        document.body.style.overflow = "";
        startSlideshow();
      }
    });
  }

  function initHome() {
    if (slides.length > 0 && prefersReducedMotion()) {
      slideshowPaused = true;
      syncSlideshowButton();
    }

    toggleSlideshowBtn?.addEventListener("click", () => {
      slideshowPaused = !slideshowPaused;
      syncSlideshowButton();
      if (slideshowPaused) {
        stopSlideshow();
      } else {
        slideshowTimer = setInterval(() => {
          showSlide(activeSlideIndex + 1);
        }, SLIDESHOW_INTERVAL_MS);
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopSlideshow();
      } else if (!preloader || preloader.classList.contains("is-done")) {
        startSlideshow();
      }
    });

    if (!preloader) return;

    const fromTransition = consumeTransitionFlag();
    const isSubpage = document.body.classList.contains("page-sub");

    // Full 3s intro on direct home visit; brisk 1.15s animation on page transfers
    if (isSubpage) {
      startPreloader({ quick: true });
    } else if (fromTransition || window.location.hash === "#landing") {
      startPreloader({ quick: true });
    } else {
      startPreloader({ quick: false });
    }

    preloader.addEventListener("click", finishPreloader);
    replayBtn?.addEventListener("click", () => {
      if (window.location.hash === "#landing" && history.replaceState) {
        history.replaceState(null, "", window.location.pathname);
      }
      startPreloader({ quick: false });
    });
  }

  function initWorkGrid() {
    if (!workGrid) return;

    const baseTemplates = Array.from(workGrid.children).map((card) => {
      const clone = card.cloneNode(true);
      clone.classList.remove("is-visible");
      return clone;
    });

    let cycleCount = 1;
    let isAppending = false;
    let activeFilter = "all";

    const FILTER_LABELS = {
      all: "Selected Works",
      "still-life": "Still Life",
      campaign: "Campaign",
      magazine: "Magazine"
    };

    const revealObserver =
      "IntersectionObserver" in window && !prefersReducedMotion()
        ? new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-visible");
                revealObserver.unobserve(entry.target);
              });
            },
            { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
          )
        : null;

    function observeCards(cards) {
      let visibleIndex = 0;
      cards.forEach((card) => {
        if (card.hidden) return;
        if (!revealObserver) {
          card.classList.add("is-visible");
          return;
        }
        card.style.transitionDelay = `${(visibleIndex % 3) * 75}ms`;
        visibleIndex += 1;
        revealObserver.observe(card);
      });
    }

    function applyFilter(nextFilter) {
      activeFilter = nextFilter;

      filterButtons.forEach((btn) => {
        const isMatch = btn.dataset.filter === activeFilter;
        btn.classList.toggle("is-active", isMatch);
        btn.setAttribute("aria-pressed", String(isMatch));
      });

      const allCards = Array.from(workGrid.querySelectorAll(".cube-card"));
      allCards.forEach((card) => {
        const matches = activeFilter === "all" || card.dataset.group === activeFilter;
        card.hidden = !matches;
        if (matches && !card.classList.contains("is-visible")) {
          if (revealObserver) {
            revealObserver.unobserve(card);
            revealObserver.observe(card);
          } else {
            card.classList.add("is-visible");
          }
        }
      });

      if (filterStatus) {
        filterStatus.textContent = FILTER_LABELS[activeFilter] || FILTER_LABELS.all;
      }
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const selected = btn.dataset.filter || "all";
        const nextFilter =
          selected !== "all" && selected === activeFilter ? "all" : selected;
        applyFilter(nextFilter);
      });
    });

    observeCards(Array.from(workGrid.querySelectorAll(".cube-card:not(.is-visible)")));

    function appendNextCycle() {
      if (isAppending || baseTemplates.length === 0) return;
      isAppending = true;
      cycleCount += 1;

      const fragment = document.createDocumentFragment();
      const createdCards = baseTemplates.map((template) => {
        const clone = template.cloneNode(true);
        clone.classList.remove("is-visible");
        clone.hidden = activeFilter !== "all" && clone.dataset.group !== activeFilter;
        fragment.appendChild(clone);
        return clone;
      });

      workGrid.appendChild(fragment);
      observeCards(createdCards);
      isAppending = false;
    }

    if (workSentinel && "IntersectionObserver" in window) {
      const repeatObserver = new IntersectionObserver(
        (entries) => {
          if (!entries[0]?.isIntersecting) return;
          if (cycleCount < MAX_AUTO_CYCLES) {
            appendNextCycle();
          } else {
            repeatObserver.disconnect();
            if (workMoreWrap) workMoreWrap.hidden = false;
          }
        },
        { rootMargin: "260px 0px" }
      );
      repeatObserver.observe(workSentinel);
    } else if (workMoreWrap) {
      workMoreWrap.hidden = false;
    }

    loadMoreBtn?.addEventListener("click", appendNextCycle);

    workGrid.addEventListener("click", (event) => {
      const trigger = event.target.closest(".cube-trigger");
      if (trigger) {
        openSheet(trigger);
      }
    });
  }

  function openSheet(trigger) {
    if (!sheet || !trigger) return;
    lastTriggerEl = trigger;

    const year = trigger.dataset.year || "";
    const category = trigger.dataset.category || "";
    const title = trigger.dataset.title || "";
    const notes = trigger.dataset.notes || "";
    const frame = trigger.querySelector(".cube-frame");

    sheetMeta.textContent = [category, year].filter(Boolean).join(" \u2014 ");
    sheetTitle.textContent = title;
    sheetNotes.textContent = notes;

    sheetVisual.innerHTML = "";
    if (frame) {
      Array.from(frame.children).forEach((child) => {
        sheetVisual.appendChild(child.cloneNode(true));
      });
    }

    sheet.hidden = false;
    document.body.style.overflow = "hidden";
    sheetCloseBtn?.focus();
  }

  function closeSheet() {
    if (!sheet || sheet.hidden) return;
    sheet.hidden = true;
    document.body.style.overflow = "";
    if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
      lastTriggerEl.focus();
    }
  }

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  initPageTransitions();
  initHome();
  initWorkGrid();

  sheetCloseBtn?.addEventListener("click", closeSheet);

  sheet?.addEventListener("click", (event) => {
    if (event.target === sheet) {
      closeSheet();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      finishPreloader();
      closeSheet();
    }
  });
})();
