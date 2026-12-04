/* Сторінка API: вкладки прикладів, копіювання, підсвітка коду, друк у hero, активний пункт довідника.
   Бренд, бот, плеєр прев'ю, живі цифри й анімації — у landing.js (спільний із лендингом). */
(function () {
  "use strict";
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SITE = window.SITE || {};
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ── посилання «Отримати ключ»: бот відкриває меню API одразу (deep link ?start=api)
  if (SITE.bot) $$("[data-tg-api]").forEach(function (a) { a.href = "https://t.me/" + SITE.bot + "?start=api"; });

  // ── підсвітка: рядки, коментарі, числа, ключові слова, прапорці
  var KW = /\b(import|from|const|await|async|def|return|true|false|True|False|None|null|let|export|curl)\b/g;
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function hl(src, lang) {
    var out = "", re = /(#[^\n]*|\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d+(?:[.,]\d+)?\b)|(\s-{1,2}[a-zA-Z][\w-]*)/g, last = 0, m;
    while ((m = re.exec(src))) {
      // # у JSON/JS не коментар; // у sh не коментар
      if (m[1] && ((m[1][0] === "#" && (lang === "json" || lang === "js")) || (m[1][0] === "/" && lang !== "json" && lang !== "js"))) continue;
      out += esc(src.slice(last, m.index)).replace(KW, '<span class="t-k">$1</span>');
      var t = esc(m[0]);
      if (m[1]) out += '<span class="t-c">' + t + "</span>";
      else if (m[2]) out += (lang === "json" && /^\s*:/.test(src.slice(re.lastIndex)) ? '<span class="t-f">' : '<span class="t-s">') + t + "</span>";
      else if (m[3]) out += '<span class="t-n">' + t + "</span>";
      else out += '<span class="t-p">' + t + "</span>";
      last = re.lastIndex;
    }
    return out + esc(src.slice(last)).replace(KW, '<span class="t-k">$1</span>');
  }
  $$("pre[data-lang]").forEach(function (pre) {
    var code = pre.querySelector("code") || pre;
    pre.dataset.src = code.textContent;
    code.innerHTML = hl(code.textContent, pre.dataset.lang);
  });

  // ── друк у вікні hero (один раз, коли видно)
  var typed = document.querySelector("pre[data-type]");
  if (typed && !reduce) {
    var code = typed.querySelector("code"), full = code.innerHTML, plain = typed.dataset.src, done = false;
    code.textContent = "";
    var run = function () {
      if (done) return; done = true;
      var i = 0;
      (function step() {
        i = Math.min(plain.length, i + 3);
        code.innerHTML = hl(plain.slice(0, i), typed.dataset.lang) + '<span class="caret"></span>';
        if (i < plain.length) setTimeout(step, 14); else code.innerHTML = full;
      })();
    };
    setTimeout(run, 500);
  }

  // ── вкладки (вікно hero і блок агентів)
  $$("[data-tabs]").forEach(function (box) {
    var tabs = $$('[role="tab"]', box);
    tabs.forEach(function (t) {
      t.addEventListener("click", function () {
        tabs.forEach(function (x) { x.setAttribute("aria-selected", x === t ? "true" : "false"); });
        $$("[data-pane]", box).forEach(function (p) { p.hidden = p.dataset.pane !== t.dataset.tab; });
        if (typed && box.contains(typed)) typed.querySelector("code").innerHTML = hl(typed.dataset.src, typed.dataset.lang);
      });
      t.addEventListener("keydown", function (e) {
        var i = tabs.indexOf(t), n = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (n) { var nx = tabs[(i + n + tabs.length) % tabs.length]; nx.focus(); nx.click(); }
      });
    });
  });

  // ── копіювання видимого прикладу
  $$("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var box = btn.closest("[data-tabs]") || btn.parentNode;
      var pre = $$("pre[data-pane]", box).filter(function (p) { return !p.hidden; })[0] || box.querySelector("pre");
      var txt = pre.dataset.src || pre.textContent, lbl = btn.querySelector("span");
      var ok = function () { btn.classList.add("is-done"); lbl.textContent = (SITE.t || {}).copied || "Скопійовано"; setTimeout(function () { btn.classList.remove("is-done"); lbl.textContent = (SITE.t || {}).copy || "Копіювати"; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(ok, function () {}); else {
        var ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); ok(); } catch (e) {} ta.remove();
      }
    });
  });

  // ── довідник: підсвічуємо розділ, який зараз на екрані
  var links = $$(".ref__nav a"), eps = $$(".ep[id]"), tick = false;
  function markNav() {
    tick = false;
    var line = window.innerHeight * 0.3, cur = null;
    eps.forEach(function (s) { if (s.getBoundingClientRect().top <= line) cur = s.id; });
    links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + cur); });
  }
  if (links.length) {
    window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(markNav); } }, { passive: true });
    markNav();
  }
})();
