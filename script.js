(function () {
  "use strict";

  const INTRO_DURATION_MS = 3000;
  const TRANSITION_DURATION_MS = 1150;
  const REDUCED_DURATION_MS = 450;
  const SLIDESHOW_INTERVAL_MS = 500;
  const MAX_AUTO_CYCLES = 6;
  const TRANSITION_FLAG = "soj-page-transition";
  const SPOTIFY_URL = "https://open.spotify.com/playlist/0oLOyfDYOrkBsSL6boPRxX?si=db59a55831524038";
  const SPOTIFY_EMBED_URL = "https://open.spotify.com/embed/playlist/0oLOyfDYOrkBsSL6boPRxX?utm_source=generator&theme=0";

  const preloader = document.getElementById("preloader");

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
  let isNavigating = false;

  function prefersReducedMotion() {
    return (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function getSlides() {
    return Array.from(document.querySelectorAll(".landing-slide"));
  }

  function showSlide(index) {
    const slides = getSlides();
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
    const slides = getSlides();
    if (slides.length <= 1 || slideshowPaused || prefersReducedMotion()) return;
    stopSlideshow();
    slideshowTimer = setInterval(() => {
      showSlide(activeSlideIndex + 1);
    }, SLIDESHOW_INTERVAL_MS);
  }

  function syncSlideshowButton() {
    const toggleSlideshowBtn = document.getElementById("toggle-slideshow");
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

  function updateYear() {
    const yearEl = document.getElementById("current-year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  function initSpotifyPlayer() {
    if (document.getElementById("spotify-dock")) return;

    const dock = document.createElement("aside");
    dock.id = "spotify-dock";
    dock.className = "spotify-dock";
    dock.setAttribute("aria-label", "Studio of Jay Spotify Playlist");

    dock.innerHTML = [
      '<div class="spotify-dock-inner">',
      '  <div class="spotify-dock-bar">',
      '    <span class="spotify-dock-label">Playlist</span>',
      '    <div class="spotify-dock-actions">',
      `      <a class="spotify-open-link" href="${SPOTIFY_URL}" target="_blank" rel="noopener noreferrer">Open in Spotify &#8599;</a>`,
      '      <button class="spotify-dock-toggle" type="button" aria-expanded="true">Hide</button>',
      '    </div>',
      '  </div>',
      '  <div class="spotify-dock-frame">',
      `    <iframe title="Studio of Jay Spotify Playlist" src="${SPOTIFY_EMBED_URL}" width="100%" height="80" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>`,
      '  </div>',
      '</div>'
    ].join("");

    document.body.appendChild(dock);

    const toggleBtn = dock.querySelector(".spotify-dock-toggle");
    toggleBtn?.addEventListener("click", () => {
      const collapsed = dock.classList.toggle("is-collapsed");
      document.body.classList.toggle("has-spotify-collapsed", collapsed);
      toggleBtn.textContent = collapsed ? "Show" : "Hide";
      toggleBtn.setAttribute("aria-expanded", String(!collapsed));
    });
  }

  async function swapPage(destination, options) {
    const pushHistory = Boolean(options && options.pushHistory);
    if (isNavigating) return;
    isNavigating = true;

    const leaveWait = prefersReducedMotion() ? 0 : 180;
    if (preloader) {
      clearTimeout(preloaderTimer);
      stopSlideshow();
      preloader.hidden = false;
      preloader.classList.remove("is-done", "is-animating");
      void preloader.offsetWidth;
      preloader.classList.add("is-leaving");
    }

    try {
      const [response] = await Promise.all([
        fetch(destination, { credentials: "same-origin" }),
        new Promise((resolve) => setTimeout(resolve, leaveWait))
      ]);
      if (!response.ok) throw new Error("HTTP " + response.status);
      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      if (!doc || !doc.body) throw new Error("Invalid HTML");

      if (pushHistory && history.pushState) {
        history.pushState({ url: destination }, "", destination);
      }

      document.title = doc.title;
      const keepCollapsed = document.body.classList.contains("has-spotify-collapsed");
      document.body.className = doc.body.className;
      if (keepCollapsed) {
        document.body.classList.add("has-spotify-collapsed");
      }

      const dock = document.getElementById("spotify-dock");
      Array.from(document.body.children).forEach((child) => {
        if (child === preloader || child === dock || child.tagName === "SCRIPT") return;
        child.remove();
      });

      const fragment = document.createDocumentFragment();
      Array.from(doc.body.children).forEach((child) => {
        if (child.id === "preloader" || child.tagName === "SCRIPT") return;
        fragment.appendChild(document.importNode(child, true));
      });

      if (dock && dock.parentNode === document.body) {
        document.body.insertBefore(fragment, dock);
      } else {
        document.body.appendChild(fragment);
      }

      activeSlideIndex = 0;
      slideshowPaused = false;
      window.scrollTo({ top: 0, behavior: "auto" });
      updateYear();
      initHome({ spaTransition: true });
      initWorkGrid();
    } catch (_) {
      try {
        sessionStorage.setItem(TRANSITION_FLAG, "1");
      } catch (__) {}
      window.location.href = destination;
    } finally {
      isNavigating = false;
    }
  }

  function initPageTransitions() {
    if (history.replaceState) {
      history.replaceState({ url: window.location.href }, "", window.location.href);
    }

    document.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target.closest("a[href]");
      if (!isInternalPageLink(anchor)) return;

      event.preventDefault();
      const destination = anchor.href;

      // Use persistent SPA swap over HTTP(S) so Spotify playback continues uninterrupted
      if (window.location.protocol !== "file:" && window.fetch && window.DOMParser) {
        swapPage(destination, { pushHistory: true });
        return;
      }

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

    window.addEventListener("popstate", () => {
      if (window.location.protocol !== "file:" && window.fetch && window.DOMParser) {
        swapPage(window.location.href, { pushHistory: false });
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

  let globalHomeListenersBound = false;
  function initHome(options) {
    const slides = getSlides();
    const toggleSlideshowBtn = document.getElementById("toggle-slideshow");
    const replayBtn = document.getElementById("replay-intro");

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

    replayBtn?.addEventListener("click", () => {
      if (window.location.hash === "#landing" && history.replaceState) {
        history.replaceState({ url: window.location.pathname }, "", window.location.pathname);
      }
      startPreloader({ quick: false });
    });

    if (!globalHomeListenersBound) {
      globalHomeListenersBound = true;
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          stopSlideshow();
        } else if (!preloader || preloader.classList.contains("is-done")) {
          startSlideshow();
        }
      });
      preloader?.addEventListener("click", finishPreloader);
    }

    if (!preloader) return;

    const spaTransition = Boolean(options && options.spaTransition);
    const fromTransition = spaTransition || consumeTransitionFlag();
    const isSubpage = document.body.classList.contains("page-sub");

    // Full 3s intro on direct home visit; brisk 1.15s animation on page transfers
    if (isSubpage || fromTransition || window.location.hash === "#landing") {
      startPreloader({ quick: true });
    } else {
      startPreloader({ quick: false });
    }
  }

  function initWorkGrid() {
    const workGrid = document.getElementById("work-grid");
    if (!workGrid) return;

    const workSentinel = document.getElementById("work-sentinel");
    const workMoreWrap = document.getElementById("work-more-wrap");
    const loadMoreBtn = document.getElementById("load-more-cubes");
    const filterStatus = document.getElementById("work-filter-status");
    const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));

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

  updateYear();
  initSpotifyPlayer();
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
