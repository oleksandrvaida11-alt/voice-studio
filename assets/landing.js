/* Лендинг і сторінки документів: налаштування бренду й реквізитів, меню, плеєр прев'ю, калькулятор пакетів, відео, анімації. */
(function () {
  "use strict";

  // ── Єдине місце налаштувань сайту ─────────────────────────────────
  // bot і brand беруться з voices/config.js (генерує build.py з .env); тут — запасні значення.
  var APP = window.APP || {};
  // сторінки в підпапках (/api/) ставлять <html data-root="../">, щоб шляхи до каталогу й прев'ю працювали
  var ROOT = document.documentElement.getAttribute("data-root") || "";
  var SITE = {
    bot: APP.bot || "vocara_ai_bot",   // юзернейм бота без @
    brand: APP.brand || "VOCARA",       // назва бренду
    support: APP.support || "",         // юзернейм менеджера без @ (порожньо — підтримка через бота)
    bonus: 3000,                        // вітальний бонус, config.py → WELCOME_BONUS
    charsPerMin: 900,                   // config.py → CHARS_PER_MIN
    audio: ROOT + "voices/audio/",      // прев'ю голосів: <код>.mp3
    // Реквізити продавця для сторінок документів і футера. Порожнє поле не показується.
    legal: {
      name: "",      // «ФОП Прізвище Ім'я По батькові»
      taxId: "",     // РНОКПП / ЄДРПОУ
      address: "",   // адреса реєстрації
      email: "",     // пошта для звернень
      phone: ""      // телефон
    }
  };
  window.SITE = SITE;

  var doc = document.documentElement;
  doc.classList.add("js");
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var nf = new Intl.NumberFormat("uk-UA");

  // ── бренд і посилання ─────────────────────────────────────────────
  var tg = "https://t.me/" + SITE.bot;
  $$("[data-tg]").forEach(function (a) { a.href = tg; });
  $$("[data-support]").forEach(function (a) { a.href = SITE.support ? "https://t.me/" + SITE.support : tg; });
  $$("[data-brand]").forEach(function (el) { el.textContent = SITE.brand; });
  $$("[data-bonus]").forEach(function (el) { el.textContent = nf.format(SITE.bonus); });
  $$("[data-bot]").forEach(function (el) { el.textContent = SITE.bot; });
  // реквізити: порожні рядки ховаємо; якщо реквізитів немає зовсім — показуємо запасний текст
  var legalAny = false;
  $$("[data-legal]").forEach(function (el) {
    var v = SITE.legal[el.dataset.legal] || "";
    var row = el.closest("[data-legal-row]") || el;
    if (v) { el.textContent = v; legalAny = true; } else { row.hidden = true; }
  });
  $$("[data-legal-empty]").forEach(function (el) { el.hidden = legalAny; });
  $$("[data-legal-line]").forEach(function (el) {
    var l = SITE.legal, parts = [l.name, l.taxId ? "РНОКПП " + l.taxId : ""].filter(Boolean);
    el.textContent = parts.length ? " " + parts.join(" · ") : "";
  });
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  if (SITE.brand !== "VOCARA") {
    document.title = document.title.replace(/VOCARA/g, SITE.brand);
    $$('meta[property^="og:"], meta[name="description"]').forEach(function (m) { m.content = m.content.replace(/VOCARA/g, SITE.brand); });
  }

  // ── шапка й меню ──────────────────────────────────────────────────
  var hdr = document.querySelector(".hdr");
  var nav = document.getElementById("nav");
  var burger = document.querySelector(".burger");
  function onScroll() { hdr.classList.toggle("is-scrolled", window.scrollY > 8); }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  function setMenu(open) {
    nav.classList.toggle("is-open", open);
    hdr.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Закрити меню" : "Відкрити меню");
  }
  burger.addEventListener("click", function () { setMenu(burger.getAttribute("aria-expanded") !== "true"); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && burger.getAttribute("aria-expanded") === "true") { setMenu(false); burger.focus(); }
  });
  window.matchMedia("(min-width: 961px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  // ── плеєр прев'ю (один на сторінку) ───────────────────────────────
  var audio = new Audio();
  audio.preload = "none";
  var current = null;
  function host(btn) { return btn.closest(".demo, .voice") || btn; }
  function mark(btn, on) {
    $$('[data-play="' + btn.dataset.play + '"]').forEach(function (b) {
      b.classList.toggle("is-playing", on);
      host(b).classList.toggle("is-playing", on);
      var label = b.getAttribute("aria-label") || "";
      b.setAttribute("aria-label", on ? label.replace("Прослухати", "Пауза") : label.replace("Пауза", "Прослухати"));
      b.setAttribute("aria-pressed", String(on));
    });
  }
  function stop() { if (current) { mark(current, false); current = null; } }
  audio.addEventListener("ended", stop);
  audio.addEventListener("pause", stop);
  audio.addEventListener("error", function () {
    if (!current) return;
    var code = current.dataset.play;
    stop();
    $$('[data-play="' + code + '"]').forEach(function (b) { b.disabled = true; b.title = "Прев'ю ще готується"; });
  });
  $$("[data-play]").forEach(function (btn) {
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", function () {
      var same = current && current.dataset.play === btn.dataset.play;
      if (same && !audio.paused) { audio.pause(); return; }
      if (current) { audio.pause(); }
      var src = SITE.audio + btn.dataset.play + ".mp3";
      if (!same) audio.src = src;
      current = btn;
      mark(btn, true);
      var p = audio.play();
      if (p && p.catch) p.catch(function () { /* помилку обробить подія error */ });
    });
  });

  // ── калькулятор пакетів ───────────────────────────────────────────
  function fmtHours(min) {
    if (min < 60) return Math.round(min) + " хв";
    var h = min / 60;
    return nf.format(h < 10 ? Math.round(h * 10) / 10 : Math.round(h)) + " год";
  }
  function money(v) { return "$" + v.toFixed(2).replace(".", ","); }
  function renderPacks(rate) {
    $$(".pack").forEach(function (p) {
      var cr = +p.dataset.credits, usd = +p.dataset.usd;
      var chars = cr / rate;
      p.querySelector("[data-hours]").innerHTML = "≈ <b>" + fmtHours(chars / SITE.charsPerMin) + "</b> озвучки";
      p.querySelector("[data-permil]").innerHTML = "<b>" + money(usd / chars * 1e6) + "</b> за 1 млн символів";
    });
  }
  var seg = $$(".seg [data-rate]");
  seg.forEach(function (b, i) {
    b.addEventListener("click", function () {
      seg.forEach(function (x) { x.setAttribute("aria-checked", String(x === b)); x.tabIndex = x === b ? 0 : -1; });
      renderPacks(+b.dataset.rate);
    });
    b.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      var n = seg[(i + (e.key === "ArrowRight" ? 1 : seg.length - 1)) % seg.length];
      n.click(); n.focus(); e.preventDefault();
    });
    b.tabIndex = i === 0 ? 0 : -1;
  });
  renderPacks(1);

  // ── стрічка мов: дубль для безшовного циклу ──────────────────────
  $$(".langs__track").forEach(function (track) {
    $$("li", track).forEach(function (li) {
      var c = li.cloneNode(true); c.setAttribute("aria-hidden", "true"); track.appendChild(c);
    });
  });

  // ── рух: прогрес, підсвітка за курсором, магніт, паралакс, відлік ──
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var raf = window.requestAnimationFrame.bind(window);

  // смужка прогресу прокрутки
  var bar = document.querySelector(".progress");
  function onProgress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.setProperty("--p", max > 0 ? Math.min(window.scrollY / max, 1).toFixed(4) : 0);
  }
  if (!reduce) { onProgress(); window.addEventListener("scroll", function () { raf(onProgress); }, { passive: true }); }

  // .glow: рамка й хромові об'єкти за курсором (--mx/--my у px, --rx/--ry від 0 до 1)
  if (fine) {
    document.addEventListener("pointermove", function (e) {
      var g = e.target.closest && e.target.closest(".glow");
      if (!g) return;
      var r = g.getBoundingClientRect();
      g.style.setProperty("--mx", (e.clientX - r.left) + "px");
      g.style.setProperty("--my", (e.clientY - r.top) + "px");
      g.style.setProperty("--rx", ((e.clientX - r.left) / r.width).toFixed(3));
      g.style.setProperty("--ry", ((e.clientY - r.top) / r.height).toFixed(3));
    }, { passive: true });
  }

  // магнітні CTA: тягнуться до курсора, пружно повертаються
  if (fine && !reduce) {
    var magnets = $$("[data-magnet]");
    window.addEventListener("pointermove", function (e) {
      raf(function () {
        magnets.forEach(function (el) {
          var r = el.getBoundingClientRect();
          var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
          var near = Math.abs(dx) < r.width / 2 + 60 && Math.abs(dy) < r.height / 2 + 60;
          if (near) {
            el.classList.add("is-near");
            el.style.setProperty("--tx", (dx * 0.18).toFixed(1) + "px");
            el.style.setProperty("--ty", (dy * 0.28).toFixed(1) + "px");
          } else if (el.classList.contains("is-near")) {
            el.classList.remove("is-near");
            el.style.setProperty("--tx", "0px");
            el.style.setProperty("--ty", "0px");
          }
        });
      });
    }, { passive: true });
  }

  // паралакс хвилі в hero
  var art = document.querySelector("[data-parallax]");
  var hero = document.querySelector(".hero");
  if (art && hero && fine && !reduce) {
    hero.addEventListener("pointermove", function (e) {
      art.style.setProperty("--px", ((e.clientX / window.innerWidth - 0.5) * -24).toFixed(1) + "px");
      art.style.setProperty("--py", ((e.clientY / window.innerHeight - 0.5) * -14).toFixed(1) + "px");
    }, { passive: true });
    hero.addEventListener("pointerleave", function () {
      art.style.setProperty("--px", "0px");
      art.style.setProperty("--py", "0px");
    });
  }

  // відео: грає без звуку, лише коли його видно; кнопка ставить на паузу
  $$(".cinema").forEach(function (box) {
    var v = box.querySelector("video"), btn = box.querySelector(".cinema__btn");
    if (!v || !btn) return;
    var userPaused = reduce;
    function sync() {
      var on = !v.paused;
      box.classList.toggle("is-playing", on);
      btn.setAttribute("aria-pressed", String(on));
      btn.setAttribute("aria-label", on ? "Поставити відео на паузу" : "Відтворити відео");
    }
    function play() { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    v.addEventListener("play", sync);
    v.addEventListener("pause", sync);
    btn.addEventListener("click", function () {
      if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); }
    });
    v.addEventListener("click", function () { btn.click(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { if (!userPaused) play(); } else { v.pause(); }
      }, { threshold: 0.45 }).observe(box);
    }
  });

  // активний пункт меню під час прокрутки
  var links = $$('.nav > a[href^="#"]');
  if (links.length && "IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.setAttribute("aria-current", String(a.getAttribute("href") === "#" + en.target.id)); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main section[id]").forEach(function (sec) { spy.observe(sec); });
  }

  // відлік цифр у hero
  function countUp(el) {
    var to = +el.dataset.count, t0 = 0, dur = 1400;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min((t - t0) / dur, 1);
      el.textContent = nf.format(Math.round(to * (1 - Math.pow(1 - k, 4))));
      if (k < 1) raf(step);
    }
    el.textContent = "0";
    raf(step);
  }
  if (!reduce) $$("[data-count]").forEach(function (el) { setTimeout(function () { countUp(el); }, 450); });

  // ── живі цифри й імена з каталогу: stats і імена голосів беремо з voices/voices.json
  // (бібліотека росте, тож числа в HTML не вписуємо; там — нейтральний запасний текст).
  function plural(n, forms) {
    var f = forms.split("|"), a = n % 10, b = n % 100;
    return f[a === 1 && b !== 11 ? 0 : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 1 : 2];
  }
  if (document.querySelector("[data-stat], [data-vname]")) {
    fetch(ROOT + "voices/voices.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d) return;
      var st = d.stats || {};
      $$("[data-stat]").forEach(function (el) {
        var n = +st[el.dataset.stat];
        if (!n) return;
        if (el.hasAttribute("data-num")) {
          el.dataset.count = n;
          if (reduce || el.getBoundingClientRect().top > window.innerHeight) el.textContent = nf.format(n); else countUp(el);
        } else el.textContent = nf.format(n) + " " + plural(n, el.dataset.forms);
      });
      $$("[data-stat-word]").forEach(function (el) {
        var n = +st[el.dataset.statWord];
        if (n) el.textContent = plural(n, el.dataset.forms);
      });
      var byCode = {};
      (d.voices || []).forEach(function (v) { byCode[v.c] = v; });
      $$("[data-vname]").forEach(function (el) {
        var v = byCode[el.dataset.vname];
        if (v && v.n) el.textContent = v.n;
      });
      $$("[data-vlabel]").forEach(function (btn) {
        var v = byCode[btn.dataset.play];
        if (v && v.n) btn.setAttribute("aria-label", btn.dataset.vlabel + v.n);
      });
    }).catch(function () {});
  }

  // ── каруселі на телефоні: під кожним .swipe — крапки; картки в каруселі показуємо одразу
  var mqSwipe = window.matchMedia("(max-width: 640px)");
  $$(".swipe").forEach(function (box) {
    var dots = document.createElement("div");
    dots.className = "dots";
    dots.setAttribute("aria-hidden", "true");
    box.parentNode.insertBefore(dots, box.nextSibling);
    var stops = [];
    function mark() {
      if (!stops.length) return;
      var left = box.getBoundingClientRect().left, best = 0, d = Infinity;
      stops.forEach(function (el, i) {
        var x = Math.abs(el.getBoundingClientRect().left - left - parseFloat(getComputedStyle(box).paddingLeft));
        if (x < d) { d = x; best = i; }
      });
      if (box.scrollLeft + box.clientWidth >= box.scrollWidth - 4) best = stops.length - 1;
      Array.prototype.forEach.call(dots.children, function (dt, i) { dt.classList.toggle("on", i === best); });
    }
    function build() {
      dots.textContent = "";
      stops = [];
      if (!mqSwipe.matches) return;
      var seen = {};
      Array.prototype.forEach.call(box.children, function (el) {
        if (!el.offsetWidth) return;
        el.classList.add("in");
        var x = Math.round(el.getBoundingClientRect().left + box.scrollLeft);
        if (!seen[x]) { seen[x] = 1; stops.push(el); }
      });
      stops.forEach(function (el) {
        var dt = document.createElement("span");
        dt.addEventListener("click", function () {
          box.scrollTo({ left: el.getBoundingClientRect().left - box.getBoundingClientRect().left + box.scrollLeft - parseFloat(getComputedStyle(box).paddingLeft), behavior: "smooth" });
        });
        dots.appendChild(dt);
      });
      mark();
    }
    box.addEventListener("scroll", function () { raf(mark); }, { passive: true });
    mqSwipe.addEventListener("change", build);
    window.addEventListener("resize", build);
    build();
  });

  // ── поява при прокрутці: спільний motion.css (.reveal → .in, стаґер через --i)
  var items = $$(".reveal");
  if (reduce || !("IntersectionObserver" in window)) { items.forEach(function (el) { el.classList.add("in"); }); return; }
  items.forEach(function (el) {
    var sib = el.parentElement ? $$(":scope > .reveal", el.parentElement) : [];
    el.style.setProperty("--i", Math.min(Math.max(sib.indexOf(el), 0), 8));
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  var vh = window.innerHeight;
  items.forEach(function (el) {
    // після появи знімаємо анімацію, щоб transform наведення плавно переходив
    el.addEventListener("animationend", function (e) { if (e.target === el && e.animationName === "rv") el.classList.add("done"); });
    if (el.getBoundingClientRect().top < vh) el.classList.add("in"); else io.observe(el);
  });
})();
