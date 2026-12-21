// The line under /life/'s headline. It steps through a few sentences (the <p>'s
// data-lines, split on "|"), each one pulled out of the black hole the way the
// headline's words are, then rests on the sentence the page's HTML already
// holds. That sentence is also all that no-JS and reduced-motion visitors ever
// see. One pass, not a loop: nothing keeps moving once it has said its piece.
//
// life-intro.js fires "life:hero-in" when the words first appear; the first
// swap waits for it, so nothing changes behind the black screen.
(function () {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var line = document.querySelector(".life-line");
  var slot = line && line.querySelector(".life-line-text");
  var said = line && line.getAttribute("data-lines");
  if (!slot || !said) return;

  var lines = said.split("|");
  var rest = slot.innerHTML; // the resting sentence, already split into .hw spans
  var HOLD_FIRST = 2600; // ms the first sentence stays before the first swap
  var HOLD = 1500; // ms every later sentence stays
  var OUT = 750; // ms for the old words to leave: their 0.45s plus the stagger

  // Same markup as _includes/hero-words.html.
  function words(text) {
    return text
      .split(" ")
      .map(function (w, n) {
        return '<span class="hw" style="--i:' + n + '">' + w + "</span>";
      })
      .join(" ");
  }
  console.assert(
    words("a b") === '<span class="hw" style="--i:0">a</span> <span class="hw" style="--i:1">b</span>',
    "life-line: words() no longer matches hero-words.html"
  );

  // An unseen copy of the resting sentence, the longest one, in the same grid cell: the box
  // keeps its size at any width or font, so the cue below never moves as sentences swap.
  var ghost = slot.cloneNode(true);
  ghost.className = "life-line-ghost";
  ghost.setAttribute("aria-hidden", "true");
  line.appendChild(ghost);

  // Screen readers get the resting sentence once; the moving copy is decoration.
  var sr = document.createElement("span");
  sr.className = "sr-only";
  sr.textContent = slot.textContent.trim().replace(/\s+/g, " ");
  line.insertBefore(sr, slot);
  slot.setAttribute("aria-hidden", "true");
  slot.innerHTML = words(lines.shift()); // the reveal shows this first, not the resting sentence

  // Words nearest the black hole (the right end) leave first.
  function swapTo(html, then) {
    var els = slot.querySelectorAll(".hw");
    Array.prototype.forEach.call(els, function (el, n) {
      el.style.setProperty("--o", els.length - 1 - n);
      el.classList.add("is-out");
    });
    setTimeout(function () {
      slot.innerHTML = html;
      if (then) then();
    }, OUT);
  }

  function step() {
    line.style.setProperty("--base", "0ms"); // the reveal's extra delay was for the first showing only
    if (!lines.length) {
      swapTo(rest);
      return;
    }
    swapTo(words(lines.shift()), function () {
      setTimeout(step, HOLD);
    });
  }

  document.addEventListener(
    "life:hero-in",
    function () {
      setTimeout(step, HOLD_FIRST);
    },
    { once: true }
  );
})();
