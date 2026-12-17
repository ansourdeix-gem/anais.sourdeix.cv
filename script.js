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

  /* ---------- Photos : affiche l'image si le fichier existe, sinon "Photo à venir" ---------- */
  const photoCache = {};
  const ph = (name, label = "") => `<div class="ph" data-src="images/${name}.jpg" data-soon="${t("ui.photoSoon")}" aria-label="${label}"></div>`;
  function loadPhotos() {
    $$(".ph[data-src]").forEach((el) => {
      const src = el.dataset.src;
      const apply = () => { el.style.backgroundImage = `url("${src}")`; el.classList.add("loaded"); };
      if (photoCache[src] === true) return apply();
      if (photoCache[src] === false) return;
      const img = new Image();
      img.onload = () => { photoCache[src] = true; apply(); };
      img.onerror = () => { photoCache[src] = false; };
      img.src = src;
    });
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
      return `<div class="interest reveal" style="--d:${i * 0.1}s"><span class="ic">${it.icon}</span><h3>${h}</h3><p>${p}</p></div>`;
    }).join("");

    $("#chips").innerHTML = pick(CHIPS).map((c) => `<span>${c}</span>`).join("");

    $("#explore-grid").innerHTML = EXPLORE.map((e, i) => {
      const [h, p] = pick(e);
      return `<a href="#${e.view}" class="explore-card reveal ${e.view === "pourquoi" ? "why" : ""}" style="--d:${(i % 2) * 0.12}s">
        <span class="num">${e.num}</span><div><h3>${h}</h3><p>${p}</p></div><span class="arrow">→</span></a>`;
    }).join("");

    $$(".timeline").forEach((tl) => {
      tl.innerHTML = SECTIONS[tl.dataset.section].map((item) => {
        const title = pick(item.title);
        const projects = item.projects ? `<div class="projects">${item.projects.map((p) => {
          const [h, d] = pick(p);
          return `<div class="project"><span class="tag">✦ ${t("ui.project")}</span><h4>${h}</h4><p>${d}</p>${ph(p.photo, h)}</div>`;
        }).join("")}</div>` : "";
        const n = Math.min(item.photos.length, 3);
        const gallery = n ? `<div class="gallery n${n}">${item.photos.slice(0, 3).map((f) => ph(f, title)).join("")}</div>` : "";
        return `<article class="tl-item reveal ${item.highlight ? "highlight" : ""}">
          <span class="tl-dot"></span>
          <div class="tl-date">${pick(item.date)}</div>
          <div class="tl-card"><p class="tl-org">${item.org}</p><h3>${title}</h3><p>${pick(item.text)}</p>${projects}${gallery}</div>
        </article>`;
      }).join("");
    });

    $("#lang-grid").innerHTML = pick(LANGUAGES).map(([n, d, w]) => `<div class="lang-item"><h3>${n}</h3><p>${d}</p><div class="bar"><i style="--w:${w / 100}"></i></div></div>`).join("");
    $("#skills").innerHTML = pick(SKILLS).map(([h, list]) => `<div><h3>${h}</h3><ul>${list.map((s) => `<li>${s}</li>`).join("")}</ul></div>`).join("");

    $("#stats").innerHTML = STATS.map((s, i) => `<div class="stat reveal" style="--d:${i * 0.1}s"><div class="n" data-to="${s.value}" data-suffix="${s.suffix}">0</div><p>${pick(s)}</p></div>`).join("");
    $("#reasons").innerHTML = pick(REASONS).map(([h, p]) => `<div class="reason reveal"><h3>${h}</h3><p>${p}</p></div>`).join("");

    updateNext();
    loadPhotos();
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
  document.addEventListener("mouseover", (e) => cursor.classList.toggle("big", !!e.target.closest("a, button, .ph.loaded")));
  (function loop() { cx += (mx - cx) * 0.18; cy += (my - cy) * 0.18; cursor.style.left = cx + "px"; cursor.style.top = cy + "px"; requestAnimationFrame(loop); })();

  /* ---------- Menu mobile & visionneuse ---------- */
  $("#burger").addEventListener("click", () => document.body.classList.toggle("menu-open"));
  const lb = $("#lightbox");
  document.addEventListener("click", (e) => {
    const p = e.target.closest(".ph.loaded");
    if (p) { $("img", lb).src = p.dataset.src; lb.classList.add("open"); }
  });
  lb.addEventListener("click", () => lb.classList.remove("open"));
  document.addEventListener("keydown", (e) => e.key === "Escape" && lb.classList.remove("open"));

  /* ---------- Démarrage ---------- */
  split($(".hero-title"));
  const start = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "accueil";
  current = start;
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
