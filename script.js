/* Fonctionnement du site : langues, onglets, animations. Les textes sont dans content.js */
(() => {
  const VIEWS = ["accueil", "academique", "associatif", "professionnel", "pourquoi"];
  const NAV_KEYS = { accueil: "nav.home", academique: "nav.academic", associatif: "nav.assoc", professionnel: "nav.pro", pourquoi: "nav.why" };
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const pick = (obj) => obj[lang] ?? obj.fr;

  let lang = localStorage.getItem("lang") || (["en", "es"].includes((navigator.language || "").slice(0, 2)) ? navigator.language.slice(0, 2) : "fr");
  let current = null;
  const t = (k) => TEXT[lang][k] ?? TEXT.fr[k] ?? k;

  /* ---------- Titres animés lettre par lettre ---------- */
  function split(el) {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((word) => {
            if (!word) return;
            if (/^\s+$/.test(word)) { frag.append(" "); return; }
            const w = document.createElement("span"); w.className = "w";
            [...word].forEach((c) => { const ch = document.createElement("span"); ch.className = "ch"; ch.textContent = c; ch.style.setProperty("--i", i++); w.append(ch); });
            frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
      });
    };
    walk(el);
  }
  function playSplits(scope) {
    $$(".split", scope).forEach((el) => { el.classList.remove("go"); void el.offsetWidth; el.classList.add("go"); });
  }

  /* ---------- Photos & vidéos façon polaroid ---------- */
  let polaIndex = 0;
  function pola(file, orient) {
    const k = polaIndex++, r = (((k * 47) % 9) - 4) * 0.9, y = ((k * 31) % 4) * 8;
    const style = `--r:${r.toFixed(1)}deg;--y:${y}px;--k:${k % 6}`;
    const src = `images/${file}`;
    const ar = MEDIA_RATIO[file] ? `aspect-ratio:${MEDIA_RATIO[file]}` : "";
    if (file.endsWith(".mp4")) {
      return `<figure class="pola ${orient} is-video" style="${style}" data-video="${src}">
        <video src="${src}" muted loop playsinline preload="metadata" style="${ar}"></video>
        <figcaption>▶ ${t("ui.video")}</figcaption></figure>`;
    }
    return `<figure class="pola ${orient}" style="${style}" data-img="${src}"><img src="${src}" alt="" loading="lazy" style="${ar}"></figure>`;
  }
  function polaGroup(media, strip, scatter) {
    if (!media || !media.length) return "";
    const inner = media.map(([f, o]) => pola(f, o)).join("");
    return strip
      ? `<div class="pola-strip">${inner}</div><p class="swipe-hint">${t("ui.swipe")}</p>`
      : `<div class="pola-wrap ${scatter ? "scatter" : ""}">${inner}</div>`;
  }
  // Les vidéos ne tournent que lorsqu'elles sont visibles à l'écran
  const vio = new IntersectionObserver((entries) => entries.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting) v.play().catch(() => {}); else v.pause();
  }), { threshold: 0.3 });

  /* Points clés (liste) et compétences (étiquettes) */
  function keyPoints(points, label) {
    if (!points) return "";
    return `<div class="keypoints"><p class="kp-label">${t(label)}</p><ul>${pick(points).map((x) => `<li>${x}</li>`).join("")}</ul></div>`;
  }
  function skillTags(skills) {
    if (!skills) return "";
    return `<div class="skill-tags">${pick(skills).map((x) => `<span>${x}</span>`).join("")}</div>`;
  }
  /* ---------- Construction du contenu dans la langue choisie ---------- */
  function render() {
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
    $$(".page-title.split").forEach(split);
    $$(".lang-switch button").forEach((b) => b.classList.toggle("active", b.dataset.lang === lang));

    const tp = $(".badge textPath"); tp.textContent = t("badge"); tp.setAttribute("textLength", "488"); tp.setAttribute("lengthAdjust", "spacing");

    const words = t("marquee").split("|");
    const once = words.map((w) => `<span>${w}</span><span class="dot">✦</span>`).join("");
    $("#marquee").innerHTML = once + once + once + once;

    $("#interests").innerHTML = INTERESTS.map((it, i) => {
      const [h, p] = pick(it);
      return `<div class="interest reveal" style="--d:${i * 0.1}s"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${ICONS[it.icon]}</svg></span><h3>${h}</h3><p>${p}</p></div>`;
    }).join("");

    $("#chips").innerHTML = pick(CHIPS).map((c) => `<span>${c}</span>`).join("");

    $("#explore-grid").innerHTML = EXPLORE.map((e, i) => {
      const [h, p] = pick(e);
      return `<a href="#${e.view}" class="explore-card reveal ${e.view === "pourquoi" ? "why" : ""}" style="--d:${(i % 2) * 0.12}s">
        <span class="num">${e.num}</span><div><h3>${h}</h3><p>${p}</p></div><span class="arrow">→</span></a>`;
    }).join("");

    polaIndex = 0;
    $$(".timeline").forEach((tl) => {
      tl.innerHTML = SECTIONS[tl.dataset.section].map((item) => {
        const title = pick(item.title);
        const logos = item.logos ? `<div class="tl-logos">${item.logos.map((l) => `<img src="images/${l.src}" alt="" class="${l.dark ? "dark" : ""}" style="height:${l.h}px">`).join("")}</div>` : "";
        const projects = item.projects ? `<div class="projects">${item.projects.map((p, i) => {
          const [h, d] = pick(p);
          return `<div class="project ${p.strip ? "wide" : ""}">
            <div class="project-text"><span class="tag"><b>${String(i + 1).padStart(2, "0")}</b> ${t("ui.project")}</span><h4>${h}</h4><p>${d}</p>${keyPoints(p.points, "ui.keypoints")}${skillTags(p.skills)}</div>
            <div class="project-media">${polaGroup(p.media, p.strip)}</div></div>`;
        }).join("")}</div>` : "";
        return `<article class="tl-item reveal ${item.highlight ? "highlight" : ""}">
          <span class="tl-dot"></span>
          <div class="tl-date">${pick(item.date)}</div>
          <div class="tl-card"><div class="tl-head"><p class="tl-org">${item.org}</p>${logos}</div><h3>${title}</h3><p>${pick(item.text)}</p>${keyPoints(item.points, "ui.missions")}${skillTags(item.skills)}${polaGroup(item.media, false, item.scatter)}${projects}</div>
        </article>`;
      }).join("");
    });
    $$(".pola video").forEach((v) => vio.observe(v));

    $("#lang-grid").innerHTML = pick(LANGUAGES).map(([n, d, w]) => `<div class="lang-item"><h3>${n}</h3><p>${d}</p><div class="bar"><i style="--w:${w / 100}"></i></div></div>`).join("");
    $("#skills").innerHTML = pick(SKILLS).map(([h, list]) => `<div><h3>${h}</h3><ul>${list.map((s) => `<li>${s}</li>`).join("")}</ul></div>`).join("");

    $("#stats").innerHTML = STATS.map((s, i) => `<div class="stat reveal" style="--d:${i * 0.1}s"><div class="n" data-to="${s.value}" data-suffix="${s.suffix}">0</div><p>${pick(s)}</p></div>`).join("");
    const rs = pick(REASONS);
    $("#reasons").innerHTML = rs.map(([h, p], i) => `<div class="reason reveal ${i === rs.length - 1 ? "featured" : ""}"><h3>${h}</h3><p>${p}</p></div>`).join("");

    updateNext();
    observe();
    bindCards();
  }

  /* ---------- Apparitions au défilement & compteurs ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("visible");
      $$(".n[data-to]", e.target).concat(e.target.matches(".n[data-to]") ? [e.target] : []).forEach(count);
      io.unobserve(e.target);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -60px 0px" });
  function observe() { $$(".reveal:not(.visible), .panel:not(.visible)").forEach((el) => io.observe(el)); }
  function count(el) {
    const to = +el.dataset.to, suf = el.dataset.suffix || "", start = performance.now(), dur = 1800;
    const step = (now) => {
      const p = Math.min((now - start) / dur, 1), eased = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(to * eased) + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- Onglets ---------- */
  function activate(view) {
    current = view;
    document.body.dataset.view = view;
    $$(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${view}`));
    $$(".main-nav a").forEach((a) => a.classList.toggle("active", a.dataset.view === view));
    window.scrollTo({ top: 0, behavior: "instant" });
    const scope = $(`#view-${view}`);
    $$(".reveal, .panel", scope).forEach((el) => el.classList.remove("visible"));
    playSplits(scope);
    updateNext();
    observe();
  }
  function go(view) {
    document.body.classList.remove("menu-open");
    if (view === current) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    const curtain = $("#curtain");
    $("#curtain-label").textContent = t(NAV_KEYS[view]);
    curtain.className = "in";
    setTimeout(() => {
      activate(view);
      curtain.className = "out";
      setTimeout(() => (curtain.className = ""), 650);
    }, 750);
  }
  function updateNext() {
    if (!current) return;
    const i = VIEWS.indexOf(current), link = $("#next-link");
    if (current === "accueil") { link.style.display = "none"; return; }
    link.style.display = "";
    const next = current === "pourquoi" ? "accueil" : VIEWS[i + 1];
    link.href = `#${next}`;
    link.innerHTML = `<small>${current === "pourquoi" ? t("ui.backHome") : t("ui.next")}</small><span>${t(NAV_KEYS[next])} →</span>`;
  }

  window.addEventListener("hashchange", () => {
    const h = location.hash.slice(1);
    if (VIEWS.includes(h)) go(h);
  });

  // Liens internes (#explore, #contact) : défilement doux sans changer d'onglet
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-scroll]");
    if (!a) return;
    e.preventDefault();
    $(a.getAttribute("href")).scrollIntoView({ behavior: "smooth" });
  });

  /* ---------- Langues ---------- */
  $$(".lang-switch button").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.lang === lang) return;
    lang = b.dataset.lang;
    localStorage.setItem("lang", lang);
    const main = $("main"); main.classList.remove("fade"); void main.offsetWidth; main.classList.add("fade");
    render();
    playSplits($(`#view-${current}`));
  }));

  /* ---------- Cartes : remplissage qui suit la souris + légère inclinaison ---------- */
  function bindCards() {
    $$(".explore-card").forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const r = card.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        card.style.setProperty("--mx", `${x}px`); card.style.setProperty("--my", `${y}px`);
        card.style.transform = `perspective(900px) rotateX(${(y / r.height - 0.5) * -5}deg) rotateY(${(x / r.width - 0.5) * 5}deg)`;
      });
      card.addEventListener("mouseenter", (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - r.left}px`); card.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
      card.addEventListener("mouseleave", () => (card.style.transform = ""));
    });
  }

  /* ---------- Défilement : en-tête + ligne de la frise qui se dessine ---------- */
  function onScroll() {
    $(".site-header").classList.toggle("scrolled", window.scrollY > 30);
    const tl = current && $(`#view-${current} .timeline`);
    if (tl) {
      const r = tl.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (window.innerHeight * 0.65 - r.top) / r.height));
      tl.style.setProperty("--progress", p);
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Curseur ---------- */
  const cursor = $("#cursor");
  let mx = 0, my = 0, cx = 0, cy = 0;
  window.addEventListener("mousemove", (e) => { mx = e.clientX; my = e.clientY; });
  document.addEventListener("mouseover", (e) => cursor.classList.toggle("big", !!e.target.closest("a, button, .pola")));
  (function loop() { cx += (mx - cx) * 0.18; cy += (my - cy) * 0.18; cursor.style.left = cx + "px"; cursor.style.top = cy + "px"; requestAnimationFrame(loop); })();

  /* ---------- Menu mobile & visionneuse ---------- */
  $("#burger").addEventListener("click", () => document.body.classList.toggle("menu-open"));
  const lb = $("#lightbox");
  const closeLb = () => { lb.classList.toggle("open", false); const v = $("video", lb); if (v) v.pause(); };
  document.addEventListener("click", (e) => {
    const p = e.target.closest(".pola");
    if (!p) return;
    const media = $(".lb-media", lb);
    media.innerHTML = p.dataset.video
      ? `<video src="${p.dataset.video}" controls autoplay playsinline></video>`
      : `<img src="${p.dataset.img}" alt="">`;
    lb.classList.add("open");
  });
  lb.addEventListener("click", (e) => { if (!e.target.closest("video")) closeLb(); });
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeLb());

  /* ---------- Démarrage ---------- */
  split($(".hero-title"));
  const start = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "accueil";
  current = start;
  document.body.dataset.view = start;
  render();
  $(`#view-${start}`).classList.add("active");
  $$(".main-nav a").forEach((a) => a.classList.toggle("active", a.dataset.view === start));
  updateNext();
  document.body.classList.add("loading");
  setTimeout(() => {
    $("#loader").classList.add("done");
    document.body.classList.remove("loading");
    playSplits($(`#view-${start}`));
    observe();
  }, 1500);
})();
