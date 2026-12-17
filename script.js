(() => {
  "use strict";

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));

  const root = document.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* -------------------------------------------------
     Storage helpers
     ------------------------------------------------- */
  function storageGet(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // ignore storage errors
    }
  }

  function sessionGet(key) {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function sessionSet(key, value) {
    try {
      sessionStorage.setItem(key, value);
    } catch {
      // ignore storage errors
    }
  }

  /* -------------------------------------------------
     Loader
     ------------------------------------------------- */
  const loader = $("#loader");

  function hideLoader() {
    if (!loader || loader.classList.contains("done")) return;
    loader.classList.add("done");
    sessionSet("pd-loader-seen", "1");
    window.setTimeout(() => {
      if (loader.parentNode) loader.parentNode.removeChild(loader);
    }, 700);
  }

  if (loader) {
    const seen = sessionGet("pd-loader-seen") === "1";
    if (seen) {
      loader.remove();
    } else {
      window.setTimeout(hideLoader, reduceMotion ? 400 : 1800);
      const skip = $("#skip-loader");
      if (skip) skip.addEventListener("click", hideLoader);
    }
  }

  /* -------------------------------------------------
     Theme
     ------------------------------------------------- */
  const savedTheme = storageGet("pd-theme");
  if (savedTheme === "light" || savedTheme === "dark") {
    root.dataset.theme = savedTheme;
  }

  const themeToggle = $("#theme-toggle");
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      storageSet("pd-theme", next);
    });
  }

  /* -------------------------------------------------
     Navigation: compact + mobile + active section
     ------------------------------------------------- */
  const nav = $("#nav");
  const menuToggle = $("#menu-toggle");
  const mobilePanel = $("#mobile-panel");

  function updateNavCompact() {
    if (!nav) return;
    nav.classList.toggle("compact", window.scrollY > 40);
  }

  updateNavCompact();
  window.addEventListener("scroll", updateNavCompact, { passive: true });

  if (menuToggle && nav) {
    menuToggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(open));
    });

    $$(".mobile-link").forEach((link) => {
      link.addEventListener("click", () => {
        nav.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  const navIds = ["home", "about", "research", "journey", "projects", "skills", "journal", "contact"];
  const navLinks = $$(".nav-link, .mobile-link");

  if ("IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          navLinks.forEach((link) => {
            link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );

    navIds.forEach((id) => {
      const section = document.getElementById(id);
      if (section) navObserver.observe(section);
    });
  }

  /* -------------------------------------------------
     Reading progress
     ------------------------------------------------- */
  const progressBar = $("#progress");

  function updateProgress() {
    if (!progressBar) return;
    const max = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const value = max > 0 ? (document.documentElement.scrollTop / max) * 100 : 0;
    progressBar.style.width = `${value}%`;
  }

  updateProgress();
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);

  /* -------------------------------------------------
     Reveal on scroll
     ------------------------------------------------- */
  const revealSelector = [
    ".section-title",
    ".lead",
    ".card",
    ".timeline-item",
    ".roadmap-item",
    ".hero-copy > *",
    ".hero-visual",
    ".research-visual",
    ".filter-row",
    ".journal-controls",
    ".project-card",
    ".skill-card",
  ].join(", ");

  const revealTargets = Array.from(new Set($$(revealSelector)));

  revealTargets.forEach((el, index) => {
    el.classList.add("reveal");
    if (!el.classList.contains("card")) el.classList.add("reveal-up");
    el.style.setProperty("--d", `${(index % 6) * 60}ms`);
  });

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealTargets.forEach((el) => el.classList.add("in"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.12 }
    );

    revealTargets.forEach((el) => revealObserver.observe(el));
  }

  /* -------------------------------------------------
     Count-up numbers
     ------------------------------------------------- */
  function animateCount(el) {
    const to = Number(el.dataset.to);
    const suffix = el.dataset.suffix || "";
    if (Number.isNaN(to)) return;

    if (reduceMotion) {
      el.textContent = `${to}${suffix}`;
      return;
    }

    const duration = 1200;
    let start = null;

    function step(time) {
      if (start === null) start = time;
      const progress = Math.min((time - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = `${Math.round(to * eased)}${suffix}`;
      if (progress < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }

  const countEls = $$(".count");
  if (countEls.length) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      countEls.forEach(animateCount);
    } else {
      const countObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            animateCount(entry.target);
            countObserver.unobserve(entry.target);
          });
        },
        { threshold: 0.6 }
      );

      countEls.forEach((el) => countObserver.observe(el));
    }
  }

  /* -------------------------------------------------
     Timeline / roadmap progress
     ------------------------------------------------- */
  const lineContainers = $$(".timeline, .roadmap");

  function updateLines() {
    const vh = window.innerHeight;

    lineContainers.forEach((container) => {
      const rect = container.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (vh * 0.85 - rect.top) / Math.max(rect.height, 1)));
      container.style.setProperty("--p", progress.toFixed(3));
    });
  }

  updateLines();
  window.addEventListener("scroll", updateLines, { passive: true });
  window.addEventListener("resize", updateLines);

  /* -------------------------------------------------
     Expandable cards
     ------------------------------------------------- */
  $$("[data-toggle]").forEach((button) => {
    const targetId = button.getAttribute("data-toggle");
    const target = targetId ? document.getElementById(targetId) : null;
    if (!target) return;

    button.addEventListener("click", () => {
      const isOpen = target.hidden;
      target.hidden = !isOpen;
      button.setAttribute("aria-expanded", String(isOpen));

      const label = button.querySelector(".btn-label");
      if (label) {
        const defaultLabel = button.dataset.label || "View details";
        label.textContent = isOpen ? "Show less" : defaultLabel;
      }
    });
  });

  /* -------------------------------------------------
     Project live-link validation
     -------------------------------------------------
     Detects placeholder URLs and disables the button
     with a helpful notice until a real URL is added.
     Placeholder patterns: empty, "#", "your-", "example.com",
     or "placeholder".
  */
  const PLACEHOLDER_PATTERN = /(your-|example\.com|placeholder|^-$|^#?$)/i;

  $$(".project-link").forEach((link) => {
    const href = (link.getAttribute("href") || "").trim();
    const isPlaceholder = !href || PLACEHOLDER_PATTERN.test(href);

    const container =
      link.closest(".project-body") ||
      link.closest(".project-card") ||
      link.parentElement;

    const notice = container ? container.querySelector(".project-link-notice") : null;

    if (isPlaceholder) {
      link.classList.add("unavailable");
      link.setAttribute("aria-disabled", "true");
      link.setAttribute("tabindex", "-1");
      if (notice) notice.hidden = false;

      link.addEventListener("click", (event) => {
        event.preventDefault();
        if (notice) notice.hidden = false;
      });
    } else {
      link.classList.remove("unavailable");
      link.removeAttribute("aria-disabled");
      link.removeAttribute("tabindex");
      if (notice) notice.hidden = true;
    }
  });

  /* -------------------------------------------------
     Skills filter
     ------------------------------------------------- */
  const skillChips = $$("[data-filter]");
  const skillCards = $$(".skill-card");

  if (skillChips.length && skillCards.length) {
    skillChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        skillChips.forEach((c) => {
          const active = c === chip;
          c.classList.toggle("active", active);
          c.setAttribute("aria-selected", String(active));
        });

        const filter = chip.dataset.filter;
        skillCards.forEach((card) => {
          const show = filter === "All" || card.dataset.category === filter;
          card.hidden = !show;
        });
      });
    });
  }

  /* -------------------------------------------------
     Journal search + category filter
     ------------------------------------------------- */
  const journalSearch = $("#journal-search");
  const journalChips = $$("[data-journal]");
  const articles = $$(".article-card");
  const journalEmpty = $("#journal-empty");
  let journalCategory = "All";

  function filterJournal() {
    if (!articles.length) return;

    const query = (journalSearch?.value || "").toLowerCase().trim();

    articles.forEach((article) => {
      const matchesCategory =
        journalCategory === "All" || article.dataset.category === journalCategory;
      const text = (article.dataset.text || article.textContent || "").toLowerCase();
      const matchesQuery = !query || text.includes(query);
      article.hidden = !(matchesCategory && matchesQuery);
    });

    if (journalEmpty) {
      const anyVisible = articles.some((article) => !article.hidden);
      journalEmpty.hidden = anyVisible;
    }
  }

  if (journalChips.length) {
    journalChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        journalChips.forEach((c) => {
          const active = c === chip;
          c.classList.toggle("active", active);
          c.setAttribute("aria-selected", String(active));
        });

        journalCategory = chip.dataset.journal || "All";
        filterJournal();
      });
    });
  }

  if (journalSearch) {
    journalSearch.addEventListener("input", filterJournal);
  }

  filterJournal();

  /* -------------------------------------------------
     Contact form
     ------------------------------------------------- */
  const contactForm = $("#contact-form");
  const formStatus = $("#form-status");

  if (contactForm) {
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const data = Object.fromEntries(new FormData(contactForm).entries());
      const errors = {};

      if (!String(data.name || "").trim()) {
        errors.name = "Please enter your full name.";
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email || ""))) {
        errors.email = "Please enter a valid email address.";
      }

      if (!String(data.subject || "").trim()) {
        errors.subject = "Please enter a subject.";
      }

      if (!String(data.message || "").trim()) {
        errors.message = "Please enter a message.";
      }

      ["name", "email", "subject", "message"].forEach((field) => {
        const input = contactForm.elements[field];
        const errorEl = document.getElementById(`${field}-error`);
        if (!input || !errorEl) return;

        if (errors[field]) {
          errorEl.textContent = errors[field];
          errorEl.hidden = false;
          input.setAttribute("aria-invalid", "true");
        } else {
          errorEl.textContent = "";
          errorEl.hidden = true;
          input.removeAttribute("aria-invalid");
        }
      });

      if (Object.keys(errors).length > 0) {
        if (formStatus) formStatus.textContent = "Please correct the highlighted fields.";
        return;
      }

      const subject = encodeURIComponent(String(data.subject));
      const body = encodeURIComponent(
        `Name: ${data.name}\nEmail: ${data.email}\nInstitution or organisation: ${
          data.institution || ""
        }\n\n${data.message}`
      );

      window.location.href = `mailto:darshiniramesh1617@gmail.com?subject=${subject}&body=${body}`;

      if (formStatus) {
        formStatus.textContent =
          "Your email client should open. This website does not send the message itself.";
      }
    });
  }

  /* -------------------------------------------------
     CV availability check
     ------------------------------------------------- */
  $$(".cv-btn").forEach((button) => {
    button.addEventListener("click", async (event) => {
      event.preventDefault();

      const href = button.getAttribute("href");
      if (!href) return;

      const wrap = button.closest(".cv-wrap");
      const statusEl = wrap ? wrap.querySelector(".cv-status") : null;

      if (statusEl) statusEl.textContent = "Checking CV…";

      try {
        const response = await fetch(href, { method: "HEAD" });
        const contentType = response.headers.get("content-type") || "";

        if (response.ok && contentType.includes("pdf")) {
          if (statusEl) statusEl.textContent = "";
          window.open(href, "_blank", "noopener,noreferrer");
        } else {
          if (statusEl) {
            statusEl.textContent =
              "CV not added yet. Place the PDF at assets/Priya_Dharshini_PhD_Academic_CV.pdf";
          }
        }
      } catch {
        if (statusEl) {
          statusEl.textContent =
            "CV unavailable. Place the PDF at assets/Priya_Dharshini_PhD_Academic_CV.pdf";
        }
      }
    });
  });

  /* -------------------------------------------------
     Canvas data network
     ------------------------------------------------- */
  const canvas = $("#network");

  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext("2d");

    if (ctx) {
      let width = 0;
      let height = 0;
      let dpr = 1;
      let nodes = [];
      let rafId = 0;

      const pointer = { x: 0, y: 0 };

      function resizeCanvas() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;

        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const isMobile = width < 768;
        const count = reduceMotion ? 22 : isMobile ? 30 : 72;

        nodes = Array.from({ length: count }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.18,
          vy: (Math.random() - 0.5) * 0.18,
          r: Math.random() * 1.8 + 0.8,
        }));
      }

      function drawNetwork() {
        ctx.clearRect(0, 0, width, height);

        const parallaxX = (pointer.x - width / 2) * 0.0008;
        const parallaxY = (pointer.y - height / 2) * 0.0008;

        for (let i = 0; i < nodes.length; i += 1) {
          const a = nodes[i];

          for (let j = i + 1; j < nodes.length; j += 1) {
            const b = nodes[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < 135) {
              ctx.strokeStyle = `rgba(104, 203, 231, ${0.12 * (1 - dist / 135)})`;
              ctx.lineWidth = 0.7;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }

          ctx.fillStyle = "rgba(212, 175, 115, 0.7)";
          ctx.beginPath();
          ctx.arc(a.x + parallaxX * 20, a.y + parallaxY * 20, a.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      function tick() {
        if (!document.hidden && !reduceMotion) {
          nodes.forEach((node) => {
            node.x += node.vx;
            node.y += node.vy;

            if (node.x < -20) node.x = width + 20;
            if (node.x > width + 20) node.x = -20;
            if (node.y < -20) node.y = height + 20;
            if (node.y > height + 20) node.y = -20;
          });

          drawNetwork();
          rafId = requestAnimationFrame(tick);
        } else if (reduceMotion) {
          drawNetwork();
        }
      }

      function handlePointerMove(event) {
        pointer.x = event.clientX;
        pointer.y = event.clientY;
      }

      function handleVisibility() {
        if (document.hidden) {
          cancelAnimationFrame(rafId);
        } else if (!reduceMotion) {
          rafId = requestAnimationFrame(tick);
        }
      }

      resizeCanvas();
      drawNetwork();

      if (!reduceMotion) {
        rafId = requestAnimationFrame(tick);
      }

      window.addEventListener("resize", resizeCanvas);
      window.addEventListener("pointermove", handlePointerMove, { passive: true });
      document.addEventListener("visibilitychange", handleVisibility);
    }
  }
})();