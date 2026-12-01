(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. Вход: строки заголовка выезжают из-под линии */
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { document.body.classList.add("is-in"); });
  });

  /* Мобильное меню */
  var nav = document.getElementById("nav");
  var burger = document.querySelector(".burger");
  var scrim = document.querySelector(".scrim");
  if (nav && burger && scrim) {
    var setOpen = function (on) {
      nav.classList.toggle("open", on);
      document.body.classList.toggle("nav-open", on);
      burger.setAttribute("aria-expanded", on ? "true" : "false");
      if (on) { scrim.hidden = false; requestAnimationFrame(function () { scrim.classList.add("on"); }); nav.querySelector("a").focus(); }
      else { scrim.classList.remove("on"); setTimeout(function () { scrim.hidden = true; }, 140); }
    };
    burger.addEventListener("click", function () { setOpen(true); });
    nav.querySelector(".nav-close").addEventListener("click", function () { setOpen(false); burger.focus(); });
    scrim.addEventListener("click", function () { setOpen(false); });
    nav.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { setOpen(false); }); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { setOpen(false); burger.focus(); }
    });
  }

  /* 2. Вертел: угол привязан к прокрутке до блока «Меню» */
  var spit = document.getElementById("spit-meat");
  var target = document.getElementById("menu");
  if (spit && target) {
    var PERIOD = 120;      // ширина одного «оборота» текстуры в единицах SVG
    var TURNS = 1.5;       // сколько оборотов до блока «Меню»
    var ticking = false;
    var update = function () {
      ticking = false;
      var end = target.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.25;
      var p = end > 0 ? Math.min(1, Math.max(0, window.scrollY / end)) : 1;
      var shift = reduce ? 0 : -(p * TURNS * PERIOD) % PERIOD;
      spit.setAttribute("transform", "translate(" + shift.toFixed(2) + " 0)");
      var deg = document.getElementById("spit-deg");
      if (deg) deg.textContent = Math.round(p * TURNS * 360) + "°";
    };
    var onScroll = function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  /* 3. Карточки меню: по одной, шаг 60 мс */
  var groups = document.querySelectorAll(".cards");
  groups.forEach(function (g) {
    g.querySelectorAll(".card").forEach(function (c, i) { c.style.setProperty("--i", i); });
  });
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.2 });
    groups.forEach(function (g) { io.observe(g); });
  } else {
    groups.forEach(function (g) { g.classList.add("is-in"); });
  }

  /* Предзаказ: проверка и переход без данных в адресе */
  var form = document.getElementById("preorder");
  if (form) {
    form.querySelector("button[type=submit]").disabled = false;
    var qty = form.querySelector("#qty");
    form.querySelectorAll("[data-step]").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = parseInt(qty.value, 10) || 1;
        qty.value = Math.min(10, Math.max(1, v + parseInt(b.dataset.step, 10)));
      });
    });

    var setErr = function (name, msg) {
      var f = form.querySelector('[data-field="' + name + '"]');
      f.classList.toggle("bad", !!msg);
      f.querySelector(".err").textContent = msg || "";
      return !msg;
    };

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var d = new FormData(form);
      var ok = true;
      ok = setErr("what", d.get("what") ? "" : "Выберите, что заказать") && ok;
      var q = Number(d.get("qty"));
      ok = setErr("qty", Number.isInteger(q) && q >= 1 && q <= 10 ? "" : "От 1 до 10") && ok;
      ok = setErr("time", d.get("time") ? "" : "Укажите время") && ok;
      ok = setErr("name", String(d.get("name") || "").trim() ? "" : "Как к вам обращаться?") && ok;
      var digits = String(d.get("phone") || "").replace(/\D/g, "");
      ok = setErr("phone", digits.length >= 10 ? "" : "Нужно не меньше 10 цифр") && ok;
      if (!ok) {
        var first = form.querySelector(".bad input, .bad select");
        if (first) first.focus();
        return;
      }
      try {
        sessionStorage.setItem("predzakaz", JSON.stringify({
          what: d.get("what"), qty: q, time: d.get("time"), name: String(d.get("name")).trim()
        }));
      } catch (e) { /* хранилище недоступно: страница «принято» покажет общий текст */ }
      window.location.href = "prinyato.html";
    });
  }

  /* Страница «принято»: короткая сводка из sessionStorage */
  var sum = document.getElementById("summary");
  if (sum) {
    try {
      var s = JSON.parse(sessionStorage.getItem("predzakaz") || "null");
      if (s) {
        var labels = { food: "Блюда", drinks: "Напитки", other: "Другое" };
        sum.textContent = s.name + ", ждём вас к " + s.time + ". " + (labels[s.what] || "") + ": " + s.qty + " шт.";
      }
    } catch (e) { /* нет данных: остаётся общий текст */ }
  }
})();
