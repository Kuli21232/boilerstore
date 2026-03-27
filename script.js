(() => {
  const root = document.documentElement;
  root.classList.add("js");

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const smoothBehavior = prefersReduced ? "auto" : "smooth";

  const revealItems = Array.from(document.querySelectorAll("[data-reveal]"));

  if (revealItems.length) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      },
      {
        threshold: 0.18,
        rootMargin: "0px 0px -8% 0px",
      },
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  }

  const setupLazyLoading = () => {
    const lazyElements = Array.from(document.querySelectorAll("[data-src]"));
    if (!lazyElements.length) return;

    const loadLazy = (element) => {
      if (!(element instanceof HTMLElement)) return;
      if (element.dataset.loaded === "true") return;
      const src = element.dataset.src;
      if (!src) return;

      if (element.tagName === "IMG") {
        element.setAttribute("src", src);
      } else if (element.tagName === "VIDEO") {
        element.setAttribute("src", src);
        element.load();
        if (element.autoplay) {
          const playPromise = element.play();
          if (playPromise && typeof playPromise.catch === "function") {
            playPromise.catch(() => {});
          }
        }
      } else {
        element.setAttribute("src", src);
      }

      element.dataset.loaded = "true";
      element.removeAttribute("data-src");
    };

    const rootMargin = "200px 200px";
    const observer =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            (entries, obs) => {
              entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                loadLazy(entry.target);
                obs.unobserve(entry.target);
              });
            },
            { rootMargin, threshold: 0.01 },
          )
        : null;

    lazyElements.forEach((element) => {
      if (!observer) {
        loadLazy(element);
        return;
      }
      const rect = element.getBoundingClientRect();
      const isNearViewport =
        rect.top <= window.innerHeight + 200 &&
        rect.bottom >= -200 &&
        rect.left <= window.innerWidth + 200 &&
        rect.right >= -200;

      if (isNearViewport) {
        loadLazy(element);
      } else {
        observer.observe(element);
      }
    });
  };

  const navToggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".main-nav");

  if (nav && navToggle) {
    const navLinks = Array.from(nav.querySelectorAll("a"));

    const closeNav = () => {
      nav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.classList.remove("is-active");
    };

    navToggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
      navToggle.classList.toggle("is-active", isOpen);
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        if (window.matchMedia("(max-width: 980px)").matches) {
          closeNav();
        }
      });
    });

    document.addEventListener("click", (event) => {
      if (!nav.classList.contains("is-open")) return;
      const target = event.target;
      if (target instanceof Node && !nav.contains(target) && !navToggle.contains(target)) {
        closeNav();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeNav();
        navToggle.focus();
      }
    });
  }

  const placeholder =
    "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

  const mediaFolders = {
    products: "сайт",
    photos: "фото",
    videos: "видео",
  };

  const prettifyName = (file) => {
    const name = file.replace(/\.[^/.]+$/, "");
    return name.replace(/[_-]+/g, " ").trim();
  };

  const buildSlides = (slider, items, kind) => {
    const track = slider.querySelector(".slider-track");
    if (!track) return;
    track.innerHTML = "";

    items.forEach((file, index) => {
      const figure = document.createElement("figure");
      figure.className = "slide-card";

      const media = document.createElement("div");
      media.className = "slide-media";

      if (kind === "video") {
        const video = document.createElement("video");
        video.setAttribute("data-src", file);
        video.setAttribute("preload", "none");
        video.setAttribute("controls", "");
        video.setAttribute("playsinline", "");
        media.append(video);
      } else {
        const img = document.createElement("img");
        img.setAttribute("src", placeholder);
        img.setAttribute("data-src", file);
        img.setAttribute("loading", "lazy");
        img.setAttribute("decoding", "async");
        img.setAttribute("alt", `Фото ${index + 1}`);
        media.append(img);
      }

      const caption = document.createElement("figcaption");
      caption.textContent = kind === "video" ? `Видео ${prettifyName(file)}` : prettifyName(file);

      figure.append(media, caption);
      track.append(figure);
    });
  };

  const getEmbeddedMedia = () => {
    const node = document.getElementById("media-data");
    if (!node) return null;
    try {
      return JSON.parse(node.textContent || "");
    } catch {
      return null;
    }
  };

  const hydrateSliders = async () => {
    const sliders = Array.from(document.querySelectorAll("[data-slider]"));
    if (!sliders.length) return;

    let media = null;
    try {
      const response = await fetch("media.json?v=2", { cache: "no-store" });
      if (response.ok) {
        media = await response.json();
      }
    } catch {
      media = null;
    }

    if (!media) {
      media = getEmbeddedMedia();
    }

    if (!media) return;

    sliders.forEach((slider) => {
      const source = slider.dataset.source;
      if (!source || !media[source]) return;
      const folder = mediaFolders[source];
      if (!folder) return;
      const kind = slider.dataset.kind === "video" ? "video" : "image";
      const items = media[source].map((file) => `source/${folder}/${encodeURIComponent(file)}`);
      buildSlides(slider, items, kind);
    });
  };

  const setupSlider = (slider) => {
    const viewport = slider.querySelector(".slider-viewport");
    const track = slider.querySelector(".slider-track");
    if (!viewport || !track) return;

    const slides = Array.from(track.children).filter((child) => child.nodeType === 1);
    if (!slides.length) return;

    const prevButton = slider.querySelector("[data-prev]");
    const nextButton = slider.querySelector("[data-next]");
    const progress = slider.querySelector(".slider-progress span");
    const counter = slider.querySelector(".slider-count");

    if (slides.length <= 1) {
      slider.classList.add("is-static");
    }

    let positions = [];

    const updatePositions = () => {
      const viewportRect = viewport.getBoundingClientRect();
      positions = slides.map((slide) => {
        const rect = slide.getBoundingClientRect();
        return rect.left - viewportRect.left + viewport.scrollLeft;
      });
    };

    const getCurrentIndex = () => {
      if (!positions.length) return 0;
      const current = viewport.scrollLeft;
      let closestIndex = 0;
      let minDiff = Infinity;
      positions.forEach((pos, index) => {
        const diff = Math.abs(current - pos);
        if (diff < minDiff) {
          minDiff = diff;
          closestIndex = index;
        }
      });
      return closestIndex;
    };

    const scrollToIndex = (index) => {
      if (!positions.length) return;
      const count = positions.length;
      const targetIndex = ((index % count) + count) % count;
      viewport.scrollTo({
        left: positions[targetIndex],
        behavior: smoothBehavior,
      });
    };

    const update = () => {
      const maxScroll = viewport.scrollWidth - viewport.clientWidth;
      const ratio = maxScroll > 0 ? viewport.scrollLeft / maxScroll : 0;
      if (progress) {
        progress.style.transform = `scaleX(${ratio})`;
      }
      if (counter) {
        const safeIndex = getCurrentIndex();
        counter.textContent = `${String(safeIndex + 1).padStart(2, "0")} / ${String(
          slides.length,
        ).padStart(2, "0")}`;
      }
    };

    const move = (direction) => {
      const currentIndex = getCurrentIndex();
      scrollToIndex(currentIndex + direction);
    };

    if (prevButton) {
      prevButton.addEventListener("click", () => move(-1));
    }

    if (nextButton) {
      nextButton.addEventListener("click", () => move(1));
    }

    const onScroll = () => window.requestAnimationFrame(update);
    viewport.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => {
      updatePositions();
      update();
    });
    updatePositions();
    update();

    const autoplayDelay = Number.parseInt(slider.dataset.autoplay || "0", 10);
    let autoplayTimer = null;

    const stopAutoplay = () => {
      if (autoplayTimer) {
        clearInterval(autoplayTimer);
        autoplayTimer = null;
      }
    };

    const startAutoplay = () => {
      if (!autoplayDelay || slides.length <= 1) return;
      stopAutoplay();
      autoplayTimer = window.setInterval(() => {
        move(1);
      }, autoplayDelay);
    };

    if (autoplayDelay && slides.length > 1) {
      startAutoplay();
      slider.addEventListener("mouseenter", stopAutoplay);
      slider.addEventListener("mouseleave", startAutoplay);
      slider.addEventListener("focusin", stopAutoplay);
      slider.addEventListener("focusout", startAutoplay);
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          stopAutoplay();
        } else {
          startAutoplay();
        }
      });
    }
  };

  const initSliders = async () => {
    await hydrateSliders();
    const sliders = Array.from(document.querySelectorAll("[data-slider]"));
    sliders.forEach((slider) => setupSlider(slider));
    setupLazyLoading();
  };

  initSliders();

  const setupPdfLogos = () => {
    if (!window.pdfjsLib) return;
    const pdfjsLib = window.pdfjsLib;
    pdfjsLib.GlobalWorkerOptions.workerSrc = "vendor/pdfjs/pdf.worker.min.js";

    const canvases = Array.from(document.querySelectorAll("[data-pdf]"));
    if (!canvases.length) return;

    const renderCanvas = async (canvas) => {
      const pdfUrl = canvas.dataset.pdf;
      if (!pdfUrl) return;
      try {
        const loadingTask = pdfjsLib.getDocument(pdfUrl);
        const pdf = await loadingTask.promise;
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale: 1 });
        const parent = canvas.parentElement || canvas;
        const targetWidth = parent.clientWidth || 160;
        const targetHeight = parent.clientHeight || 80;
        const dpr = window.devicePixelRatio || 1;
        const scale = Math.min(targetWidth / viewport.width, targetHeight / viewport.height) * dpr;
        const scaledViewport = page.getViewport({ scale });

        canvas.width = scaledViewport.width;
        canvas.height = scaledViewport.height;
        canvas.style.width = `${scaledViewport.width / dpr}px`;
        canvas.style.height = `${scaledViewport.height / dpr}px`;

        const context = canvas.getContext("2d", { alpha: true });
        if (!context) return;
        context.clearRect(0, 0, scaledViewport.width, scaledViewport.height);

        await page.render({
          canvasContext: context,
          viewport: scaledViewport,
        }).promise;

        if (parent instanceof HTMLElement) {
          parent.classList.add("is-rendered");
        }
      } catch (error) {
        console.warn("PDF render failed", error);
      }
    };

    const renderAll = () => {
      canvases.forEach((canvas) => {
        renderCanvas(canvas);
      });
    };

    renderAll();

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      if (resizeTimer) {
        window.clearTimeout(resizeTimer);
      }
      resizeTimer = window.setTimeout(renderAll, 200);
    });
  };

  setupPdfLogos();
})();

