/* Landing page script – vanilla JS, no dependencies, no tracking. */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  document.addEventListener("DOMContentLoaded", function () {
    setYear();
    initFadeIn();
    initForms();
    initCalculator();
    initSyncDemo();
  });

  /* ---------- Example stock sync (SyncShelf hero table) ---------- */
  function initSyncDemo() {
    var box = document.querySelector("[data-sync-demo]");
    if (!box) return;
    var button = box.querySelector("[data-sync-button]");
    var status = box.querySelector("#compare-status");
    var rows = box.querySelectorAll("tbody tr");
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var synced = false;
    var busy = false;
    var original = [];

    for (var i = 0; i < rows.length; i++) {
      original.push({
        cls: rows[i].className,
        store: rows[i].querySelector("[data-store]").textContent,
        state: rows[i].querySelector("[data-state]").textContent
      });
    }
    var beforeText = status.textContent;

    function sync() {
      if (busy || synced) return;
      busy = true;
      button.disabled = true;
      status.textContent = "Syncing example…";
      var step = reduce ? 0 : 450;
      var changed = 0;
      for (var i = 0; i < rows.length; i++) {
        (function (row, delay) {
          setTimeout(function () {
            var store = row.querySelector("[data-store]");
            if (store.textContent !== row.getAttribute("data-feed")) changed++;
            store.textContent = row.getAttribute("data-feed");
            row.querySelector("[data-state]").textContent = "synced";
            row.className = "row-synced";
          }, delay);
        })(rows[i], step * (i + 1));
      }
      setTimeout(function () {
        synced = true;
        busy = false;
        button.disabled = false;
        button.textContent = "Reset example";
        status.textContent = "After sync: all four rows match the supplier. " + changed + " quantities changed.";
      }, step * (rows.length + 1));
    }

    function reset() {
      for (var i = 0; i < rows.length; i++) {
        rows[i].className = original[i].cls;
        rows[i].querySelector("[data-store]").textContent = original[i].store;
        rows[i].querySelector("[data-state]").textContent = original[i].state;
      }
      synced = false;
      button.textContent = "Run example sync";
      status.textContent = beforeText;
    }

    button.addEventListener("click", function () { if (synced) reset(); else sync(); });

    // Run once on its own when the table is in view (not with reduced motion).
    if (!reduce && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          io.disconnect();
          setTimeout(sync, 1400);
        }
      }, { threshold: 0.6 });
      io.observe(box);
    }
  }

  /* ---------- Footer year ---------- */
  function setYear() {
    var els = document.querySelectorAll("[data-year]");
    for (var i = 0; i < els.length; i++) els[i].textContent = String(new Date().getFullYear());
  }

  /* ---------- Scroll fade-in (respects prefers-reduced-motion) ---------- */
  function initFadeIn() {
    var items = document.querySelectorAll(".fade-in");
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) {
      for (var i = 0; i < items.length; i++) items[i].classList.add("is-visible");
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    for (var j = 0; j < items.length; j++) io.observe(items[j]);
  }

  /* ---------- Forms → Formspree via fetch (no page reload) ---------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function initForms() {
    var forms = document.querySelectorAll("form[data-ajax-form]");
    for (var i = 0; i < forms.length; i++) bindForm(forms[i]);
  }

  function bindForm(form) {
    var status = form.querySelector(".form-status");
    var button = form.querySelector('button[type="submit"]');
    var buttonLabel = button ? button.textContent : "";

    var sending = false;
    var lastSent = 0;
    var COOLDOWN_MS = 8000; // blocks double-clicks and rapid repeat submits

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sending) return;
      if (Date.now() - lastSent < COOLDOWN_MS) {
        setStatus(status, "error", "Thanks, we already received that. Please wait a moment before sending again.");
        return;
      }
      setStatus(status, "", "");

      if (!validate(form)) return;

      // Only ever post to a Formspree form URL – never to anything else.
      var endpoint = form.getAttribute("action") || "";
      if (!/^https:\/\/formspree\.io\/f\/[A-Za-z0-9]+$/.test(endpoint)) {
        setStatus(status, "error", "This form isn't connected yet. Please try again later.");
        if (window.console) console.warn("Form endpoint not configured – replace FORMSPREE_ENDPOINT_HERE with your Formspree URL.");
        return;
      }

      sending = true;
      if (button) { button.disabled = true; button.textContent = "Sending…"; }

      fetch(endpoint, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" }
      })
        .then(function (res) {
          if (res.ok) {
            lastSent = Date.now();
            form.reset();
            setStatus(status, "success", form.getAttribute("data-success") || "Thanks! You're on the list. We'll be in touch by email.");
            return;
          }
          return res.json().then(function (data) {
            // Server text is only ever shown via textContent (never as HTML).
            var msg = data && data.errors && data.errors.length
              ? data.errors.map(function (er) { return String(er.message || ""); }).join(" ").slice(0, 300)
              : "Something went wrong. Please try again.";
            setStatus(status, "error", msg);
          }, function () {
            setStatus(status, "error", "Something went wrong. Please try again.");
          });
        })
        .catch(function () {
          setStatus(status, "error", "Network error. Please check your connection and try again.");
        })
        .then(function () {
          sending = false;
          if (button) { button.disabled = false; button.textContent = buttonLabel; }
        });
    });

    // Clear field errors while typing
    form.addEventListener("input", function (e) {
      var t = e.target;
      if (t && t.getAttribute("aria-invalid") === "true") showFieldError(t, "");
    });
  }

  function validate(form) {
    var ok = true;
    var firstBad = null;
    var fields = form.querySelectorAll("input:not([type=hidden]):not([name=_gotcha]), textarea, select");
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      var v = (f.value || "").trim();
      var msg = "";
      if (f.required && !v) {
        msg = f.type === "email" ? "Please enter your email address." : "This field is required.";
      } else if (f.type === "email" && v && !EMAIL_RE.test(v)) {
        msg = "Please enter a valid email address, e.g. name@company.com.";
      } else if (f.maxLength > 0 && v.length > f.maxLength) {
        msg = "Please keep this under " + f.maxLength + " characters.";
      }
      showFieldError(f, msg);
      if (msg) { ok = false; if (!firstBad) firstBad = f; }
    }
    if (firstBad) firstBad.focus();
    return ok;
  }

  function showFieldError(field, msg) {
    var id = field.id && document.getElementById(field.id + "-error");
    if (msg) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
    if (id) id.textContent = msg;
  }

  function setStatus(el, type, msg) {
    if (!el) return;
    el.classList.remove("is-success", "is-error");
    if (type) el.classList.add("is-" + type);
    el.textContent = msg;
  }

  /* ---------- Revenue-loss calculator (only if present) ---------- */
  function initCalculator() {
    var form = document.getElementById("calc-form");
    if (!form) return;

    var mrr = document.getElementById("mrr");
    var fail = document.getElementById("fail-rate");
    var rec = document.getElementById("recovery-rate");
    var outRisk = document.getElementById("out-risk");
    var outRec = document.getElementById("out-recovered");
    var err = document.getElementById("calc-error");

    var fmt = (window.Intl && Intl.NumberFormat)
      ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })
      : { format: function (n) { return "$" + Math.round(n); } };

    function read(input, max) {
      var raw = String(input.value).trim();
      if (raw === "") return { ok: false };
      var n = Number(raw);
      if (!isFinite(n) || n < 0 || (max != null && n > max)) return { ok: false };
      return { ok: true, value: n };
    }

    function update() {
      var a = read(mrr, null);
      var b = read(fail, 100);
      var c = read(rec, 100);
      mark(mrr, a.ok); mark(fail, b.ok); mark(rec, c.ok);

      if (!a.ok || !b.ok || !c.ok) {
        var msgs = [];
        if (!a.ok) msgs.push("MRR must be a number of 0 or more.");
        if (!b.ok || !c.ok) msgs.push("Rates must be between 0 and 100%.");
        err.textContent = msgs.join(" ");
        outRisk.textContent = "–";
        outRec.textContent = "–";
        return;
      }
      err.textContent = "";
      var risk = a.value * (b.value / 100);
      var recovered = risk * (c.value / 100);
      outRisk.textContent = fmt.format(risk);
      outRec.textContent = fmt.format(recovered);
    }

    function mark(input, ok) {
      if (ok) input.removeAttribute("aria-invalid");
      else input.setAttribute("aria-invalid", "true");
    }

    form.addEventListener("input", update);
    form.addEventListener("submit", function (e) { e.preventDefault(); update(); });
    update();
  }
})();
