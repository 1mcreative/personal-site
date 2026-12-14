// Component Lab orchestration — copy buttons, stock/ours tabs, lazy-loading
// each demo's real script only once its card is actually on screen, and a
// generic "Replay" control that works uniformly across every demo (canvas,
// WebGL, or pure CSS/DOM) without needing per-effect reset logic.
//
// Deliberately does NOT load hero.js anywhere on this page: hero.js wires a
// page-wide wheel/touch listener that navigates to /resume/, which would
// hijack scrolling this whole documentation page. Every demo that needs a
// piece of hero.js's behavior (blob parallax, spotlight cursor-tracking)
// gets a tiny, safe, scoped-to-its-own-card reimplementation instead — see
// initBlobParallax/initSpotlight below.
(function () {
  "use strict";

  function flash(btn, text, ms) {
    var original = btn.textContent;
    btn.textContent = text;
    btn.classList.add("lab-copy-btn-done");
    setTimeout(function () {
      btn.textContent = original;
      btn.classList.remove("lab-copy-btn-done");
    }, ms || 1400);
  }

  function copyText(btn, text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { flash(btn, "Copied!"); },
        function () { flash(btn, "Couldn't copy"); }
      );
    } else {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        flash(btn, "Copied!");
      } catch (e) {
        flash(btn, "Couldn't copy");
      }
      document.body.removeChild(ta);
    }
  }

  // ---- Copy buttons ---------------------------------------------------
  function initCopyButtons() {
    document.querySelectorAll("[data-copy-target]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var src = document.getElementById(btn.getAttribute("data-copy-target"));
        if (!src) return;
        copyText(btn, src.textContent.replace(/^\n/, "").replace(/\s+$/, "\n"));
      });
    });

    document.querySelectorAll("[data-copy-url]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var url = btn.getAttribute("data-copy-url");
        var original = btn.textContent;
        btn.textContent = "Fetching…";
        fetch(url)
          .then(function (r) { return r.text(); })
          .then(function (text) {
            btn.textContent = original;
            copyText(btn, text);
          })
          .catch(function () {
            btn.textContent = original;
            flash(btn, "Couldn't fetch");
          });
      });
    });
  }

  // ---- Stock / Ours tabs ------------------------------------------------
  // Each tabbed card's own .lab-card is the group boundary — there's no
  // separate .lab-tabs wrapper around the nav + panels in the markup, and
  // a card is already a safe, unambiguous scope since .lab-tab-btn/
  // .lab-tab-panel only ever appear inside a card that actually uses them.
  function initTabs() {
    document.querySelectorAll(".lab-card").forEach(function (group) {
      var buttons = group.querySelectorAll(".lab-tab-btn");
      var panels = group.querySelectorAll(".lab-tab-panel");
      if (!buttons.length) return;
      buttons.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var target = btn.getAttribute("data-tab");
          buttons.forEach(function (b) {
            b.classList.toggle("lab-tab-btn-active", b === btn);
          });
          panels.forEach(function (p) {
            p.hidden = p.getAttribute("data-tab-panel") !== target;
          });
        });
      });
    });
  }

  // ---- Lazy-load each demo's real script only once it's on screen -----
  var loadedScripts = {};

  // data-lazy-src may list several scripts, space-separated (the Album demo
  // needs both the coverflow and the lightbox); async=false keeps them
  // executing in the listed order even though they're inserted dynamically.
  function loadDemoScript(stage) {
    var src = stage.getAttribute("data-lazy-src");
    if (!src) return;
    src.split(/\s+/).forEach(function (one) {
      if (!one) return;
      var s = document.createElement("script");
      s.src = one;
      s.async = false;
      stage.appendChild(s);
    });
  }

  function initLazyDemos() {
    var stages = document.querySelectorAll("[data-lazy-src]");
    if (!("IntersectionObserver" in window)) {
      stages.forEach(loadDemoScript);
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var stage = entry.target;
          var id = stage.getAttribute("data-demo-id");
          if (loadedScripts[id]) return;
          loadedScripts[id] = true;
          loadDemoScript(stage);
        });
      },
      { threshold: 0.2 }
    );
    stages.forEach(function (stage) { io.observe(stage); });
  }

  // ---- Replay: restore a demo's original markup, then re-run its script -
  function initReplay() {
    document.querySelectorAll("[data-replay]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-replay");
        var demo = document.querySelector('[data-demo-id="' + id + '"]');
        var tpl = document.querySelector('[data-demo-template="' + id + '"]');
        if (!demo) return;
        if (tpl) {
          // The template and the Replay button live inside the demo too, so
          // put them back after the reset, or Replay only ever works once.
          var controls = demo.querySelector(":scope > .lab-demo-controls");
          demo.innerHTML = tpl.innerHTML;
          demo.insertBefore(tpl, demo.firstChild);
          if (controls) demo.appendChild(controls);
        }
        loadedScripts[id] = true;
        loadDemoScript(demo);
      });
    });
  }

  // ---- Tiny, scoped reimplementations of hero.js bits used in demos -----
  // Each is a handful of lines and only ever touches its own card, so none
  // of hero.js's page-wide navigation logic needs to load here at all.
  function initBlobParallax() {
    document.querySelectorAll("[data-blob-parallax]").forEach(function (host) {
      host.addEventListener("pointermove", function (e) {
        var r = host.getBoundingClientRect();
        var mx = ((e.clientX - r.left) / r.width - 0.5) * 24;
        var my = ((e.clientY - r.top) / r.height - 0.5) * 24;
        host.style.setProperty("--mx", mx.toFixed(1) + "px");
        host.style.setProperty("--my", my.toFixed(1) + "px");
      });
    });
  }

  function initSpotlight() {
    if (!window.matchMedia("(hover: hover)").matches) return;
    document.querySelectorAll("[data-spotlight]").forEach(function (el) {
      el.classList.add("spotlight-ready");
      el.addEventListener("pointermove", function (e) {
        var rect = el.getBoundingClientRect();
        el.style.setProperty("--spot-x", (e.clientX - rect.left) + "px");
        el.style.setProperty("--spot-y", (e.clientY - rect.top) + "px");
      });
    });
  }

  // ---- Card → modal: hide each card's code by default, open the real
  // demo (and, on request, the real code) in one shared bigger view -----
  // Runs after initCopyButtons/initTabs so their listeners are already
  // bound to the actual button/pre elements before this relocates them —
  // moving a DOM node keeps its listeners, so nothing needs rebinding.
  var modal, modalStage, modalTitle, modalDesc, modalNote, modalCode, modalGetCodeBtn, modalCloseBtn;
  var restoreDemo = null;
  var restoreCode = null;
  var lastFocused = null;
  var openCard = null;

  function findDemo(card) {
    var ours = card.querySelector(':scope > .lab-tab-panel[data-tab-panel="ours"]');
    return (ours || card).querySelector(':scope > .lab-demo');
  }

  function findNote(card) {
    var ours = card.querySelector(':scope > .lab-tab-panel[data-tab-panel="ours"]');
    return (ours || card).querySelector(':scope > .lab-code-note');
  }

  // Pulls everything that isn't the live demo itself — copy buttons, code
  // notes, collapsible snippets, and (for the 3 Stock/Ours cards) the tab
  // switcher and its stock-reference panel — into one hidden bucket per
  // card. The tab *switcher* is dropped rather than relocated: once its
  // "ours" panel is split from its demo (which lives in the modal stage,
  // not the code bucket), toggling back to "ours" inside the modal would
  // just show an empty shell. Simpler and correct: force the stock panel
  // permanently visible and stack it under the "ours" actions instead.
  function bucketCodeFor(card) {
    var bucket = document.createElement("div");
    bucket.className = "lab-card-code";
    bucket.hidden = true;

    var tabsNav = card.querySelector(':scope > .lab-tabs-nav');
    if (tabsNav) tabsNav.remove();

    // .lab-code-note is deliberately left out of the bucket and stays
    // visible in the card: on several cards it's not commentary on the
    // code, it's the ONLY instruction that the demo needs cursor movement,
    // dragging, or a click to show anything at all (Spotlight Text, Globe,
    // Life Wipe, ...). Hiding it behind "Get code" made those demos read
    // as broken rather than just idle.
    var ours = card.querySelector(':scope > .lab-tab-panel[data-tab-panel="ours"]');
    var oursScope = ours || card;
    oursScope
      .querySelectorAll(':scope > .lab-card-actions, :scope > .lab-code-details')
      .forEach(function (n) { bucket.appendChild(n); });

    var stock = card.querySelector(':scope > .lab-tab-panel[data-tab-panel="stock"]');
    if (stock) {
      stock.hidden = false;
      bucket.appendChild(stock);
    }

    if (bucket.childNodes.length) card.appendChild(bucket);
  }

  function initSellableCards() {
    document.querySelectorAll(".lab-card").forEach(function (card) {
      bucketCodeFor(card);
      var head = card.querySelector(".lab-card-head");
      if (!head) return;
      var demo = findDemo(card);
      // Reference-only cards (Kiddo) have neither a demo nor code to open.
      if (!demo && !card.querySelector(":scope > .lab-card-code")) return;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lab-view-btn";
      btn.textContent = demo ? "View effect" : "Get code";
      btn.addEventListener("click", function () { openLabModal(card); });
      head.appendChild(btn);
    });
  }

  function forceLoadDemo(demo) {
    if (!demo || !demo.hasAttribute("data-lazy-src")) return;
    var id = demo.getAttribute("data-demo-id");
    if (id && loadedScripts[id]) return;
    if (id) loadedScripts[id] = true;
    loadDemoScript(demo);
  }

  function openLabModal(card) {
    lastFocused = document.activeElement;
    // The card keeps its size while its demo is away, so the grid (and the
    // liquid glass behind it) holds still under the popup.
    openCard = card;
    card.style.minHeight = card.offsetHeight + "px";
    card.setAttribute("data-liquid-open", "");

    var h3 = card.querySelector(".lab-card-head h3");
    var desc = card.querySelector(".lab-card-desc");
    var note = findNote(card);
    modalTitle.textContent = h3 ? h3.textContent : "";
    modalDesc.innerHTML = desc ? desc.innerHTML : "";
    modalNote.innerHTML = note ? note.innerHTML : "";
    modalNote.hidden = !note;

    modalStage.innerHTML = "";
    modalStage.classList.remove("lab-modal-stage-dark", "lab-modal-stage-tall");
    restoreDemo = null;
    var demo = findDemo(card);
    if (demo) {
      forceLoadDemo(demo);
      restoreDemo = { node: demo, parent: demo.parentNode, next: demo.nextSibling };
      modalStage.classList.toggle("lab-modal-stage-dark", demo.classList.contains("lab-demo-dark"));
      modalStage.classList.toggle("lab-modal-stage-tall", demo.classList.contains("lab-demo-tall"));
      modalStage.appendChild(demo);
    }

    modalCode.innerHTML = "";
    restoreCode = null;
    var codeWrap = card.querySelector(':scope > .lab-card-code');
    modalGetCodeBtn.hidden = !codeWrap;
    modalGetCodeBtn.textContent = "Get code";
    if (codeWrap) {
      restoreCode = { node: codeWrap, parent: codeWrap.parentNode, next: codeWrap.nextSibling };
      codeWrap.hidden = true;
      modalCode.appendChild(codeWrap);
    }

    modal.hidden = false;
    document.body.classList.add("lab-modal-open");
    modalCloseBtn.focus();
    document.addEventListener("keydown", onModalKeydown);
  }

  function closeLabModal() {
    if (modal.hidden) return;
    // liquid-cards.js, when running, first pours the popup back into its card.
    if (window.liquidClose && window.liquidClose(openCard, finishClose)) return;
    finishClose();
  }

  function finishClose() {
    if (restoreDemo) {
      restoreDemo.parent.insertBefore(restoreDemo.node, restoreDemo.next);
      restoreDemo = null;
    }
    if (restoreCode) {
      restoreCode.node.hidden = true;
      restoreCode.parent.insertBefore(restoreCode.node, restoreCode.next);
      restoreCode = null;
    }
    modal.hidden = true;
    document.body.classList.remove("lab-modal-open");
    document.removeEventListener("keydown", onModalKeydown);
    openCard.style.minHeight = "";
    openCard.removeAttribute("data-liquid-open");
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }

  function onModalKeydown(e) {
    // A site overlay opened from a demo inside this modal (photo lightbox,
    // a game, the contact form: all .contact-modal, z-index above this one)
    // handles its own Escape and focus trap. Without this, one Escape would
    // close both and Tab would get pulled back here.
    var inOverlay = e.target && e.target.closest && e.target.closest(".contact-modal");
    if (inOverlay || document.querySelector(".contact-modal:not([hidden])")) return;
    if (e.key === "Escape") {
      closeLabModal();
      return;
    }
    if (e.key !== "Tab") return;
    var focusable = Array.prototype.filter.call(
      modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'),
      function (el) { return el.offsetParent !== null && !el.disabled; }
    );
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function initModal() {
    modal = document.getElementById("lab-modal");
    if (!modal) return;
    modalStage = document.getElementById("lab-modal-stage");
    modalTitle = document.getElementById("lab-modal-title");
    modalDesc = document.getElementById("lab-modal-desc");
    modalNote = document.getElementById("lab-modal-note");
    modalCode = document.getElementById("lab-modal-code");
    modalGetCodeBtn = document.getElementById("lab-modal-get-code");
    modalCloseBtn = modal.querySelector(".lab-modal-close");

    modal.querySelectorAll("[data-modal-close]").forEach(function (el) {
      el.addEventListener("click", closeLabModal);
    });
    modalGetCodeBtn.addEventListener("click", function () {
      var codeWrap = modalCode.querySelector(".lab-card-code");
      if (!codeWrap) return;
      codeWrap.hidden = !codeWrap.hidden;
      modalGetCodeBtn.textContent = codeWrap.hidden ? "Get code" : "Hide code";
      if (!codeWrap.hidden) codeWrap.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });

    initSellableCards();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initCopyButtons();
    initTabs();
    initLazyDemos();
    initReplay();
    initBlobParallax();
    initSpotlight();
    initModal();
  });
})();
