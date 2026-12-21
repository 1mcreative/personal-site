---
layout: lab
title: "Component Lab"
description: "Every visual element from bhaveshnakum.com: live previews and plug-and-play code, including the ones that got cut."
image:
  path: /assets/img/og-image-v2.png
  width: 1200
  height: 627
  alt: "Bhavesh Nakum, Senior Backend & Data Engineer"
permalink: /lab/
---

<section class="lab-intro">
  <h1>Component Lab</h1>
  <p>
    Every effect this site has used while I built it: the ones still live, the ones I tried and cut, and (where I still have it) the original reference component each was adapted from. Take whatever's useful, with two exceptions: Kiddo, the little guide that wanders around every page, and Emotion to Emoji, the camera demo on my résumé. Both are my own work and aren't open source. Their cards below say what they're built on and how to reach me if you'd like something similar.
  </p>
  <p>
    Click into a card to see the effect full-size, then hit <strong>Get code</strong> for the real thing: not a paraphrase, the exact file this site runs (or used to).
  </p>
</section>

<section class="lab-section">
  <div class="lab-section-head">
    <h2>Foundations</h2>
    <p>Colors, type, and spacing: the tokens every other component here reads from.</p>
  </div>
  <div class="lab-grid" data-liquid=".lab-card" data-liquid-popup="#lab-modal">

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Color tokens</h3>
      </div>
      <p class="lab-card-desc">Two fixed palettes, one per side of the site: every component reads <code>--bg</code>/<code>--text</code>/<code>--muted</code>/<code>--accent</code> rather than hardcoding colors, so the same button or hint reads correctly on either theme.</p>
      <div class="lab-demo" style="display:block; padding: 1rem;">
        <div class="lab-foundation-swatch"><div class="lab-swatch" style="background:#ffffff"></div><div class="lab-foundation-label">The Grind (light)<code>--bg: #ffffff</code></div></div>
        <div class="lab-foundation-swatch"><div class="lab-swatch" style="background:#14171c"></div><div class="lab-foundation-label">&nbsp;<code>--text: #14171c</code></div></div>
        <div class="lab-foundation-swatch"><div class="lab-swatch" style="background:#5b6572"></div><div class="lab-foundation-label">&nbsp;<code>--muted: #5b6572</code></div></div>
        <div class="lab-foundation-swatch"><div class="lab-swatch" style="background:#1d4ed8"></div><div class="lab-foundation-label">&nbsp;<code>--accent: #1d4ed8</code></div></div>
        <div class="lab-foundation-swatch"><div class="lab-swatch" style="background:#0f1419"></div><div class="lab-foundation-label">The Chaos (dark)<code>--bg: #0f1419</code></div></div>
        <div class="lab-foundation-swatch"><div class="lab-swatch" style="background:#e8eef7"></div><div class="lab-foundation-label">&nbsp;<code>--text: #e8eef7</code></div></div>
        <div class="lab-foundation-swatch"><div class="lab-swatch" style="background:#9aa8b8"></div><div class="lab-foundation-label">&nbsp;<code>--muted: #9aa8b8</code></div></div>
        <div class="lab-foundation-swatch"><div class="lab-swatch" style="background:#6ec1ff"></div><div class="lab-foundation-label">&nbsp;<code>--accent: #6ec1ff</code></div></div>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-colors">Copy CSS</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-colors"><code>/* Light theme */
.theme-light {
  --bg: #ffffff;
  --text: #14171c;
  --muted: #5b6572;
  --accent: #1d4ed8;
}

/* Dark theme */
.theme-dark {
  --bg: #0f1419;
  --text: #e8eef7;
  --muted: #9aa8b8;
  --accent: #6ec1ff;
}

/* Components should read these, never hardcode a color:
   background: var(--bg);
   color: var(--text);
   border-color: var(--accent);            */</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Typography</h3>
      </div>
      <p class="lab-card-desc">Fraunces (display, a variable font) for headings, Inter for body text. Fraunces' loaded weight range was widened to 400–900 specifically so it can genuinely interpolate on hover (see Dynamic Weight below), not just jump between two static cuts.</p>
      <div class="lab-demo" style="display:block; padding: 1.25rem;">
        <div style="font-family:'Fraunces',Georgia,serif; font-weight:600; font-size:2rem; letter-spacing:-0.01em;">Hi, I'm Bhavesh.</div>
        <p style="font-family:'Inter',system-ui,sans-serif; color:#5b6572; margin-top:0.5rem;">I write backend systems for a living, and I'm a lot less organized about everything else.</p>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-type">Copy CSS + font link</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-type"><code>&lt;link rel="preconnect" href="https://fonts.googleapis.com"&gt;
&lt;link rel="preconnect" href="https://fonts.gstatic.com" crossorigin&gt;
&lt;link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&amp;family=Fraunces:ital,opsz,wght@0,9..144,400..900;1,9..144,500&amp;display=swap" rel="stylesheet"&gt;

:root {
  --font-body: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-display: "Fraunces", Georgia, serif;
}

h1, h2, h3 {
  font-family: var(--font-display);
  line-height: 1.2;
  letter-spacing: -0.01em;
}

body {
  font-family: var(--font-body);
  line-height: 1.65;
}</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Spacing &amp; easing</h3>
      </div>
      <p class="lab-card-desc">A five-step spacing scale and one shared easing curve, used everywhere instead of one-off values.</p>
      <div class="lab-demo" style="display:block; padding: 1.25rem;">
        <div style="display:flex; align-items:flex-end; gap:0.5rem; height:80px;">
          <div style="width:0.5rem; height:0.5rem; background:#1d4ed8;" title="--space-1"></div>
          <div style="width:1rem; height:1rem; background:#1d4ed8;" title="--space-2"></div>
          <div style="width:1.5rem; height:1.5rem; background:#1d4ed8;" title="--space-3"></div>
          <div style="width:2.5rem; height:2.5rem; background:#1d4ed8;" title="--space-4"></div>
          <div style="width:4rem; height:4rem; background:#1d4ed8;" title="--space-5"></div>
        </div>
        <p style="font-size:0.8rem; color:#5b6572; margin-top:0.75rem;">0.5rem · 1rem · 1.5rem · 2.5rem · 4rem</p>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-spacing">Copy CSS</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-spacing"><code>:root {
  --space-1: 0.5rem;
  --space-2: 1rem;
  --space-3: 1.5rem;
  --space-4: 2.5rem;
  --space-5: 4rem;

  --radius: 10px;
  --radius-lg: 16px;

  --ease: cubic-bezier(0.2, 0.6, 0.2, 1);
  --speed: 0.18s;
}</code></pre>
      </details>
    </div>

  </div>
</section>

<section class="lab-section">
  <div class="lab-section-head">
    <h2>Buttons</h2>
    <p>Three distinct button identities: the same one always leads to the same place, regardless of which page it's on.</p>
  </div>
  <div class="lab-grid" data-liquid=".lab-card" data-liquid-popup="#lab-modal">

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Offset Button</h3>
      </div>
      <p class="lab-card-desc">Dashed pill that lifts up-left on hover with a hard offset shadow. Body matches its own page (<code>var(--bg)</code>/<code>var(--text)</code>); the shadow is always the same accent blue. That's the button's fixed "professional" signal on either theme.</p>
      <div class="lab-demo">
        <a class="offset-btn" href="#" onclick="return false;">
          See the résumé
          <svg class="btn-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </a>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-offset-btn">Copy HTML + CSS</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-offset-btn"><code>&lt;a class="offset-btn" href="/wherever"&gt;
  See the résumé
  &lt;svg class="btn-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"&gt;
    &lt;path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/&gt;
  &lt;/svg&gt;
&lt;/a&gt;

&lt;style&gt;
.offset-btn {
  --offset-shadow: #1d4ed8;

  display: inline-flex;
  align-items: center;
  gap: clamp(0.4rem, 1vw, 0.6rem);
  padding: clamp(0.6rem, 1.2vw + 0.3rem, 0.95rem) clamp(1.1rem, 2.5vw + 0.4rem, 1.85rem);
  border-radius: 999px;
  border: 2px dashed var(--text);
  background: var(--bg);
  color: var(--text) !important;
  font-weight: 600;
  font-size: clamp(0.9rem, 0.6vw + 0.75rem, 1.05rem);
  text-decoration: none;
  transition:
    transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1),
    box-shadow 0.32s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 0 0 rgba(0, 0, 0, 0);
}

.offset-btn .btn-arrow {
  transition: transform 0.25s ease;
}

.offset-btn:hover,
.offset-btn:focus-visible {
  transform: translate(-8px, -8px);
  box-shadow: 8px 8px 0 var(--offset-shadow);
}

.offset-btn:hover .btn-arrow,
.offset-btn:focus-visible .btn-arrow {
  transform: translateX(4px);
}

.offset-btn:active {
  transform: translate(0, 0);
  box-shadow: 0 0 0 rgba(0, 0, 0, 0);
  transition-duration: 0.08s;
}

.offset-btn:focus-visible {
  outline: 3px solid var(--offset-shadow);
  outline-offset: 5px;
}

@media (prefers-reduced-motion: reduce) {
  .offset-btn, .offset-btn .btn-arrow { transition-duration: 0.01ms; }
  .offset-btn:hover, .offset-btn:focus-visible { transform: none; }
}
&lt;/style&gt;

&lt;!-- needs --bg/--text set on an ancestor, e.g.:
     :root { --bg: #fff; --text: #14171c; } --&gt;</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Keycap Button</h3>
      </div>
      <p class="lab-card-desc">A rectangular key with a solid offset "lip" standing in for its side wall: hover only glows, never moves; on <code>:active</code> the lip collapses and the key drops, like an actual keypress. Superseded by the Galaxy Button below, but the mechanic's worth keeping.</p>
      <div class="lab-demo lab-demo-dark">
        <a class="keycap-btn" href="#" onclick="return false;">The Chaos</a>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-keycap-btn">Copy HTML + CSS</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-keycap-btn"><code>&lt;a class="keycap-btn" href="/wherever"&gt;The Chaos&lt;/a&gt;

&lt;style&gt;
.keycap-btn {
  --keycap-fill: #12181f;
  --keycap-edge: #080b0f;
  --keycap-glow: #6ec1ff;
  --keycap-text: #cfe6ff;
  --keycap-text-hover: #ffffff;

  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 1.1rem;
  border-radius: 8px;
  background: var(--keycap-fill);
  color: var(--keycap-text) !important;
  font-weight: 600;
  font-size: 0.95rem;
  text-decoration: none;
  box-shadow: 0 4px 0 var(--keycap-edge), 0 6px 12px rgba(0, 0, 0, 0.35);
  transition: box-shadow 0.2s ease, color 0.2s ease;
}

.keycap-btn:hover,
.keycap-btn:focus-visible {
  color: var(--keycap-text-hover) !important;
  box-shadow:
    0 4px 0 var(--keycap-edge),
    0 6px 12px rgba(0, 0, 0, 0.35),
    0 0 18px 3px var(--keycap-glow);
}

.keycap-btn:active {
  transform: translateY(4px);
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.25);
  transition-duration: 0.05s;
}

.keycap-btn:focus-visible {
  outline: 2px solid var(--keycap-glow);
  outline-offset: 3px;
}
&lt;/style&gt;</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Galaxy Button</h3>
      </div>
      <p class="lab-card-desc">Ported from a CodePen "galaxy button": one <code>--active</code> custom property every child reads at once: a dual radial-gradient face, a 3D-tilted star ring (real <code>rotateX</code>/<code>rotateY</code>, not a flat circle), and a two-layer masked spark rim that flips on a stepped timer. Star orbit/drift is randomized per-star by a tiny JS file.</p>
      <div class="lab-demo lab-demo-dark">
        <a class="galaxy-button" href="#" onclick="return false;">
          <span class="galaxy-btn-face">
            <span class="spark" aria-hidden="true"></span>
            <span class="backdrop" aria-hidden="true"></span>
            <span class="galaxy__container" aria-hidden="true">
              <span class="star star--static"></span>
              <span class="star star--static"></span>
              <span class="star star--static"></span>
              <span class="star star--static"></span>
            </span>
            <span class="galaxy" aria-hidden="true">
              <span class="galaxy__ring" id="lab-galaxy-ring"></span>
            </span>
            <span class="text">The Chaos</span>
          </span>
        </a>
      </div>
      <script>
        (function () {
          var ring = document.getElementById("lab-galaxy-ring");
          if (ring && !ring.childElementCount) {
            for (var i = 0; i < 20; i++) {
              var s = document.createElement("span");
              s.className = "star";
              ring.appendChild(s);
            }
          }
        })();
      </script>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-galaxy-html">Copy HTML</button>
        <button class="lab-copy-btn" data-copy-target="snippet-galaxy-css">Copy CSS</button>
        <button class="lab-copy-btn" data-copy-url="/assets/js/galaxy-button.js">Copy JS</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-galaxy-html"><code>&lt;a class="galaxy-button" href="/wherever"&gt;
  &lt;span class="galaxy-btn-face"&gt;
    &lt;span class="spark" aria-hidden="true"&gt;&lt;/span&gt;
    &lt;span class="backdrop" aria-hidden="true"&gt;&lt;/span&gt;
    &lt;span class="galaxy__container" aria-hidden="true"&gt;
      &lt;span class="star star--static"&gt;&lt;/span&gt;
      &lt;span class="star star--static"&gt;&lt;/span&gt;
      &lt;span class="star star--static"&gt;&lt;/span&gt;
      &lt;span class="star star--static"&gt;&lt;/span&gt;
    &lt;/span&gt;
    &lt;span class="galaxy" aria-hidden="true"&gt;
      &lt;span class="galaxy__ring"&gt;
        &lt;!-- 20x: &lt;span class="star"&gt;&lt;/span&gt; --&gt;
      &lt;/span&gt;
    &lt;/span&gt;
    &lt;span class="text"&gt;The Chaos&lt;/span&gt;
  &lt;/span&gt;
&lt;/a&gt;
&lt;script src="galaxy-button.js" defer&gt;&lt;/script&gt;</code></pre>
      </details>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-galaxy-css"><code>.galaxy-button {
  --transition: 0.25s;
  --spark: 1.8s;
  --hue: 205; /* pick your own accent hue */
  position: relative;
  display: inline-block;
  text-decoration: none;
}

.galaxy-btn-face {
  --cut: 0.08em;
  --active: 0;
  --bg:
    radial-gradient(120% 120% at 126% 126%, hsl(var(--hue) calc(var(--active) * 97%) 98% / calc(var(--active) * 0.9)) 40%, transparent 50%) calc(100px - (var(--active) * 100px)) 0 / 100% 100% no-repeat,
    radial-gradient(120% 120% at 120% 120%, hsl(var(--hue) calc(var(--active) * 97%) 70% / var(--active)) 30%, transparent 70%) calc(100px - (var(--active) * 100px)) 0 / 100% 100% no-repeat,
    hsl(var(--hue) calc(var(--active) * 100%) calc(12% - (var(--active) * 8%)));
  background: var(--bg);
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.25em;
  isolation: isolate;
  overflow: hidden;
  white-space: nowrap;
  padding: 0.5rem 1.1rem;
  border-radius: 999px;
  font-size: 0.9rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  transform-style: preserve-3d;
  perspective: 100vmin;
  scale: calc(1 + (var(--active) * 0.06));
  box-shadow:
    0 0 calc(var(--active) * 2.5em) calc(var(--active) * 1.2em) hsl(var(--hue) 97% 61% / 0.5),
    0 0.05em 0 0 hsl(var(--hue) calc(var(--active) * 97%) calc((var(--active) * 50%) + 30%)) inset,
    0 -0.05em 0 0 hsl(var(--hue) calc(var(--active) * 97%) calc(var(--active) * 10%)) inset;
  transition: box-shadow var(--transition), scale var(--transition), background var(--transition);
}

.galaxy-button:hover .galaxy-btn-face,
.galaxy-button:focus-visible .galaxy-btn-face { --active: 1; }
.galaxy-button:active .galaxy-btn-face { scale: 1; }

.galaxy-btn-face .text {
  position: relative;
  translate: 2% -6%;
  color: hsl(0 0% calc(60% + (var(--active) * 26%)));
}

.galaxy-btn-face .star {
  height: calc(var(--size, 3) * 1px);
  aspect-ratio: 1;
  background: #fff;
  border-radius: 50%;
  position: absolute;
  top: 50%;
  left: 50%;
  opacity: var(--alpha, 0.6);
  transform: translate(-50%, -50%) rotate(10deg) translateY(calc(var(--distance, 60) * 1px));
  animation: galaxy-orbit calc(var(--duration, 12) * 1s) calc(var(--delay, 0) * -1s) infinite linear;
}

@keyframes galaxy-orbit {
  to { transform: translate(-50%, -50%) rotate(370deg) translateY(calc(var(--distance, 60) * 1px)); }
}

.galaxy__container {
  position: absolute;
  inset: 0;
  opacity: var(--active);
  transition: opacity var(--transition);
  mask: radial-gradient(#fff, transparent);
  pointer-events: none;
}

.galaxy-btn-face .star--static {
  top: 50%;
  left: 50%;
  max-height: 4px;
  filter: brightness(4);
  transform: translate(0, 0);
  animation:
    galaxy-drift-x calc(var(--duration, 12) * 0.1s) calc(var(--delay, 0) * -0.1s) infinite linear,
    galaxy-drift-y calc(var(--duration, 12) * 0.2s) calc(var(--delay, 0) * -0.2s) infinite linear;
}

.galaxy-button:hover .star--static,
.galaxy-button:focus-visible .star--static { animation-play-state: paused; }

@keyframes galaxy-drift-x { from { translate: -24px 0; } to { translate: 24px 0; } }
@keyframes galaxy-drift-y { from { transform: translate(0, -14px); } to { transform: translate(0, 14px); } }

.galaxy {
  position: absolute;
  width: 100%;
  aspect-ratio: 1;
  top: 50%;
  left: 50%;
  translate: -50% -50%;
  overflow: hidden;
  opacity: var(--active);
  transition: opacity var(--transition);
  pointer-events: none;
}

.galaxy__ring {
  position: absolute;
  height: 200%;
  width: 200%;
  top: 50%;
  left: 50%;
  border-radius: 50%;
  transform: translate(-28%, -40%) rotateX(-24deg) rotateY(-30deg) rotateX(90deg);
  transform-style: preserve-3d;
}

.galaxy-btn-face .spark {
  position: absolute;
  inset: 0;
  z-index: -2;
  border-radius: inherit;
  overflow: hidden;
  mask: linear-gradient(#fff, transparent 50%);
  animation: galaxy-flip calc(var(--spark) * 2) infinite steps(2, end);
}

@keyframes galaxy-flip { to { rotate: 360deg; } }

.galaxy-btn-face .spark::before {
  content: "";
  position: absolute;
  width: 200%;
  aspect-ratio: 1;
  top: 0;
  left: 50%;
  translate: -50% -15%;
  transform: rotate(-90deg);
  opacity: calc(var(--active) + 0.4);
  background: conic-gradient(from 0deg, transparent 0 340deg, hsl(var(--hue) 90% 70%) 360deg);
  transition: opacity var(--transition);
  animation: galaxy-rotate var(--spark) linear infinite both;
}

@keyframes galaxy-rotate { to { transform: rotate(90deg); } }

.galaxy-btn-face .backdrop {
  position: absolute;
  inset: var(--cut);
  z-index: -1;
  border-radius: inherit;
  background: var(--bg);
  transition: background var(--transition);
}

.galaxy-button:focus-visible .galaxy-btn-face {
  outline: 2px solid #6ec1ff;
  outline-offset: 4px;
}

@media (prefers-reduced-motion: reduce) {
  .galaxy-btn-face .star, .galaxy-btn-face .star--static,
  .galaxy-btn-face .spark, .galaxy-btn-face .spark::before { animation: none; }
}</code></pre>
      </details>
    </div>

  </div>
</section>

<section class="lab-section">
  <div class="lab-section-head">
    <h2>Text Reveal Effects</h2>
    <p>Five ways to bring text onto the screen. Stock tabs are the original pasted React/Framer-Motion/GSAP components, condensed where a helper was pure boilerplate (per-prop ref syncing, alternate traversal modes); the core mechanic is complete and accurate. Ours tabs are the actual vanilla-JS files this site ships.</p>
  </div>
  <div class="lab-grid" data-liquid=".lab-card" data-liquid-popup="#lab-modal">

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Pixel Drift</h3>
      </div>
      <p class="lab-card-desc">Text sampled into a dense field of colored particles; a cursor over the settled text carves particles outward like a black hole, a stationary cursor = a stationary void. Adapted for the homepage name with the mouse-repulsion cut entirely. Kept just the spawn-outside-canvas → converge-to-text formation.</p>
      <div class="lab-tabs-nav">
        <button class="lab-tab-btn lab-tab-btn-active" data-tab="ours">Ours</button>
        <button class="lab-tab-btn" data-tab="stock">Stock reference</button>
      </div>
      <div class="lab-tab-panel" data-tab-panel="ours">
        <div class="lab-demo" data-demo-id="pixel-drift" data-lazy-src="/assets/js/pixel-name.js">
          <template data-demo-template="pixel-drift">
            <canvas class="pixel-name-canvas" aria-hidden="true"></canvas>
            <span class="pixel-name-plain" style="font-family:'Fraunces',Georgia,serif; font-size:2.5rem; font-weight:600;">Bhavesh</span>
          </template>
          <canvas class="pixel-name-canvas" aria-hidden="true"></canvas>
          <span class="pixel-name-plain" style="font-family:'Fraunces',Georgia,serif; font-size:2.5rem; font-weight:600;">Bhavesh</span>
          <div class="lab-demo-controls">
            <button class="lab-btn" data-replay="pixel-drift">Replay</button>
          </div>
        </div>
        <p class="lab-code-note">Needs <code>.pixel-name-canvas</code> (absolute, covers the container) plus a <code>.pixel-name-plain</code> text element the script measures and hides once it starts drawing.</p>
        <div class="lab-card-actions">
          <button class="lab-copy-btn" data-copy-url="/assets/js/pixel-name.js">Copy JS</button>
        </div>
      </div>
      <div class="lab-tab-panel" data-tab-panel="stock" hidden>
        <details class="lab-code-details" open>
          <summary>View original component</summary>
          <pre class="lab-code" id="snippet-pixel-drift-stock"><code>{% raw %}// Pixel Drift — Originkit
// Originkit — props baked into the default export.
"use client"

import * as React from "react"
import { useEffect, useRef } from "react"
const RenderTarget = {
    current: () =&gt; "preview",
    canvas: "canvas",
    export: "export",
    thumbnail: "thumbnail",
    preview: "preview",
}

/**
 * ParticleText — text rendered as a dense field of colored particles that
 * get displaced by the cursor like a black hole carving a void out of a
 * star field: particles whose origins fall within the cursor's radius are
 * pushed outward to sit on the ring at the radius edge; particles outside
 * the radius rest at their origins. A stationary cursor = a stationary void.
 *
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 600
 * @framerIntrinsicHeight 600
 */
function __OriginkitBase_ParticleText(props: Props) {
    props = { ...COMPONENT_DEFAULTS, ...props }
    const {
        text,
        colors,
        mode,
        replay,
        position,
        particleSize,
        particleCount,
        mouseEnabled,
        mouseRadius,
        mouseForce,
        fontSize,
        autoFit,
        transition,
        style,
    } = props

    const containerRef = useRef&lt;HTMLDivElement | null&gt;(null)
    const canvasRef = useRef&lt;HTMLCanvasElement | null&gt;(null)
    const rafRef = useRef&lt;number | null&gt;(null)
    const pointerRef = useRef({ x: -99999, y: -99999, active: false })
    // Animated formation value 0→1 (0 = at spawn / invisible, 1 = fully formed).
    // Rate-based (not timeline-based) so appear and dissolve can be interrupted
    // mid-way and continue from the CURRENT partial state — the fix for the
    // whole-text snap that happened when reversing restarted the timeline.
    const formValRef = useRef(0)
    const lastFrameRef = useRef&lt;number | null&gt;(null)
    // hidden = draw nothing (particles absent); reverse = ease toward 0 to
    // dissolve out. Driven by the mode triggers below.
    const hiddenRef = useRef(false)
    const reverseRef = useRef(false)
    // Freeze ONLY on true static renders (export / thumbnail). The Framer
    // canvas and Preview run the live rAF loop so particles form and respond
    // to control changes while editing. Gating on useIsStaticRenderer() (true
    // on canvas) is what previously froze it to a single warm-up frame.
    const renderTarget = RenderTarget.current()
    const isStatic =
        renderTarget === RenderTarget.export ||
        renderTarget === RenderTarget.thumbnail

    const colorsKey = Array.isArray(colors) ? colors.join("|") : ""
    // Stable dependency key for the Transition object (new identity each render).
    const transitionKey = JSON.stringify(transition ?? {})

    const mcEnabled = !!mouseEnabled
    const mcRadius = typeof mouseRadius === "number" ? mouseRadius : 150
    const mcForce = typeof mouseForce === "number" ? mouseForce : 6

    useEffect(() =&gt; {
        const container = containerRef.current
        const canvas = canvasRef.current
        if (!container || !canvas) return
        const ctx = canvas.getContext("2d", { alpha: true })
        if (!ctx) return

        const palette =
            Array.isArray(colors) &amp;&amp; colors.length &gt; 0
                ? colors
                : ["#40ffaa", "#40aaff", "#ff40aa", "#aa40ff"]

        let count = 0
        let ox: Float32Array = new Float32Array(0)
        let oy: Float32Array = new Float32Array(0)
        // Spawn positions (random) — kept so formation can interpolate spawn→origin.
        let sx: Float32Array = new Float32Array(0)
        let sy: Float32Array = new Float32Array(0)
        let px: Float32Array = new Float32Array(0)
        let py: Float32Array = new Float32Array(0)
        // Cursor repulsion offset from home (SVGParticles model).
        let repX: Float32Array = new Float32Array(0)
        let repY: Float32Array = new Float32Array(0)
        let cIdx: Uint8Array = new Uint8Array(0)

        // Mouse-speed + smoothed-position state for the repulsion engine.
        let prevMx = -99999
        let prevMy = -99999
        let mouseSpeed = 0
        let smoothX = -99999
        let smoothY = -99999

        let cssW = 0
        let cssH = 0
        let dpr = 1

        const sampleText = () =&gt; {
            const W = cssW
            const H = cssH
            if (W &lt;= 0 || H &lt;= 0) return

            const off = document.createElement("canvas")
            off.width = Math.max(1, Math.floor(W * dpr))
            off.height = Math.max(1, Math.floor(H * dpr))
            const offCtx = off.getContext("2d", { willReadFrequently: true })
            if (!offCtx) return
            offCtx.scale(dpr, dpr)

            const fontFamily =
                'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'

            const maxW = W * 0.92
            const maxH = H * 0.92
            let effectiveSize = Math.max(8, fontSize)
            if (autoFit) {
                effectiveSize = fitFontSize(
                    offCtx,
                    text || "",
                    fontFamily,
                    maxW,
                    maxH,
                    Math.max(8, fontSize)
                )
            }

            // Width/height guard — always shrink so the text can never spill
            // past the canvas edges (where it'd be clipped and sampled cut).
            // Runs whether or not Auto Fit is on, so a large Font Size just
            // scales down to fit instead of losing its outer letters.
            offCtx.font = `700 ${effectiveSize}px ${fontFamily}`
            const gm = offCtx.measureText(text || "")
            const gW = gm.width || 1
            const gH =
                (gm.actualBoundingBoxAscent || effectiveSize * 0.8) +
                (gm.actualBoundingBoxDescent || effectiveSize * 0.2)
            const fitScale = Math.min(1, maxW / gW, maxH / gH)
            if (fitScale &lt; 1)
                effectiveSize = Math.max(8, effectiveSize * fitScale)

            offCtx.clearRect(0, 0, W, H)
            offCtx.fillStyle = "#fff"
            offCtx.font = `700 ${effectiveSize}px ${fontFamily}`
            offCtx.textAlign = "center"
            offCtx.textBaseline = "middle"
            offCtx.fillText(text || "", W / 2, H / 2)

            const img = offCtx.getImageData(
                0,
                0,
                Math.floor(W * dpr),
                Math.floor(H * dpr)
            )
            const data = img.data

            // Particle Count (1–50): higher = denser. Same sampling-gap formula
            // as SVGParticles — gap = 150 / count, independent of particle size.
            const pCount = Math.max(1, Math.min(50, particleCount))
            const stride = Math.max(2, Math.round(150 / pCount))

            let candidates = 0
            for (let y = 0; y &lt; H; y += stride) {
                for (let x = 0; x &lt; W; x += stride) {
                    const ix = Math.floor(x * dpr)
                    const iy = Math.floor(y * dpr)
                    const idx = (iy * img.width + ix) * 4 + 3
                    if (data[idx] &gt; 128) candidates++
                }
            }

            const downsample =
                candidates &gt; 30000 ? Math.ceil(candidates / 30000) : 1
            const allocCount = Math.min(candidates, 30000)

            const newOx = new Float32Array(allocCount)
            const newOy = new Float32Array(allocCount)
            const newSx = new Float32Array(allocCount)
            const newSy = new Float32Array(allocCount)
            const newPx = new Float32Array(allocCount)
            const newPy = new Float32Array(allocCount)
            const newC = new Uint8Array(allocCount)

            let i = 0
            let seen = 0
            for (let y = 0; y &lt; H &amp;&amp; i &lt; allocCount; y += stride) {
                for (let x = 0; x &lt; W &amp;&amp; i &lt; allocCount; x += stride) {
                    const ix = Math.floor(x * dpr)
                    const iy = Math.floor(y * dpr)
                    const idx = (iy * img.width + ix) * 4 + 3
                    if (data[idx] &gt; 128) {
                        if (seen % downsample === 0) {
                            newOx[i] = x
                            newOy[i] = y
                            // Spawn OUTSIDE the canvas — a random point on a ring
                            // beyond the edges — so particles fly in from outside
                            // and dissolve back out the same way.
                            const ang = Math.random() * Math.PI * 2
                            const rad =
                                Math.max(W, H) * (0.6 + Math.random() * 0.5)
                            const rx = W / 2 + Math.cos(ang) * rad
                            const ry = H / 2 + Math.sin(ang) * rad
                            newSx[i] = rx
                            newSy[i] = ry
                            newPx[i] = rx
                            newPy[i] = ry
                            newC[i] = Math.floor(Math.random() * palette.length)
                            i++
                        }
                        seen++
                    }
                }
            }

            count = i
            ox = newOx
            oy = newOy
            sx = newSx
            sy = newSy
            px = newPx
            py = newPy
            repX = new Float32Array(allocCount)
            repY = new Float32Array(allocCount)
            cIdx = newC
            // Re-sampling = a fresh layout, so replay the formation from spawn.
            formValRef.current = 0
            lastFrameRef.current = null
        }

        const fitFontSize = (
            measureCtx: CanvasRenderingContext2D,
            label: string,
            family: string,
            maxW: number,
            maxH: number,
            cap: number
        ) =&gt; {
            if (!label) return cap
            let lo = 8
            let hi = cap
            let best = lo
            for (let iter = 0; iter &lt; 12; iter++) {
                const mid = (lo + hi) / 2
                measureCtx.font = `700 ${mid}px ${family}`
                const m = measureCtx.measureText(label)
                const w = m.width
                const h =
                    (m.actualBoundingBoxAscent || mid * 0.8) +
                    (m.actualBoundingBoxDescent || mid * 0.2)
                if (w &lt;= maxW &amp;&amp; h &lt;= maxH) {
                    best = mid
                    lo = mid
                } else {
                    hi = mid
                }
            }
            return Math.max(8, Math.floor(best))
        }

        const resize = () =&gt; {
            const rect = container.getBoundingClientRect()
            const w = Math.floor(rect.width)
            const h = Math.floor(rect.height)
            if (w &lt;= 0 || h &lt;= 0) return
            dpr = Math.max(
                1,
                Math.min(
                    2,
                    typeof window !== "undefined"
                        ? window.devicePixelRatio || 1
                        : 1
                )
            )
            cssW = w
            cssH = h
            canvas.width = Math.floor(cssW * dpr)
            canvas.height = Math.floor(cssH * dpr)
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            sampleText()
        }

        resize()

        // Mode setup — both modes start hidden and wait for their trigger.
        //  • onHover: form in on pointerenter, dissolve out on leave.
        //  • onEnter: form when the component scrolls into view at Position;
        //    Replay re-forms on every re-entry, otherwise it plays once.
        reverseRef.current = false
        hiddenRef.current = true
        formValRef.current = 0

        const formIn = () =&gt; {
            reverseRef.current = false
            hiddenRef.current = false
        }
        const formOut = () =&gt; {
            reverseRef.current = true
        }

        let tryEnter: (() =&gt; void) | null = null
        const enterTimers: ReturnType&lt;typeof setTimeout&gt;[] = []

        const ro = new ResizeObserver(() =&gt; {
            resize()
            if (isStatic) staticDraw()
            tryEnter?.()
        })
        ro.observe(container)

        const onMove = (e: PointerEvent) =&gt; {
            if (!mcEnabled) return
            const rect = canvas.getBoundingClientRect()
            const scaleX = rect.width &gt; 0 ? cssW / rect.width : 1
            const scaleY = rect.height &gt; 0 ? cssH / rect.height : 1
            const mx = (e.clientX - rect.left) * scaleX
            const my = (e.clientY - rect.top) * scaleY
            if (prevMx &gt; -9000) {
                const ddx = mx - prevMx
                const ddy = my - prevMy
                mouseSpeed = Math.sqrt(ddx * ddx + ddy * ddy)
            }
            prevMx = mx
            prevMy = my
            pointerRef.current.x = mx
            pointerRef.current.y = my
            pointerRef.current.active = true
        }
        const onLeave = () =&gt; {
            pointerRef.current.x = -99999
            pointerRef.current.y = -99999
            pointerRef.current.active = false
            prevMx = -99999
            prevMy = -99999
        }
        canvas.addEventListener("pointermove", onMove)
        canvas.addEventListener("pointerleave", onLeave)
        canvas.addEventListener("pointercancel", onLeave)

        let io: IntersectionObserver | null = null
        let sentinel: HTMLDivElement | null = null
        if (mode === "onHover") {
            container.addEventListener("pointerenter", formIn)
            container.addEventListener("pointerleave", formOut)
        } else {
            sentinel = document.createElement("div")
            sentinel.style.position = "absolute"
            sentinel.style.left = "0"
            sentinel.style.width = "1px"
            sentinel.style.height = "1px"
            sentinel.style.pointerEvents = "none"
            if (position === "middle") sentinel.style.top = "50%"
            else if (position === "below") sentinel.style.bottom = "0"
            else sentinel.style.top = "0"
            container.appendChild(sentinel)

            let entered = false
            const enter = () =&gt; {
                if (entered) return
                entered = true
                formIn()
                if (!replay) io?.disconnect()
            }
            tryEnter = () =&gt; {
                if (entered || typeof window === "undefined") return
                const r = container.getBoundingClientRect()
                if (r.width === 0 &amp;&amp; r.height === 0) return
                const vh = window.innerHeight || 0
                const vw = window.innerWidth || 0
                const y =
                    position === "middle"
                        ? r.top + r.height / 2
                        : position === "below"
                          ? r.bottom
                          : r.top
                const onScreen =
                    r.right &gt;= 0 &amp;&amp; r.left &lt;= vw &amp;&amp; r.bottom &gt;= 0 &amp;&amp; y &lt;= vh
                if (onScreen) enter()
            }
            io = new IntersectionObserver(
                ([entry]) =&gt; {
                    if (entry.isIntersecting) {
                        enter()
                    } else if (replay) {
                        entered = false
                        hiddenRef.current = true
                        reverseRef.current = false
                        formValRef.current = 0
                    }
                },
                { threshold: 0 }
            )
            io.observe(sentinel)
            tryEnter()
            enterTimers.push(
                setTimeout(() =&gt; tryEnter?.(), 60),
                setTimeout(() =&gt; tryEnter?.(), 250),
                setTimeout(() =&gt; tryEnter?.(), 600)
            )
        }

        const buckets: number[][] = palette.map(() =&gt; [])

        const easeFn = resolveEasingFn(transition)
        const formMs = Math.max(0, resolveDuration(transition) * 1000)

        const drawFrame = () =&gt; {
            ctx.clearRect(0, 0, cssW, cssH)

            const pr = pointerRef.current
            const drawSize = Math.max(1, particleSize / 4)
            const half = drawSize / 2

            const now =
                typeof performance !== "undefined" ? performance.now() : 0
            const last = lastFrameRef.current ?? now
            const dt = Math.min(64, Math.max(0, now - last))
            lastFrameRef.current = now
            const reverse = reverseRef.current
            const target = reverse ? 0 : 1
            let v = formValRef.current
            if (isStatic || formMs &lt;= 0) {
                v = target
            } else {
                const stepv = dt / formMs
                if (v &lt; target) v = Math.min(target, v + stepv)
                else if (v &gt; target) v = Math.max(target, v - stepv)
            }
            formValRef.current = v
            if (reverse &amp;&amp; v &lt;= 0) hiddenRef.current = true
            if (hiddenRef.current) return
            const forming = v &lt; 1
            const factor = easeFn(v)

            const hitSpeed = mouseSpeed
            mouseSpeed *= 0.88
            const active = !forming &amp;&amp; mcEnabled &amp;&amp; pr.active
            if (active) {
                const lerpFactor = Math.max(0.08, 0.3 - hitSpeed * 0.006)
                if (smoothX &lt; -9000) {
                    smoothX = pr.x
                    smoothY = pr.y
                } else {
                    smoothX += (pr.x - smoothX) * lerpFactor
                    smoothY += (pr.y - smoothY) * lerpFactor
                }
            } else {
                smoothX = -99999
                smoothY = -99999
            }
            const mx = smoothX
            const my = smoothY
            const repCutoff = Math.max(1, mcRadius)
            const repCutoffSq = repCutoff * repCutoff
            const rF = mcForce

            for (let b = 0; b &lt; buckets.length; b++) buckets[b].length = 0

            for (let i = 0; i &lt; count; i++) {
                const oxi = ox[i]
                const oyi = oy[i]

                if (forming) {
                    px[i] = sx[i] + (oxi - sx[i]) * factor
                    py[i] = sy[i] + (oyi - sy[i]) * factor
                    buckets[cIdx[i]].push(i)
                    continue
                }

                let inZone = false
                if (active) {
                    const dx = oxi - mx
                    const dy = oyi - my
                    const distSq = dx * dx + dy * dy
                    if (distSq &gt; 0 &amp;&amp; distSq &lt; repCutoffSq) {
                        const dist = Math.sqrt(distSq)
                        const nx = dx / dist
                        const ny = dy / dist
                        const falloff = 1 - dist / repCutoff
                        const push = falloff * hitSpeed * rF * 0.05
                        repX[i] += nx * push
                        repY[i] += ny * push
                        const targetRepX = nx * (repCutoff - dist)
                        const targetRepY = ny * (repCutoff - dist)
                        repX[i] += (targetRepX - repX[i]) * 0.06
                        repY[i] += (targetRepY - repY[i]) * 0.06
                        inZone = true
                    }
                }
                if (!inZone) {
                    repX[i] *= 0.97
                    repY[i] *= 0.97
                }

                px[i] = oxi + repX[i]
                py[i] = oyi + repY[i]

                buckets[cIdx[i]].push(i)
            }

            ctx.globalAlpha = forming ? Math.min(1, Math.max(0, factor)) : 1
            for (let b = 0; b &lt; buckets.length; b++) {
                const bucket = buckets[b]
                if (bucket.length === 0) continue
                ctx.fillStyle = palette[b]
                for (let k = 0; k &lt; bucket.length; k++) {
                    const i = bucket[k]
                    ctx.fillRect(px[i] - half, py[i] - half, drawSize, drawSize)
                }
            }
            ctx.globalAlpha = 1
        }

        const staticDraw = () =&gt; {
            hiddenRef.current = false
            reverseRef.current = false
            for (let i = 0; i &lt; count; i++) {
                px[i] = ox[i]
                py[i] = oy[i]
            }
            drawFrame()
        }

        const removeTriggers = () =&gt; {
            container.removeEventListener("pointerenter", formIn)
            container.removeEventListener("pointerleave", formOut)
            io?.disconnect()
            sentinel?.remove()
            enterTimers.forEach(clearTimeout)
        }

        if (isStatic) {
            staticDraw()
            return () =&gt; {
                canvas.removeEventListener("pointermove", onMove)
                canvas.removeEventListener("pointerleave", onLeave)
                canvas.removeEventListener("pointercancel", onLeave)
                removeTriggers()
                ro.disconnect()
            }
        }

        const loop = () =&gt; {
            drawFrame()
            rafRef.current = requestAnimationFrame(loop)
        }
        rafRef.current = requestAnimationFrame(loop)

        return () =&gt; {
            if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
            canvas.removeEventListener("pointermove", onMove)
            canvas.removeEventListener("pointerleave", onLeave)
            canvas.removeEventListener("pointercancel", onLeave)
            removeTriggers()
            ro.disconnect()
        }
    }, [
        mode, replay, position, text, colorsKey, particleSize, particleCount,
        mcEnabled, mcRadius, mcForce, fontSize, autoFit, transitionKey, isStatic,
    ])

    return (
        &lt;div
            ref={containerRef}
            style={{
                position: "relative",
                width: "100%",
                height: "100%",
                minWidth: 800,
                minHeight: 300,
                overflow: "hidden",
                ...style,
            }}
        &gt;
            &lt;canvas
                ref={canvasRef}
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }}
            /&gt;
        &lt;/div&gt;
    )
}

type Props = {
    text: string
    colors: string[]
    mode: "onEnter" | "onHover"
    replay: boolean
    position: "above" | "middle" | "below"
    particleSize: number
    particleCount: number
    mouseEnabled: boolean
    mouseRadius: number
    mouseForce: number
    fontSize: number
    autoFit: boolean
    transition: TransitionValue
    style?: React.CSSProperties
}

const COMPONENT_DEFAULTS = {
    text: "PIXEL DRIFT",
    colors: ["#FFFFFF", "#1995FA", "#FFFFFF"],
    mode: "onEnter",
    replay: true,
    position: "above",
    particleSize: 12,
    particleCount: 50,
    mouseEnabled: true,
    mouseRadius: 50,
    mouseForce: 30,
    fontSize: 80,
    autoFit: false,
    transition: { type: "tween", duration: 0, ease: "linear" },
}

export default function ParticleText(props: Record&lt;string, unknown&gt;) {
  return &lt;__OriginkitBase_ParticleText {...props} /&gt;
}
{% endraw %}</code></pre>
        </details>
        <div class="lab-card-actions">
          <button class="lab-copy-btn" data-copy-target="snippet-pixel-drift-stock">Copy TSX</button>
        </div>
      </div>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Appear Text / Kinetic Grid</h3>
      </div>
      <p class="lab-card-desc">A grid of repeated copies of a word spreads and zooms in, then all but the center one fade away, leaving the survivor in place. Shipped twice: first inline in the homepage heading (deprecated), later resized into a full-screen splash that plays before the rest of the page (current).</p>
      <div class="lab-tabs-nav">
        <button class="lab-tab-btn lab-tab-btn-active" data-tab="ours">Ours</button>
        <button class="lab-tab-btn" data-tab="stock">Stock reference</button>
      </div>
      <div class="lab-tab-panel" data-tab-panel="ours">
        <div class="lab-demo" data-demo-id="appear-text" data-lazy-src="/assets/js/name-kinetic.js">
          <template data-demo-template="appear-text">
            <span class="name-kinetic-wrap"><span class="name-kinetic-plain" style="font-family:'Fraunces',Georgia,serif; font-size:2.5rem; font-weight:600;">Bhavesh</span></span>
          </template>
          <span class="name-kinetic-wrap"><span class="name-kinetic-plain" style="font-family:'Fraunces',Georgia,serif; font-size:2.5rem; font-weight:600;">Bhavesh</span></span>
          <div class="lab-demo-controls">
            <button class="lab-btn" data-replay="appear-text">Replay</button>
          </div>
        </div>
        <p class="lab-code-note">Shown here: the original inline version (<code>name-kinetic.js</code>). The site's current full-screen splash (<code>intro-sequence.js</code>) is the same grid mechanic, just built at a bigger scale with the word count computed from the viewport.</p>
        <div class="lab-card-actions">
          <button class="lab-copy-btn" data-copy-url="/assets/js/name-kinetic.js">Copy JS (inline version)</button>
          <button class="lab-copy-btn" data-copy-url="/assets/js/intro-sequence.js">Copy JS (full-screen version)</button>
        </div>
      </div>
      <div class="lab-tab-panel" data-tab-panel="stock" hidden>
        <details class="lab-code-details" open>
          <summary>View original component</summary>
          <pre class="lab-code" id="snippet-appear-text-stock"><code>{% raw %}// Appear Text — Originkit
// Using component defaults.
"use client";

import * as React from "react";
import { useMemo } from "react";
import { motion } from "framer-motion";

type Transition = {
    type?: string;
    stiffness?: number;
    damping?: number;
    mass?: number;
    ease?: string;
    duration?: number;
};

type Props = {
    text?: string;
    font?: React.CSSProperties;
    textColor?: string;
    backgroundColor?: string;
    rowCount?: number;
    repeatCount?: number;
    rowGap?: number;
    wordGap?: number;
    expandDurationSec?: number;
    holdDurationSec?: number;
    horizontalShiftPx?: number;
    zoomScalePct?: number;
    transition?: Transition;
    style?: React.CSSProperties;
};

export default function KineticTextGrid(props: Props) {
    const {
        text = "APPEAR TEXT",
        font = {
            fontFamily: "Inter",
            fontWeight: 700,
            fontSize: 64,
            lineHeight: "1.5em",
            letterSpacing: "0em",
            textAlign: "left",
        },
        textColor = "#FFFFFF",
        backgroundColor = "#000000",
        rowCount = 5,
        repeatCount = 5,
        rowGap = 16,
        wordGap = 24,
        expandDurationSec = 1,
        holdDurationSec = 1,
        horizontalShiftPx = 80,
        zoomScalePct = 115,
        transition = {
            type: "tween",
            stiffness: 800,
            damping: 60,
            mass: 1,
            ease: "easeInOut",
            duration: 1,
        },
        style,
    } = props;

    // Keep counts odd for an exact geometric center
    const safeRowCount = rowCount % 2 === 0 ? rowCount + 1 : rowCount;
    const centerRowIndex = Math.floor(safeRowCount / 2);
    const safeRepeatCount =
        repeatCount % 2 === 0 ? repeatCount + 1 : repeatCount;
    const centerWordIndex = Math.floor(safeRepeatCount / 2);

    const rows = useMemo(
        () =&gt; Array.from({ length: safeRowCount }, (_, i) =&gt; i),
        [safeRowCount]
    );
    const words = useMemo(
        () =&gt; Array.from({ length: safeRepeatCount }, (_, i) =&gt; i),
        [safeRepeatCount]
    );

    const fontStyles = (font ?? {}) as React.CSSProperties;
    const maxZoomScale = zoomScalePct / 100;

    // How offset the grid is at rest, as a fraction of the full drift.
    // &gt; 0 so rows are always staggered (never a flat, aligned grid).
    const HOME_FACTOR = 0.4;

    const ease = (transition as any)?.ease ?? "easeInOut";

    // ---- Timeline (seconds) — no gap between the in-beat and the wipe ----
    const motionSec = Math.max(0.1, expandDurationSec);
    const holdSec = Math.max(0, holdDurationSec);

    const tIn = motionSec; // zoomed + spread (all visible)
    const tWipe = tIn + motionSec; // wiped; one word left, centered, scale 1
    const tWord = tWipe + holdSec; // single-word hold ends
    const tReset = tWord + 0.4; // non-center rows back to home (hidden)
    const tReveal = tReset + motionSec * 0.7;
    const total = tReveal + Math.max(0.2, holdSec * 0.4);
    const n = (t: number) =&gt; t / total;

    const seq = (times: number[]) =&gt; ({
        duration: total,
        times,
        ease,
        repeat: Infinity,
    });

    const VISIBLE = "inset(0% 0% 0% 0%)";

    return (
        &lt;div
            style={{
                width: "100%",
                height: "100%",
                backgroundColor,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
                ...style,
            }}
        &gt;
            {/* Zoom in during the spread; ease back to scale 1 during the wipe
                so the surviving word settles at normal size */}
            &lt;motion.div
                animate={{ scale: [1, maxZoomScale, 1, 1] }}
                transition={seq([0, n(tIn), n(tWipe), 1])}
                style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: rowGap,
                    position: "relative",
                    willChange: "transform",
                }}
            &gt;
                {rows.map((rowIndex) =&gt; {
                    const isCenterRow = rowIndex === centerRowIndex;
                    const distanceFromCenterY = rowIndex - centerRowIndex;
                    const direction = rowIndex % 2 === 0 ? 1 : -1;

                    const speedMultiplier =
                        0.7 + (Math.abs(distanceFromCenterY) % 3) * 0.45;
                    const driftFull =
                        direction * horizontalShiftPx * speedMultiplier;
                    const driftHome = driftFull * HOME_FACTOR;

                    const wipeLTR = rowIndex % 2 === 0;
                    const hidden = wipeLTR
                        ? "inset(0% 0% 0% 100%)"
                        : "inset(0% 100% 0% 0%)";

                    // Center row: home → spread → center (during wipe) → hold
                    // centered → back to home. Others: home → spread → hold →
                    // back to home (hidden), never touching 0.
                    const xAnim = isCenterRow
                        ? {
                              values: [
                                  driftHome, driftFull, 0, 0, driftHome, driftHome,
                              ],
                              times: [0, n(tIn), n(tWipe), n(tReset), n(tReveal), 1],
                          }
                        : {
                              values: [
                                  driftHome, driftFull, driftFull, driftHome, driftHome,
                              ],
                              times: [0, n(tIn), n(tWord), n(tReset), 1],
                          };

                    return (
                        &lt;motion.div
                            key={rowIndex}
                            animate={{ x: xAnim.values }}
                            transition={seq(xAnim.times)}
                            style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: wordGap,
                                whiteSpace: "nowrap",
                                willChange: "transform",
                            }}
                        &gt;
                            {words.map((wordIndex) =&gt; {
                                const isCenterWord =
                                    isCenterRow &amp;&amp; wordIndex === centerWordIndex;

                                // The one word that survives — never wiped
                                if (isCenterWord) {
                                    return (
                                        &lt;span
                                            key={wordIndex}
                                            style={{
                                                color: textColor,
                                                lineHeight: 1,
                                                display: "inline-block",
                                                clipPath: VISIBLE,
                                                ...fontStyles,
                                            }}
                                        &gt;
                                            {text}
                                        &lt;/span&gt;
                                    );
                                }

                                const denom = Math.max(1, safeRepeatCount - 1);
                                const sweepT = wipeLTR
                                    ? wordIndex / denom
                                    : (safeRepeatCount - 1 - wordIndex) / denom;

                                const wipeWindow = tWipe - tIn;
                                const perWipe = wipeWindow * 0.5;
                                const wStartOut =
                                    tIn + sweepT * (wipeWindow - perWipe);
                                const wEndOut = wStartOut + perWipe;

                                const revealWindow = tReveal - tReset;
                                const perReveal = revealWindow * 0.5;
                                const wStartIn =
                                    tReset + sweepT * (revealWindow - perReveal);
                                const wEndIn = wStartIn + perReveal;

                                return (
                                    &lt;motion.span
                                        key={wordIndex}
                                        animate={{
                                            clipPath: [
                                                VISIBLE, VISIBLE, hidden, hidden, VISIBLE, VISIBLE,
                                            ],
                                        }}
                                        transition={seq([
                                            0, n(wStartOut), n(wEndOut), n(wStartIn), n(wEndIn), 1,
                                        ])}
                                        style={{
                                            color: textColor,
                                            lineHeight: 1,
                                            display: "inline-block",
                                            clipPath: VISIBLE,
                                            willChange: "clip-path",
                                            ...fontStyles,
                                        }}
                                    &gt;
                                        {text}
                                    &lt;/motion.span&gt;
                                );
                            })}
                        &lt;/motion.div&gt;
                    );
                })}
            &lt;/motion.div&gt;
        &lt;/div&gt;
    );
}
{% endraw %}</code></pre>
        </details>
        <div class="lab-card-actions">
          <button class="lab-copy-btn" data-copy-target="snippet-appear-text-stock">Copy TSX</button>
        </div>
      </div>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Scramble Text</h3>
      </div>
      <p class="lab-card-desc">Every character starts as a random same-case letter and locks to its real character in left-to-right order across a fixed duration. The real letter stays in place, hidden, and the random one is drawn over it, so lines never re-wrap while it runs. The reference's hover-triggered diffusion/wave re-glitching was cut on purpose: this runs on body copy meant to be read, and re-scrambling words under the cursor while someone reads would be a usability regression, not a flourish.</p>
      <div class="lab-tabs-nav">
        <button class="lab-tab-btn lab-tab-btn-active" data-tab="ours">Ours</button>
        <button class="lab-tab-btn" data-tab="stock">Stock reference</button>
      </div>
      <div class="lab-tab-panel" data-tab-panel="ours">
        <div class="lab-demo lab-demo-tall" style="display:block; padding:1.25rem;">
          <p class="hero-sub" style="max-width:none;"><span class="hero-sub-text" id="lab-scramble-target">I write backend systems for a living, and I'm a lot less organized about everything else.</span></p>
          <div class="lab-demo-controls">
            <button class="lab-btn" id="lab-scramble-replay">Replay</button>
          </div>
        </div>
        <script>
        (function () {
          var WIDTH_GROUPS = ["fijlrt", "abcdeghknopqsuvxyz", "mw", "IJL", "ABCDEFGHKNOPQRSTUVXYZ", "MW"];
          function randomGlitch(ch) {
            for (var i = 0; i < WIDTH_GROUPS.length; i++) {
              var pool = WIDTH_GROUPS[i];
              if (pool.indexOf(ch) > -1) return pool[Math.floor(Math.random() * pool.length)];
            }
            return ch;
          }
          function run() {
            var el = document.getElementById("lab-scramble-target");
            if (!el) return;
            var text = el.getAttribute("data-original") || el.textContent;
            el.setAttribute("data-original", text);
            el.textContent = "";
            var tokens = text.match(/\s+|\S+/g) || [];
            var chars = [];
            tokens.forEach(function (tok) {
              if (/^\s+$/.test(tok)) { el.appendChild(document.createTextNode(tok)); return; }
              for (var i = 0; i < tok.length; i++) {
                var span = document.createElement("span");
                span.className = "scramble-char is-scrambling";
                span.textContent = tok[i];
                span.setAttribute("data-g", randomGlitch(tok[i]));
                el.appendChild(span);
                chars.push({ span: span, real: tok[i], locked: false, lockAt: 0 });
              }
            });
            var total = Math.max(1, chars.length);
            chars.forEach(function (c, i) { c.lockAt = (i + 1) / total; });
            var startTime = null;
            function tick(now) {
              if (startTime === null) startTime = now;
              var progress = Math.min(1, (now - startTime) / 1400);
              var allLocked = true;
              for (var i = 0; i < chars.length; i++) {
                var c = chars[i];
                if (c.locked) continue;
                if (progress >= c.lockAt) { c.span.classList.remove("is-scrambling"); c.locked = true; }
                else { allLocked = false; if (Math.random() < 0.35) c.span.setAttribute("data-g", randomGlitch(c.real)); }
              }
              if (!allLocked) requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
          }
          document.getElementById("lab-scramble-replay").addEventListener("click", run);
          if ("IntersectionObserver" in window) {
            var io = new IntersectionObserver(function (entries) {
              entries.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); run(); } });
            }, { threshold: 0.3 });
            io.observe(document.getElementById("lab-scramble-target"));
          } else { run(); }
        })();
        </script>
        <div class="lab-card-actions">
          <button class="lab-copy-btn" data-copy-url="/assets/js/scramble-intro.js">Copy JS</button>
          <button class="lab-copy-btn" data-copy-target="snippet-scramble-css">Copy CSS</button>
        </div>
        <details class="lab-code-details">
          <summary>View CSS</summary>
          <pre class="lab-code" id="snippet-scramble-css"><code>.scramble-char.is-scrambling {
  position: relative;
  -webkit-text-fill-color: transparent;
}

.scramble-char.is-scrambling::after {
  content: attr(data-g);
  content: attr(data-g) / "";
  position: absolute;
  left: 0;
  top: 0;
  line-height: normal;
  -webkit-text-fill-color: currentColor;
}</code></pre>
        </details>
      </div>
      <div class="lab-tab-panel" data-tab-panel="stock" hidden>
        <details class="lab-code-details" open>
          <summary>View original component</summary>
          <pre class="lab-code" id="snippet-scramble-text-stock"><code>{% raw %}// Scramble Text — Originkit
// Originkit — props baked into the default export.
"use client"

import { useState, useEffect, useRef, useLayoutEffect, Fragment } from "react"

const GLITCH_CHARS_UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
const GLITCH_CHARS_LOWER = "abcdefghijklmnopqrstuvwxyz"
const WAVE_CURSOR_CHARS = "░▒▓█"

function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
    const cx = 3 * x1
    const bx = 3 * (x2 - x1) - cx
    const ax = 1 - cx - bx
    const cy = 3 * y1
    const by = 3 * (y2 - y1) - cy
    const ay = 1 - cy - by
    const sampleX = (t: number) =&gt; ((ax * t + bx) * t + cx) * t
    const sampleY = (t: number) =&gt; ((ay * t + by) * t + cy) * t
    const sampleDX = (t: number) =&gt; (3 * ax * t + 2 * bx) * t + cx
    return (x: number) =&gt; {
        let t = x
        for (let i = 0; i &lt; 8; i++) {
            const dx = sampleX(t) - x
            const d = sampleDX(t)
            if (Math.abs(dx) &lt; 1e-6) break
            if (d === 0) break
            t -= dx / d
        }
        return sampleY(Math.max(0, Math.min(1, t)))
    }
}

function makeEaseFn(ease: any): (t: number) =&gt; number {
    if (Array.isArray(ease) &amp;&amp; ease.length === 4)
        return cubicBezier(ease[0], ease[1], ease[2], ease[3])
    switch (ease) {
        case "linear": return (t) =&gt; t
        case "easeIn": return (t) =&gt; t * t
        case "easeOut": return (t) =&gt; 1 - (1 - t) * (1 - t)
        case "easeInOut":
            return (t) =&gt; (t &lt; 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t))
        default:
            return (t) =&gt; 1 - (1 - t) * (1 - t)
    }
}

type EnterMode = "none" | "oneLine" | "multiLine" | "random"
type HoverMode =
    | "none"
    | "diffusionOneLine"
    | "diffusionMultiLine"
    | "waveOneLine"
    | "waveMultiLine"
type CharState = { char: string; locked: boolean; flickering: boolean }
type WordEntry = { text: string; gap: string; pi: number; wiInPara: number; globalWi: number }
type CharInfo = { id: string; cx: number; lineTop: number }

/**
 * @framerSupportedLayoutWidth fixed
 * @framerSupportedLayoutHeight fixed
 * @framerIntrinsicWidth 1020
 * @framerIntrinsicHeight 240
 */
function __OriginkitBase_GlitchCharReveal(props: any) {
    props = { ...COMPONENT_DEFAULTS, ...props }
    const { words, enterAnimation, hoverAnimation, color, font, tag } = props
    const Tag = (tag ?? "p") as any
    const glitchColor = color

    // ── Enter props ──────────────────────────────────────────────────────
    const enterMode: EnterMode = enterAnimation?.mode ?? "oneLine"
    const enterEase: any = enterAnimation?.ease ?? { type: "tween", duration: 2, ease: "easeOut" }
    const enterDuration: number = enterEase?.duration ?? 2
    const enterEaseCurve: any = enterEase?.ease ?? "easeOut"
    const enterScrambleIntensity: number = enterAnimation?.scrambleIntensity ?? 50
    const enterReplay: boolean = enterAnimation?.replay ?? false
    const enterPosition: string = enterAnimation?.position ?? "above"
    const enterRestState: string = enterAnimation?.restState ?? "solid"
    const enterFlickerEnabled: boolean = enterAnimation?.flickerEnabled ?? false
    const enterFlickerColor: string = enterAnimation?.flickerColor ?? "#ff4400"
    const enterFlickerIntensity: number = enterAnimation?.flickerIntensity ?? 50
    const enterFlickerSpeed: number = enterAnimation?.flickerSpeed ?? 10

    // ── Hover props ──────────────────────────────────────────────────────
    const hoverType: string = hoverAnimation?.type ?? "none"
    const hoverLines: string = hoverAnimation?.lines ?? "oneLine"
    const hoverMode: HoverMode =
        hoverType === "diffusion"
            ? hoverLines === "oneLine" ? "diffusionOneLine" : "diffusionMultiLine"
            : hoverType === "wave"
              ? hoverLines === "oneLine" ? "waveOneLine" : "waveMultiLine"
              : "none"

    const hoverRadius: number = hoverAnimation?.radius ?? 2
    const hoverCollapse: boolean = hoverAnimation?.collapse ?? false
    const hoverCollapseTime: number = hoverAnimation?.collapseTime ?? 1
    const hoverGlitchChars: string = hoverAnimation?.glitchChars ?? "abcdefghijklmnopqrstuvwxyz"
    const hoverGlitchShuffle: boolean = hoverAnimation?.glitchShuffle ?? true
    const hoverFlickerEnabled: boolean = hoverAnimation?.flickerEnabled ?? false
    const hoverFlickerColor: string = hoverAnimation?.flickerColor ?? "#ff4400"
    const hoverFlickerIntensity: number = hoverAnimation?.flickerIntensity ?? 50
    const hoverFlickerSpeed: number = hoverAnimation?.flickerSpeed ?? 10
    const waveEase: any = hoverAnimation?.waveEase ?? { type: "tween", duration: 1.5, ease: "linear" }
    const waveDuration: number = waveEase?.duration ?? 1.5
    const waveEaseCurve: any = waveEase?.ease ?? "linear"
    const waveShuffleLimitEnabled: boolean = hoverAnimation?.waveShuffleLimitEnabled ?? false
    const waveShuffleLimitValue: number = hoverAnimation?.waveShuffleLimitValue ?? 10

    // ── Font ─────────────────────────────────────────────────────────────
    const typeface = font
    const textAlign: string = (typeface as any)?.textAlign ?? "left"
    const spanStyle = typeface
        ? Object.fromEntries(Object.entries(typeface).filter(([k]) =&gt; k !== "textAlign"))
        : {}

    // Split into words while preserving the exact whitespace run that precedes
    // each word (gap). Spaces are kept verbatim — rendered, counted in layout,
    // but never scrambled or hovered.
    const paragraphs: { text: string; gap: string }[][] = (words as string)
        .split("\n")
        .map((line) =&gt; {
            const tokens = line.match(/\s+|\S+/g) ?? []
            const out: { text: string; gap: string }[] = []
            let pendingGap = ""
            for (const tok of tokens) {
                if (/^\s+$/.test(tok)) pendingGap += tok
                else { out.push({ text: tok, gap: pendingGap }); pendingGap = "" }
            }
            return out
        })
        .filter((p) =&gt; p.length &gt; 0)

    const allWords: WordEntry[] = []
    paragraphs.forEach((paraWords, pi) =&gt; {
        paraWords.forEach(({ text, gap }, wiInPara) =&gt; {
            allWords.push({ text, gap, pi, wiInPara, globalWi: allWords.length })
        })
    })

    // ── Refs ─────────────────────────────────────────────────────────────
    const containerRef = useRef&lt;HTMLDivElement | null&gt;(null)
    const ghostRefs = useRef&lt;(HTMLSpanElement | null)[]&gt;([])
    const charRefs = useRef&lt;Record&lt;string, HTMLSpanElement | null&gt;&gt;({})

    const hoverModeRef = useRef(hoverMode)
    const hoverRadiusRef = useRef(hoverRadius)
    // ...remaining hover-prop refs mirrored the same way (omitted here for
    // length; each prop above gets a matching useRef + a useEffect syncing
    // it whenever the prop changes, so the mouse-move handler below always
    // reads current values without re-subscribing).

    // ── State ────────────────────────────────────────────────────────────
    const [lineGroups, setLineGroups] = useState&lt;number[][]&gt;([])
    const [displays, setDisplays] = useState&lt;Record&lt;string, CharState&gt;&gt;({})
    const [placedChars, setPlacedChars] = useState&lt;Record&lt;number, number[]&gt;&gt;({})
    const [shouldAnimate, setShouldAnimate] = useState(false)
    const [enterAnimComplete, setEnterAnimComplete] = useState(false)
    const [hoverDisplays, setHoverDisplays] = useState&lt;Record&lt;string, string&gt;&gt;({})
    const [hoverFlickerSet, setHoverFlickerSet] = useState&lt;Set&lt;string&gt;&gt;(new Set())

    const hasPlayedRef = useRef(false)

    // ── Line detection: measures each word's ghost span to group words into
    // visual lines (needed because "oneLine" mode reveals line by line) ────
    const detectLines = () =&gt; {
        const allLines: number[][] = []
        paragraphs.forEach((_, pi) =&gt; {
            const paraEntries = allWords.filter((w) =&gt; w.pi === pi)
            const measured = paraEntries
                .map((w) =&gt; ({
                    globalWi: w.globalWi,
                    top: ghostRefs.current[w.globalWi]
                        ? Math.round(ghostRefs.current[w.globalWi]!.getBoundingClientRect().top)
                        : -1,
                }))
                .filter((m) =&gt; m.top &gt;= 0)
            const tops = [...new Set(measured.map((m) =&gt; m.top))].sort((a, b) =&gt; a - b)
            tops.forEach((top) =&gt;
                allLines.push(measured.filter((m) =&gt; m.top === top).map((m) =&gt; m.globalWi))
            )
        })
        setLineGroups(allLines)
    }

    useLayoutEffect(() =&gt; { detectLines() }, [words, font])
    useEffect(() =&gt; {
        const el = containerRef.current
        if (!el) return
        const obs = new ResizeObserver(() =&gt; detectLines())
        obs.observe(el)
        return () =&gt; obs.disconnect()
    }, [])

    // ── IntersectionObserver — plays the enter animation once the
    // component's chosen anchor (above/middle/below) scrolls into view;
    // replay re-arms it on re-entry ──────────────────────────────────────
    useEffect(() =&gt; {
        if (enterMode === "none") return
        const el = containerRef.current
        if (!el) return
        let threshold = 0
        if (enterPosition === "middle") threshold = 0.5
        else if (enterPosition === "below") threshold = 1.0
        const obs = new IntersectionObserver(
            ([entry]) =&gt; {
                if (entry.isIntersecting) {
                    if (!hasPlayedRef.current) {
                        hasPlayedRef.current = true
                        setShouldAnimate(true)
                        if (!enterReplay) obs.disconnect()
                    }
                } else if (enterReplay) {
                    hasPlayedRef.current = false
                    setShouldAnimate(false)
                    setDisplays({})
                    setPlacedChars({})
                    setEnterAnimComplete(false)
                }
            },
            { threshold }
        )
        obs.observe(el)
        return () =&gt; obs.disconnect()
    }, [enterMode, lineGroups, enterReplay, enterPosition])

    // ── Enter animation: schedule every character's scramble→lock across a
    // fixed total duration, sequential (oneLine), per-line-parallel
    // (multiLine), or fully shuffled (random) ───────────────────────────
    useEffect(() =&gt; {
        if (enterMode === "none" || !shouldAnimate || lineGroups.length === 0) return
        let cancelled = false
        setDisplays({})
        setPlacedChars({})
        setEnterAnimComplete(false)

        const durationMs = enterDuration * 1000
        const sequentialSteps = Math.max(1, allWords.reduce((s, w) =&gt; s + w.text.length, 0))
        const animStart = performance.now()
        const animEndTime = animStart + durationMs
        const easeFn = makeEaseFn(enterEaseCurve)
        const targetAt = (step: number) =&gt; animStart + durationMs * easeFn(step / sequentialSteps)

        const nextGlitchChar = (char: string): string =&gt; {
            const isLower = char === char.toLowerCase() &amp;&amp; char !== char.toUpperCase()
            const pool = isLower ? GLITCH_CHARS_LOWER : GLITCH_CHARS_UPPER
            return pool[Math.floor(Math.random() * pool.length)]
        }
        const sleep = (ms: number) =&gt; new Promise&lt;void&gt;((r) =&gt; setTimeout(r, Math.max(0, ms)))

        const animateChar = async (globalWi: number, ci: number, char: string, targetEnd: number) =&gt; {
            if (cancelled) return
            const id = `${globalWi}-${ci}`
            if (char === "." || char === " ") {
                setDisplays((p) =&gt; ({ ...p, [id]: { char, locked: true, flickering: false } }))
                await sleep(targetEnd - performance.now())
                return
            }
            const scrambleIntensity = Math.max(0, Math.min(100, enterScrambleIntensity))
            const desiredFrames = scrambleIntensity === 0 ? 0
                : 1 + Math.floor(Math.random() * Math.round(scrambleIntensity / 7))
            const window = targetEnd - performance.now()
            const minDelay = 15
            const maxFitFrames = Math.max(1, Math.floor((window * 0.8) / minDelay))
            const glitchFrames = Math.min(desiredFrames, maxFitFrames)
            const glitchDelay = glitchFrames &gt; 0
                ? Math.max(minDelay, Math.floor((window * 0.8) / glitchFrames))
                : minDelay
            for (let i = 0; i &lt; glitchFrames; i++) {
                if (cancelled) return
                setDisplays((p) =&gt; ({ ...p, [id]: { char: nextGlitchChar(char), locked: false, flickering: false } }))
                await sleep(glitchDelay)
                if (cancelled) return
            }
            setDisplays((p) =&gt; ({ ...p, [id]: { char, locked: true, flickering: false } }))
            await sleep(targetEnd - performance.now())
        }

        const run = async () =&gt; {
            if (enterMode === "oneLine") {
                let idx = 0
                for (const group of lineGroups)
                    for (const gWi of group) {
                        if (cancelled) return
                        const word = allWords[gWi].text
                        for (let ci = 0; ci &lt; word.length; ci++) {
                            await animateChar(gWi, ci, word[ci], targetAt(++idx))
                        }
                    }
            }
            // multiLine / random modes follow the same per-character
            // animateChar call, just choosing a different traversal order
            // and per-group timing window (omitted here for length).
        }

        ;(async () =&gt; { await run(); if (!cancelled) setEnterAnimComplete(true) })()
        return () =&gt; { cancelled = true }
    }, [lineGroups, enterMode, enterScrambleIntensity, enterDuration, enterEaseCurve, shouldAnimate])

    // ── Hover: diffusion (radius of glitch chars around the cursor) and
    // wave (a single sweeping "cursor" of glitch chars per line) modes ───
    // (buildHoverDisplays / startLineWave / handleMouseMove implementations
    // omitted here for length — each line/word position is measured via
    // charRefs.getBoundingClientRect() on pointermove, then a radius or a
    // rAF-driven sweep picks which character ids get a random glitch char
    // in hoverDisplays for that frame.)

    const isInsertEnter = enterMode === "oneLine" || enterMode === "multiLine"

    return (
        &lt;div
            ref={containerRef}
            style={{
                width: "100%", height: "100%", position: "relative",
                display: "flex", flexDirection: "column", justifyContent: "center",
                gap: "0.1em", background: "transparent", overflow: "hidden",
            }}
        &gt;
            {paragraphs.map((_, pi) =&gt; {
                const paraEntries = allWords.filter((w) =&gt; w.pi === pi)
                return (
                    &lt;Tag key={pi} style={{ position: "relative", width: "100%", margin: 0, padding: 0 }}&gt;
                        {/* Hidden ghost copy — measures line breaks without being seen */}
                        &lt;div style={{ position: "absolute", top: 0, left: 0, width: "100%", visibility: "hidden", pointerEvents: "none", textAlign: textAlign as any }}&gt;
                            {paraEntries.map((wordEntry) =&gt; (
                                &lt;Fragment key={wordEntry.globalWi}&gt;
                                    {wordEntry.gap &amp;&amp; &lt;span style={{ ...spanStyle, letterSpacing: "0.05em", whiteSpace: "pre" }}&gt;{wordEntry.gap}&lt;/span&gt;}
                                    &lt;span ref={(el) =&gt; { ghostRefs.current[wordEntry.globalWi] = el }} style={{ ...spanStyle, letterSpacing: "0.05em", display: "inline-block", whiteSpace: "nowrap" }}&gt;{wordEntry.text}&lt;/span&gt;
                                &lt;/Fragment&gt;
                            ))}
                        &lt;/div&gt;

                        &lt;div style={{ width: "100%", textAlign: textAlign as any }}&gt;
                            {paraEntries.map((wordEntry) =&gt; (
                                &lt;Fragment key={wordEntry.globalWi}&gt;
                                    {wordEntry.gap &amp;&amp; &lt;span style={{ ...spanStyle, letterSpacing: "0.05em", color, whiteSpace: "pre" }}&gt;{wordEntry.gap}&lt;/span&gt;}
                                    &lt;span style={{ display: "inline-block", whiteSpace: "nowrap" }}&gt;
                                        {wordEntry.text.split("").map((char, ci) =&gt; {
                                            const id = `${wordEntry.globalWi}-${ci}`
                                            const hoverChar = hoverDisplays[id]
                                            const enterState = displays[id]
                                            const isHF = hoverFlickerSet.has(id)
                                            let displayChar = char, charColor = color

                                            if (hoverChar !== undefined) {
                                                displayChar = hoverChar
                                                charColor = isHF &amp;&amp; hoverFlickerEnabled ? hoverFlickerColor : glitchColor
                                            } else if (isHF &amp;&amp; hoverFlickerEnabled) {
                                                charColor = hoverFlickerColor
                                            } else if (enterMode !== "none") {
                                                if (!enterState) {
                                                    charColor = !shouldAnimate &amp;&amp; enterRestState === "solid" ? color : "transparent"
                                                } else {
                                                    displayChar = enterState.char
                                                    charColor = enterState.flickering
                                                        ? (enterFlickerEnabled ? enterFlickerColor : color)
                                                        : (enterState.locked ? color : glitchColor)
                                                }
                                            }

                                            const hideChar = isInsertEnter &amp;&amp; shouldAnimate &amp;&amp; !enterAnimComplete &amp;&amp; !enterState &amp;&amp; hoverChar === undefined

                                            return (
                                                &lt;span key={ci} ref={(el) =&gt; { charRefs.current[id] = el }}
                                                    style={{ ...spanStyle, letterSpacing: "0.05em", color: charColor, display: hideChar ? "none" : undefined }}&gt;
                                                    {displayChar}
                                                &lt;/span&gt;
                                            )
                                        })}
                                    &lt;/span&gt;
                                &lt;/Fragment&gt;
                            ))}
                        &lt;/div&gt;
                    &lt;/Tag&gt;
                )
            })}
        &lt;/div&gt;
    )
}

const COMPONENT_DEFAULTS = {
    words: "Scramble Text",
    enterAnimation: {
        mode: "oneLine", restState: "solid", replay: true, position: "above",
        scrambleIntensity: 100, ease: { type: "tween", duration: 2, ease: "linear" },
        flickerEnabled: true, flickerColor: "#333333", flickerIntensity: 84, flickerSpeed: 10,
    },
    hoverAnimation: {
        type: "diffusion", lines: "oneLine", radius: 2, collapse: false, collapseTime: 1,
        glitchChars: "abcdefghijklmnopqrstuvwxyz", glitchShuffle: true,
        flickerEnabled: false, flickerColor: "#ff4400", flickerIntensity: 50, flickerSpeed: 10,
        waveEase: { type: "tween", duration: 1.5, ease: "linear" },
        waveShuffleLimitEnabled: false, waveShuffleLimitValue: 10,
    },
    color: "#ffffff",
    font: { fontFamily: "Inter", variant: "Bold", fontSize: 120, lineHeight: "1em", letterSpacing: "2em" },
    tag: "p",
}

export default function GlitchCharReveal(props: Record&lt;string, unknown&gt;) {
  return &lt;__OriginkitBase_GlitchCharReveal {...props} /&gt;
}
{% endraw %}</code></pre>
        </details>
        <div class="lab-card-actions">
          <button class="lab-copy-btn" data-copy-target="snippet-scramble-text-stock">Copy TSX</button>
        </div>
      </div>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Text Emerge</h3>
      </div>
      <p class="lab-card-desc">Words fade in from a small, blurred speck, one after another. I passed on it for the homepage subhead (Scramble Text won), then used it on the résumé, where everything from the Summary down emerges as you scroll to it. The port drops GSAP: each word becomes a span with its own <code>transition-delay</code>, and an IntersectionObserver adds one class when its block comes into view.</p>
      <div class="lab-demo" style="padding:1.5rem;" data-demo-id="text-emerge" data-lazy-src="/assets/js/text-emerge.js">
        <template data-demo-template="text-emerge">
            <div class="resume-columns" style="display:block; max-width:440px; text-align:left;">
              <div class="resume-section" style="margin:0;">
                <p style="margin:0 0 0.5rem; font-family:var(--font-display); font-size:1.35rem; font-weight:700;">Every word arrives on its own.</p>
                <p style="margin:0;">Each one fades in from a small, blurred speck, a beat after the word before it, the moment its block scrolls into view.</p>
              </div>
            </div>
        </template>
            <div class="resume-columns" style="display:block; max-width:440px; text-align:left;">
              <div class="resume-section" style="margin:0;">
                <p style="margin:0 0 0.5rem; font-family:var(--font-display); font-size:1.35rem; font-weight:700;">Every word arrives on its own.</p>
                <p style="margin:0;">Each one fades in from a small, blurred speck, a beat after the word before it, the moment its block scrolls into view.</p>
              </div>
            </div>
        <div class="lab-demo-controls">
          <button class="lab-btn" data-replay="text-emerge">Replay</button>
        </div>
      </div>
      <p class="lab-code-note">Hit Replay to run it again. On the résumé, each job entry reveals on its own, so a long section doesn't fire all at once.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/text-emerge.js">Copy JS</button>
        <button class="lab-copy-btn" data-copy-target="snippet-text-emerge-css">Copy CSS</button>
      </div>
      <details class="lab-code-details">
        <summary>View CSS</summary>
        <pre class="lab-code" id="snippet-text-emerge-css"><code>.word {
  display: inline-block;
  opacity: 0;
  transform: scale(0.4);
  filter: blur(4px);
  transition: opacity 0.5s ease-out, transform 0.5s ease-out, filter 0.5s ease-out;
}

.emerge-in .word {
  opacity: 1;
  transform: scale(1);
  filter: blur(0);
}

.emerge-pending {
  opacity: 0;
  transform: translateY(16px);
  transition: opacity 0.6s ease-out, transform 0.6s ease-out;
}

.emerge-pending.emerge-in {
  opacity: 1;
  transform: translateY(0);
}

@media (prefers-reduced-motion: reduce) {
  .word,
  .emerge-pending {
    transition: none;
  }
}</code></pre>
      </details>
      <details class="lab-code-details" open style="margin: 0 var(--space-2) var(--space-2);">
        <summary>View original component</summary>
        <pre class="lab-code" id="snippet-text-emerge-stock"><code>{% raw %}// Text Emerge — Originkit
// Originkit — defaults rewritten to match preview.
"use client";

import * as React from "react";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";

type FontStyle = React.CSSProperties;

type TransitionValue = {
    type?: string;
    duration?: number;
    delay?: number;
    ease?: string | number[];
    staggerChildren?: number;
};

type StaggerFrom = "start" | "center" | "end" | "random";
type TextTag = "p" | "span" | "div" | "section";

type Props = {
    text?: string;
    font?: FontStyle;
    color?: string;

    staggerFrom?: StaggerFrom;
    tag?: TextTag;

    transition?: TransitionValue;
};

const mapEase = (ease: TransitionValue["ease"]): string =&gt; {
    if (typeof ease !== "string") return "power2.out";

    const easeMap: Record&lt;string, string&gt; = {
        linear: "none",
        easeIn: "power2.in",
        easeOut: "power2.out",
        easeInOut: "power2.inOut",
        circIn: "circ.in",
        circOut: "circ.out",
        circInOut: "circ.inOut",
        backIn: "back.in",
        backOut: "back.out(1.7)",
        backInOut: "back.inOut",
        anticipate: "back.out(1.7)",
    };

    return easeMap[ease] ?? ease;
};

export default function InkdropSpread({
    text = "We believe exceptional experiences begin with clarity, evolve through creativity, and are perfected through relentless attention to detail.",
    font = {
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: "70px",
        fontWeight: 600,
        letterSpacing: "-0.025em",
        lineHeight: "1.1em",
        textAlign: "left",
    },
    color = "#ffffff",

    staggerFrom = "center",
    tag = "section",

    transition = {
        type: "tween",
        duration: 0.5,
        delay: 0,
        ease: "easeOut",
        staggerChildren: 0.03,
    },
}: Props) {
    const containerRef = useRef&lt;HTMLElement&gt;(null);
    const words = text.trim().split(/\s+/).filter(Boolean);
    const textAlign =
        (font.textAlign as React.CSSProperties["textAlign"]) ?? "left";

    useEffect(() =&gt; {
        if (!containerRef.current) return;

        const wordEls = containerRef.current.querySelectorAll(".word");

        gsap.killTweensOf(wordEls);

        gsap.set(wordEls, {
            clearProps: "transform,opacity,filter",
        });

        gsap.from(wordEls, {
            opacity: 0,
            scale: 0,
            filter: "blur(4px)",

            duration: transition.duration ?? 0.5,
            delay: transition.delay ?? 0,
            stagger: {
                each: transition.staggerChildren ?? 0.03,
                from: staggerFrom,
            },
            ease: mapEase(transition.ease),
        });
    }, [text, staggerFrom, transition]);

    return React.createElement(
        tag,
        {
            ref: containerRef,
            style: {
                margin: 0,
                display: "block",
                width: "100%",
                whiteSpace: "pre-wrap",
                color,
                ...font,
                textAlign,
            },
        },
        words.map((word, index) =&gt; (
            &lt;React.Fragment key={`${word}-${index}`}&gt;
                &lt;span
                    className="word"
                    style={{
                        display: "inline-block",
                    }}
                &gt;
                    {word}
                &lt;/span&gt;
                {index &lt; words.length - 1 ? " " : null}
            &lt;/React.Fragment&gt;
        ))
    );
}
{% endraw %}</code></pre>
      </details>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-text-emerge-stock">Copy TSX</button>
      </div>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Text Fall</h3>
      </div>
      <p class="lab-card-desc">A canvas particle title: text sampled into a monospace-glyph mask, particles fall/scatter with gravity, then reassemble into the word. Runs on the résumé page's own heading. No stock reference kept for this one: the original pasted source wasn't retained verbatim, so only the shipped version is shown here.</p>
      <div class="lab-demo" data-demo-id="text-fall" data-lazy-src="/assets/js/text-fall.js">
        <template data-demo-template="text-fall">
          <div class="text-fall-heading" role="heading" aria-level="3" style="margin:0; width:100%; text-align:center;">
            <span class="text-fall-plain" style="font-family:'Fraunces',Georgia,serif; font-size:2.2rem;">Bhavesh Nakum</span>
            <span class="text-fall-root" aria-hidden="true"><canvas class="text-fall-canvas"></canvas></span>
          </div>
        </template>
        <div class="text-fall-heading" role="heading" aria-level="3" style="margin:0; width:100%; text-align:center;">
          <span class="text-fall-plain" style="font-family:'Fraunces',Georgia,serif; font-size:2.2rem;">Bhavesh Nakum</span>
          <span class="text-fall-root" aria-hidden="true"><canvas class="text-fall-canvas"></canvas></span>
        </div>
        <div class="lab-demo-controls">
          <button class="lab-btn" data-replay="text-fall">Replay</button>
        </div>
      </div>
      <p class="lab-code-note">Click the canvas to trigger the fall (that's <code>text-fall.js</code>'s own click handler). On load, <code>autoFall</code> starts the letters already fallen and raises them into the name once the heading scrolls into view.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/text-fall.js">Copy JS</button>
      </div>
    </div>

  </div>
</section>

<section class="lab-section">
  <div class="lab-section-head">
    <h2>Background &amp; Ambient Effects</h2>
    <p>The homepage's backdrop went through several complete identities before landing on the globe. All of them still work, just unplugged.</p>
  </div>
  <div class="lab-grid" data-liquid=".lab-card" data-liquid-popup="#lab-modal">

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Hero Blobs</h3>
      </div>
      <p class="lab-card-desc">Three blurred, drifting pastel circles with a subtle cursor-parallax shift on the whole group (<code>--mx</code>/<code>--my</code>, set on pointermove). Superseded by the glitter/globe combination, but the drift+parallax mechanic is an easy ambient-background pattern on its own.</p>
      <div class="lab-demo lab-demo-dark" data-blob-parallax>
        <div class="hero-blobs" aria-hidden="true" style="display:block;">
          <div class="blob blob-a"></div>
          <div class="blob blob-b"></div>
          <div class="blob blob-c"></div>
        </div>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-blobs">Copy HTML + CSS + JS</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-blobs"><code>&lt;div class="hero-blobs" aria-hidden="true"&gt;
  &lt;div class="blob blob-a"&gt;&lt;/div&gt;
  &lt;div class="blob blob-b"&gt;&lt;/div&gt;
  &lt;div class="blob blob-c"&gt;&lt;/div&gt;
&lt;/div&gt;

&lt;style&gt;
.hero-blobs {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  transform: translate(var(--mx, 0px), var(--my, 0px));
  transition: transform 0.4s ease-out;
}
.blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(70px);
  opacity: 0.4;
  animation: drift 20s ease-in-out infinite;
  will-change: transform;
}
.blob-a { width: 26rem; height: 26rem; background: #93c5fd; top: -8%; left: -10%; }
.blob-b { width: 22rem; height: 22rem; background: #fbbf24; bottom: -12%; right: -8%; animation-delay: -7s; }
.blob-c { width: 18rem; height: 18rem; background: #6ee7b7; top: 45%; left: 62%; animation-delay: -13s; }
@keyframes drift {
  0%, 100% { transform: translate(0, 0) scale(1); }
  33% { transform: translate(2rem, -2.5rem) scale(1.08); }
  66% { transform: translate(-1.5rem, 1.5rem) scale(0.95); }
}
@media (prefers-reduced-motion: reduce) {
  .blob { animation: none; }
  .hero-blobs { transition: none; }
}
&lt;/style&gt;

&lt;script&gt;
// Parallax: attach to whatever container should host the effect.
host.addEventListener("pointermove", function (e) {
  var r = host.getBoundingClientRect();
  var mx = ((e.clientX - r.left) / r.width - 0.5) * 24;
  var my = ((e.clientY - r.top) / r.height - 0.5) * 24;
  host.style.setProperty("--mx", mx.toFixed(1) + "px");
  host.style.setProperty("--my", my.toFixed(1) + "px");
});
&lt;/script&gt;</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Hero Stars</h3>
      </div>
      <p class="lab-card-desc">A plain CSS twinkling star field: small saturated dots with a soft glow, positions hand-placed via a Liquid loop rather than randomized (stable across page rebuilds). Superseded by the canvas-based Glitter effect, which covers the same role with actual motion.</p>
      <div class="lab-demo lab-demo-dark">
        <div class="hero-stars" aria-hidden="true" style="display:block;">
          <span class="hero-star" style="left:8%; top:14%;"></span>
          <span class="hero-star" style="left:18%; top:58%; animation-delay:0.35s;"></span>
          <span class="hero-star" style="left:24%; top:32%; animation-delay:0.7s;"></span>
          <span class="hero-star" style="left:31%; top:76%; animation-delay:1.05s;"></span>
          <span class="hero-star" style="left:37%; top:20%; animation-delay:1.4s;"></span>
          <span class="hero-star" style="left:44%; top:64%; animation-delay:1.75s;"></span>
          <span class="hero-star" style="left:52%; top:10%; animation-delay:2.1s;"></span>
          <span class="hero-star" style="left:58%; top:45%; animation-delay:2.45s;"></span>
          <span class="hero-star" style="left:64%; top:84%; animation-delay:2.8s;"></span>
          <span class="hero-star" style="left:70%; top:26%; animation-delay:3.15s;"></span>
          <span class="hero-star" style="left:76%; top:60%; animation-delay:3.5s;"></span>
          <span class="hero-star" style="left:82%; top:18%; animation-delay:3.85s;"></span>
          <span class="hero-star" style="left:88%; top:70%; animation-delay:4.2s;"></span>
          <span class="hero-star" style="left:93%; top:40%; animation-delay:4.55s;"></span>
        </div>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-stars">Copy HTML + CSS</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-stars"><code>&lt;div class="hero-stars" aria-hidden="true"&gt;
  &lt;span class="hero-star" style="left: 8%; top: 14%;"&gt;&lt;/span&gt;
  &lt;span class="hero-star" style="left: 18%; top: 58%; animation-delay: 0.35s;"&gt;&lt;/span&gt;
  &lt;!-- repeat with your own scattered left/top %s and staggered delays --&gt;
&lt;/div&gt;

&lt;style&gt;
.hero-stars { position: absolute; inset: 0; z-index: 0; overflow: hidden; pointer-events: none; }
.hero-star {
  position: absolute;
  width: 3px; height: 3px;
  border-radius: 50%;
  background: #60a5fa;
  box-shadow: 0 0 6px 1px rgba(96, 165, 250, 0.6);
  animation: star-twinkle 3.2s ease-in-out infinite;
}
.hero-star:nth-child(3n) { background: #f59e0b; box-shadow: 0 0 6px 1px rgba(245, 158, 11, 0.55); }
.hero-star:nth-child(3n + 1) { background: #34d399; box-shadow: 0 0 6px 1px rgba(52, 211, 153, 0.5); }
.hero-star:nth-child(4n) { width: 2px; height: 2px; }
@keyframes star-twinkle { 0%, 100% { opacity: 0.25; } 50% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .hero-star { animation: none; opacity: 0.5; }
}
&lt;/style&gt;</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Glitter</h3>
      </div>
      <p class="lab-card-desc">Canvas warp-tunnel: small colored particles streak outward from the center, giving a sense of gentle forward motion. Ported from a React/canvas component, transparent between frames so whatever's behind it (the globe) shows through everywhere except the particles.</p>
      <div class="lab-demo lab-demo-dark" data-demo-id="glitter" data-lazy-src="/assets/js/glitter.js">
        <template data-demo-template="glitter">
          <canvas class="hero-glitter" aria-hidden="true"></canvas>
        </template>
        <canvas class="hero-glitter" aria-hidden="true"></canvas>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/glitter.js">Copy JS</button>
      </div>
      <p class="lab-code-note">Markup: <code>&lt;canvas class="hero-glitter"&gt;&lt;/canvas&gt;</code>, absolutely positioned to fill its container.</p>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Beyond Horizon</h3>
      </div>
      <p class="lab-card-desc">A hand-rolled WebGL shader: an ambient glow like a sunrise over a planet's edge, with haze/rim lighting that responds to cursor position. Went through a full dark-theme phase before being remapped to render correctly on a light background. See the file's own comments for the remap math. Replaced by the Globe.</p>
      <div class="lab-demo lab-demo-dark" data-demo-id="beyond-horizon" data-lazy-src="/assets/js/beyond-horizon.js">
        <template data-demo-template="beyond-horizon">
          <div class="hero-glow" aria-hidden="true" style="position:absolute; inset:0;">
            <canvas class="hero-glow-canvas"></canvas>
          </div>
        </template>
        <div class="hero-glow" aria-hidden="true" style="position:absolute; inset:0;">
          <canvas class="hero-glow-canvas"></canvas>
        </div>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/beyond-horizon.js">Copy JS</button>
      </div>
      <p class="lab-code-note">Markup: <code>.hero-glow</code> (positioned container) wrapping <code>.hero-glow-canvas</code>.</p>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Globe</h3>
      </div>
      <p class="lab-card-desc">A hand-rolled WebGL rotating dot-sphere, no Three.js, by explicit choice. Dots trace real continent shapes from a land mask baked in at build time (Natural Earth data, rasterized once via a Python ray-casting script, no runtime fetch), with an amber marker. Drag with a mouse or trackpad to rotate; momentum decays before auto-rotate resumes. Touch doesn't drag it. On the real homepage that used to swallow the swipe gesture that opens the résumé/life pages, so touch input is ignored here and the sphere just auto-rotates on its own.</p>
      <div class="lab-demo lab-demo-tall" data-demo-id="globe" data-lazy-src="/assets/js/globe.js">
        <template data-demo-template="globe">
          <div class="hero-globe" aria-hidden="true" style="position:relative; width:min(70%,320px); left:auto; bottom:auto; transform:none;">
            <canvas class="hero-globe-canvas"></canvas>
          </div>
        </template>
        <div class="hero-globe" aria-hidden="true" style="position:relative; width:min(70%,320px); left:auto; bottom:auto; transform:none;">
          <canvas class="hero-globe-canvas"></canvas>
        </div>
        <div class="lab-demo-controls">
          <button class="lab-btn" data-replay="globe">Replay</button>
        </div>
      </div>
      <p class="lab-code-note">On the real site this sits <code>position:absolute</code>, half-clipped by an <code>overflow:hidden</code> hero. Try dragging it here with a mouse: same drag-to-rotate code, just laid out inline for this card. On a touchscreen it only auto-rotates, same as production.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/globe.js">Copy JS</button>
      </div>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Hero Hover Glow</h3>
      </div>
      <p class="lab-card-desc">A radial blue bloom behind the hero content, faded in via <code>:has()</code> whenever the Galaxy Button (further down this page) is hovered or focused, pure CSS, no JS. It was originally a dark dimming effect, inverted into a bloom once the homepage itself went dark for a stretch, then left in place once the Galaxy Button moved off the homepage entirely and into the résumé nav. The selector simply never matches anymore; the CSS is still real and still correct, just permanently dormant on this page.</p>
      <div class="lab-demo">
        <div class="hero-hover-glow" style="opacity:1;" aria-hidden="true"></div>
      </div>
      <p class="lab-code-note">Forced visible here since its real trigger (hovering the Galaxy Button inside <code>.hero</code>) doesn't exist on this page anymore. See the <code>:has()</code> selector in the code below.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-hero-hover-glow">Copy CSS</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-hero-hover-glow"><code>.hero-hover-glow {
  position: absolute;
  inset: 0;
  z-index: 0;
  background: radial-gradient(120% 90% at 50% 65%, rgba(29, 78, 216, 0.28), transparent 70%);
  opacity: 0;
  transition: opacity 0.4s ease;
  pointer-events: none;
}

@supports selector(:has(a)) {
  .hero:has(.trigger-el:hover, .trigger-el:focus-visible) .hero-hover-glow {
    opacity: 1;
  }
}</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Scroll Veil</h3>
      </div>
      <p class="lab-card-desc">A full-screen radial glow whose opacity tracked <code>--scroll-progress</code>, building visual anticipation as a visitor scrolled toward the (also deprecated) auto-navigate sentinel below the hero. Removed along with that whole scroll-to-enter mechanic once real visitors turned out not to commit to a long deliberate scroll. Nothing sets <code>--scroll-progress</code> anymore, so this permanently sits at <code>opacity: 0</code>.</p>
      <div class="lab-demo lab-demo-dark">
        <div class="scroll-veil" style="position:absolute; opacity:0.6;" aria-hidden="true"></div>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-scroll-veil">Copy CSS</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-scroll-veil"><code>.scroll-veil {
  position: fixed;
  inset: 0;
  z-index: 5;
  background: radial-gradient(circle at 50% 100%, rgba(29, 78, 216, 0.4), transparent 70%);
  opacity: var(--scroll-progress, 0); /* set by a scroll listener, 0 → 1 */
  pointer-events: none;
}</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Black Hole (Lite)</h3>
      </div>
      <p class="lab-card-desc">The background of <code>/life/</code>: a black hole whose glowing disk is bent by real gravitational lensing. Tracing light through curved space is expensive, so this version does it once into a small buffer, then only re-shades that buffer each frame, and it stops drawing whenever it's off screen. It's written against raw WebGPU, with no libraries.</p>
      <div class="lab-demo lab-demo-dark" style="padding:0; min-height:260px;" data-demo-id="black-hole-lite">
        <template data-demo-template="black-hole-lite">
          <iframe src="/lab-frame.html?demo=black-hole-lite" style="width:100%; height:260px; border:0; display:block;" title="Black Hole (Lite) demo"></iframe>
        </template>
        <button class="lab-btn lab-start-btn" data-replay="black-hole-lite">Start the demo</button>
      </div>
      <p class="lab-code-note">It runs on your graphics card, so it waits for you to press Start. It needs a browser with WebGPU.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/black-hole-lite.js">Copy JS</button>
      </div>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Black Hole (Raymarched)</h3>
      </div>
      <p class="lab-card-desc">This was the first black hole on <code>/life/</code>, and I retired it for being slow. It traced every pixel's path through curved space on every frame: 256 steps per pixel, 60 times a second. It looked sharper than the lite version, but it made the whole page lag.</p>
      <div class="lab-demo lab-demo-dark" style="padding:0; min-height:260px;" data-demo-id="black-hole">
        <template data-demo-template="black-hole">
          <iframe src="/lab-frame.html?demo=black-hole" style="width:100%; height:260px; border:0; display:block;" title="Black Hole (Raymarched) demo"></iframe>
        </template>
        <button class="lab-btn lab-start-btn" data-replay="black-hole">Start the demo</button>
      </div>
      <p class="lab-code-note">It runs on your graphics card, so it waits for you to press Start. It needs a browser with WebGPU.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/black-hole.js">Copy JS</button>
      </div>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Accretion Disc</h3>
      </div>
      <p class="lab-card-desc">Before the black holes, <code>/life/</code> had this: about 200,000 points orbiting a shaded core in WebGL, with spiral arms that follow real orbital physics. I ported it from an Originkit component and left its shaders nearly unchanged, then swapped it out when I wanted a black hole that actually bends light.</p>
      <div class="lab-demo lab-demo-dark" style="padding:0; min-height:260px;" data-demo-id="accretion-disc">
        <template data-demo-template="accretion-disc">
          <iframe src="/lab-frame.html?demo=accretion-disc" style="width:100%; height:260px; border:0; display:block;" title="Accretion Disc demo"></iframe>
        </template>
        <button class="lab-btn lab-start-btn" data-replay="accretion-disc">Start the demo</button>
      </div>
      <p class="lab-code-note">It runs on your graphics card, so it waits for you to press Start.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/accretion-disc.js">Copy JS</button>
      </div>
    </div>

  </div>
</section>

<section class="lab-section">
  <div class="lab-section-head">
    <h2>Hints &amp; Micro-interactions</h2>
    <p>Small, quiet signals: a lot of iteration on "just barely enough" for each of these.</p>
  </div>
  <div class="lab-grid" data-liquid=".lab-card" data-liquid-popup="#lab-modal">

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Spotlight Text</h3>
      </div>
      <p class="lab-card-desc">A flashlight sweep: text is fully transparent at rest, and a small circle of full brightness follows the cursor via a <code>mask-image</code> radial-gradient tied to <code>--spot-x</code>/<code>--spot-y</code>. Two identical text layers (dim + bright) have to share every font metric: a weight mismatch between them is what "misaligned" looked like the one time it broke.</p>
      <div class="lab-demo" style="padding:2rem;">
        <a class="spotlight-text" href="#" onclick="return false;" data-spotlight style="position:relative; max-width:none;">
          <span class="spotlight-dim">I left the interesting parts out of the résumé.</span>
          <span class="spotlight-bright" aria-hidden="true">I left the interesting parts out of the résumé.</span>
        </a>
      </div>
      <p class="lab-code-note">Move your cursor over the text. It rests as a faint trace here so you can find it; on the homepage it stays fully invisible until the cursor lands on it. Touch screens can't hover, so they get the plain text. The mask needs no JS beyond setting <code>--spot-x</code>/<code>--spot-y</code> on pointermove.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-spotlight">Copy HTML + CSS + JS</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-spotlight"><code>&lt;a class="spotlight-text" href="/wherever"&gt;
  &lt;span class="spotlight-dim"&gt;Your text here.&lt;/span&gt;
  &lt;span class="spotlight-bright" aria-hidden="true"&gt;Your text here.&lt;/span&gt;
&lt;/a&gt;

&lt;style&gt;
@property --spot-size {
  syntax: "&lt;length&gt;";
  inherits: true;
  initial-value: 0px;
}
.spotlight-text { position: relative; display: inline-block; } /* the bright layer sits on top of this box */
.spotlight-dim, .spotlight-bright { display: block; margin: 0; font: inherit; }
.spotlight-dim { color: transparent; } /* or var(--muted) if you want a faint fallback */
.spotlight-bright {
  display: block;
  position: absolute;
  inset: 0;
  color: #12181f;
  pointer-events: none;
  --spot-size: 0px;
  transition: --spot-size 0.3s ease;
  mask-image: radial-gradient(circle var(--spot-size) at var(--spot-x, 50%) var(--spot-y, 50%), black, black 55%, transparent 100%);
}
.spotlight-text:hover .spotlight-bright,
.spotlight-text:focus-visible .spotlight-bright { --spot-size: 140px; }
&lt;/style&gt;

&lt;script&gt;
var el = document.querySelector(".spotlight-text");
if (matchMedia("(hover: hover)").matches) {
  el.addEventListener("pointermove", function (e) {
    var r = el.getBoundingClientRect();
    el.style.setProperty("--spot-x", (e.clientX - r.left) + "px");
    el.style.setProperty("--spot-y", (e.clientY - r.top) + "px");
  });
}
&lt;/script&gt;</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Page Corner</h3>
      </div>
      <p class="lab-card-desc">A fluttering folded-paper corner hinting at a page underneath. Two triangles clipped with <code>clip-path: polygon()</code>, the top one gently flutters via a rotate/scale keyframe and peels back further on hover.</p>
      <div class="lab-demo" data-demo-id="page-corner">
        <a class="page-corner" href="#lab-demo" style="display:block !important; top:0; right:0;">
          <span class="page-corner-back" aria-hidden="true"></span>
          <span class="page-corner-front" aria-hidden="true"></span>
        </a>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-page-corner">Copy HTML + CSS</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-page-corner"><code>&lt;a class="page-corner" href="/wherever" aria-label="Where this leads"&gt;
  &lt;span class="page-corner-back" aria-hidden="true"&gt;&lt;/span&gt;
  &lt;span class="page-corner-front" aria-hidden="true"&gt;&lt;/span&gt;
&lt;/a&gt;

&lt;style&gt;
.page-corner { position: absolute; top: 0; right: 0; z-index: 3; width: 96px; height: 96px; text-decoration: none; cursor: pointer; }
.page-corner-back, .page-corner-front { position: absolute; inset: 0; clip-path: polygon(100% 0, 100% 100%, 0 0); transform-origin: 100% 0; }
.page-corner-back { background: #1c1430; box-shadow: 0 0 24px 6px rgba(110, 193, 255, 0.35); }
.page-corner-front {
  background: #ffffff;
  box-shadow: -6px 6px 16px rgba(20, 23, 28, 0.12);
  animation: corner-flutter 5s ease-in-out infinite;
  transition: transform 0.4s ease;
}
.page-corner:hover .page-corner-front,
.page-corner:focus-visible .page-corner-front { transform: scale(0.82) rotate(-8deg); }
@keyframes corner-flutter {
  0%, 100% { transform: rotate(0deg) scale(1); }
  50% { transform: rotate(-3deg) scale(0.97); }
}
@media (prefers-reduced-motion: reduce) {
  .page-corner-front { animation: none; transform: rotate(-3deg) scale(0.94); }
}
&lt;/style&gt;</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Portal Orb</h3>
      </div>
      <p class="lab-card-desc">A small glowing dot, real link, whose label only appears on hover/focus: the label text is always in the DOM so screen readers announce it regardless of the opacity trick. Visual dot is 16px but the tap target is 44px via an invisible <code>::before</code> overlay. Was the mobile counterpart to Page Corner.</p>
      <div class="lab-demo lab-demo-dark" style="min-height:160px;">
        <a class="portal-orb" href="#" onclick="return false;" style="display:block !important; position:absolute; left:40%; bottom:40%;">
          <span class="portal-orb-label">Where this leads</span>
        </a>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-portal-orb">Copy HTML + CSS</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-portal-orb"><code>&lt;a class="portal-orb" href="/wherever"&gt;
  &lt;span class="portal-orb-label"&gt;Where this leads&lt;/span&gt;
&lt;/a&gt;

&lt;style&gt;
.portal-orb {
  position: absolute;
  z-index: 3;
  width: 16px; height: 16px;
  border-radius: 50%;
  background: #eaf4ff;
  box-shadow: 0 0 0 4px rgba(234, 244, 255, 0.08), 0 0 22px 6px rgba(110, 193, 255, 0.65);
  text-decoration: none;
  cursor: pointer;
  animation: orb-pulse 3.5s ease-in-out infinite;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}
.portal-orb::before { content: ""; position: absolute; inset: -14px; } /* 44px tap target */
.portal-orb:hover, .portal-orb:focus-visible {
  transform: scale(1.2);
  box-shadow: 0 0 0 6px rgba(234, 244, 255, 0.1), 0 0 32px 10px rgba(110, 193, 255, 0.9);
}
.portal-orb-label {
  position: absolute;
  right: 50%;
  bottom: 140%;
  transform: translate(50%, 6px);
  white-space: nowrap;
  background: #1c1430;
  border: 1px solid rgba(183, 155, 250, 0.35);
  color: #eaf4ff;
  font-size: 0.8rem;
  font-weight: 600;
  padding: 0.3rem 0.7rem;
  border-radius: 999px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.portal-orb:hover .portal-orb-label,
.portal-orb:focus-visible .portal-orb-label { opacity: 1; transform: translate(50%, 0); }
@keyframes orb-pulse {
  0%, 100% { box-shadow: 0 0 0 4px rgba(234, 244, 255, 0.08), 0 0 22px 6px rgba(110, 193, 255, 0.65); }
  50% { box-shadow: 0 0 0 4px rgba(234, 244, 255, 0.08), 0 0 28px 9px rgba(110, 193, 255, 0.85); }
}
@media (prefers-reduced-motion: reduce) {
  .portal-orb { animation: none; }
  .portal-orb:hover, .portal-orb:focus-visible { transform: none; }
}
&lt;/style&gt;</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Scroll Cue</h3>
      </div>
      <p class="lab-card-desc">A real link (never just a decorative hint; reduced-motion/keyboard/no-JS visitors need this to actually work), styled quietly with a bobbing arrow. The glass backdrop lives on the icon and the text separately, not on one shared pill around both: a follow-up fix after direct feedback that a single wrapper was covering more of the background behind it (the gap between icon and text included) than it needed to.</p>
      <div class="lab-demo">
        <a class="scroll-cue" href="#" onclick="return false;" style="position:static; transform:none;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 4v14M6 13l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <span>keep going</span>
        </a>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-scroll-cue">Copy HTML + CSS</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-scroll-cue"><code>&lt;a class="scroll-cue" href="/wherever"&gt;
  &lt;svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"&gt;
    &lt;path d="M12 4v14M6 13l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/&gt;
  &lt;/svg&gt;
  &lt;span&gt;keep going&lt;/span&gt;
&lt;/a&gt;

&lt;style&gt;
.scroll-cue {
  position: absolute;
  bottom: 1.5rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
  color: var(--muted, #5b6572);
  font-size: 0.8rem;
  text-decoration: none;
}
/* Two separate glass shapes, not one shared pill — the gap between the
   icon and text has nothing worth protecting, so it stays clear. */
.scroll-cue svg, .scroll-cue span {
  background: rgba(255, 255, 255, 0.45);
  backdrop-filter: blur(6px);
}
.scroll-cue svg {
  display: block;
  /* The site's own global box-sizing:border-box would otherwise let the
     svg's HTML width/height attributes win and shrink the icon to fit
     inside this padding instead of growing around it. */
  box-sizing: content-box;
  padding: 6px;
  border-radius: 50%;
  animation: bob 1.8s ease-in-out infinite;
}
.scroll-cue span {
  display: block;
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
}
.scroll-cue:hover, .scroll-cue:focus-visible { color: var(--text, #14171c); }
@keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(6px); } }
@media (prefers-reduced-motion: reduce) {
  .scroll-cue svg { animation: none; }
}
&lt;/style&gt;</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Life Pull Button</h3>
      </div>
      <p class="lab-card-desc">A small dark circle that bulges seamlessly out of an edge rather than floating near it: the circle's own center sits exactly on the boundary, so only its left half ever renders; the boundary itself does the clipping, no <code>clip-path</code> needed. That silhouette is zero-width at the top and bottom and widest at the vertical middle. Exactly the shape I was asked for. This dot is also the exact starting point for the bubble-expand transition below: the two are one continuous idea, not a button plus an unrelated effect.</p>
      <div class="lab-demo">
        <a class="life-pull-btn" href="#" onclick="return false;" style="position:absolute; top:50%;" aria-label="Pull to see the next page">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M15 4L7 12l8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </a>
      </div>
      <p class="lab-code-note">This card's own right edge stands in for the viewport's: the dot bulges out of <em>this box</em> the same way it bulges out of the real page.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-life-pull-btn">Copy HTML + CSS</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-life-pull-btn"><code>&lt;a class="life-pull-btn" href="/wherever" aria-label="Pull to see the next page"&gt;
  &lt;svg viewBox="0 0 24 24" fill="none" aria-hidden="true"&gt;
    &lt;path d="M15 4L7 12l8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/&gt;
  &lt;/svg&gt;
&lt;/a&gt;

&lt;style&gt;
.life-pull-btn {
  position: fixed;
  top: 50%;
  right: -20px; /* half the button's own width — centers it ON the edge */
  transform: translateY(-50%);
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding-left: 2px; /* keeps the icon in the visible left half, not dead-center */
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #12181f;
  color: #e8eef7;
  text-decoration: none;
  box-shadow: 0 2px 14px rgba(0, 0, 0, 0.22);
  transition: transform 0.25s ease, background 0.25s ease;
}
.life-pull-btn:hover, .life-pull-btn:focus-visible {
  transform: translateY(-50%) scale(1.12);
  background: #1a232e;
}
.life-pull-btn svg { width: 16px; height: 16px; flex-shrink: 0; }
&lt;/style&gt;</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Social Card Hover</h3>
      </div>
      <p class="lab-card-desc">My two Instagram accounts used to sit on <code>/life/</code> as two of these cards, until I replaced them with a live grid of recent posts. This card is the only place the style still runs. On hover it lifts 3px and picks up a soft pink shadow, and a 1px border in Instagram's own gradient fades in. That border is a masked <code>::before</code>, so it sits right on any background.</p>
      <div class="lab-demo lab-demo-dark theme-personal" style="padding:1.5rem;">
        <a class="social-card" href="#" onclick="return false;">
          <span class="social-card-head">
            <span class="social-icon" aria-hidden="true">{% include instagram-glyph.svg %}</span>
            <span class="social-card-body">
              <span class="social-label">Instagram</span>
              <span class="social-handle">@1mcreative</span>
            </span>
          </span>
          <span class="social-tagline">Photos, reels, whatever I'm doing that day.</span>
          <span class="social-cta">View profile</span>
        </a>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-social-card">Copy HTML + CSS</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-social-card"><code>&lt;a class="social-card" href="https://www.instagram.com/your-handle"&gt;
  &lt;span class="social-card-head"&gt;
    &lt;span class="social-icon" aria-hidden="true"&gt;&lt;!-- your icon SVG --&gt;&lt;/span&gt;
    &lt;span class="social-card-body"&gt;
      &lt;span class="social-label"&gt;Instagram&lt;/span&gt;
      &lt;span class="social-handle"&gt;@your-handle&lt;/span&gt;
    &lt;/span&gt;
  &lt;/span&gt;
  &lt;span class="social-tagline"&gt;One line about the account.&lt;/span&gt;
  &lt;span class="social-cta"&gt;View profile&lt;/span&gt;
&lt;/a&gt;

&lt;style&gt;
.social-card {
  --ig-grad: linear-gradient(135deg, #feda75, #e1306c 45%, #5851db);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
  width: min(300px, 78vw);
  background: color-mix(in srgb, #1a2332 45%, transparent);
  backdrop-filter: blur(22px) saturate(150%);
  -webkit-backdrop-filter: blur(22px) saturate(150%);
  border: 1px solid color-mix(in srgb, #6ec1ff 20%, #263041);
  border-radius: 16px;
  padding: 1.5rem;
  text-decoration: none;
  color: #e8eef7;
  position: relative;
  overflow: hidden;
  transition: border-color 0.18s ease, transform 0.18s ease, box-shadow 0.18s ease;
}
/* The gradient border: a full gradient fill, masked down to a 1px ring. */
.social-card::before {
  content: "";
  position: absolute;
  inset: 0;
  padding: 1px;
  border-radius: inherit;
  background: var(--ig-grad);
  opacity: 0;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  transition: opacity 0.18s ease;
  pointer-events: none;
}
.social-card:hover,
.social-card:focus-visible {
  transform: translateY(-3px);
  box-shadow: 0 10px 30px -12px rgba(225, 48, 108, 0.35);
}
.social-card:hover::before,
.social-card:focus-visible::before {
  opacity: 1;
}
.social-card-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
}
.social-icon {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: #0f1419;
  border: 1px solid #263041;
}
.social-label {
  display: block;
  color: #9aa8b8;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.social-handle {
  display: block;
  font-size: 1.1rem;
  font-weight: 600;
  margin-top: 2px;
}
.social-tagline {
  display: block;
  color: #9aa8b8;
  font-size: 0.9rem;
  margin-top: 0.5rem;
}
.social-cta {
  margin-top: 0.5rem;
  padding-top: 0.5rem;
  border-top: 1px solid #263041;
  width: 100%;
  font-size: 0.85rem;
  font-weight: 600;
  opacity: 0.75;
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.social-cta::after {
  content: " ↗";
  font-weight: 400;
}
.social-card:hover .social-cta,
.social-card:focus-visible .social-cta {
  opacity: 1;
  transform: translateX(2px);
}
&lt;/style&gt;</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Dynamic Weight</h3>
      </div>
      <p class="lab-card-desc">Hovering the name bolds it: genuine variable-font interpolation (not synthetic bolding), which needed Fraunces' loaded weight range widened to 400–900 first. That's the entire trick: one <code>:hover</code> rule, one wider font-weight axis.</p>
      <div class="lab-demo" style="padding:2rem;">
        <span class="dynamic-weight" style="font-family:'Fraunces',Georgia,serif; font-size:2.5rem;">Hover me</span>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-dynamic-weight">Copy CSS</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-dynamic-weight"><code>&lt;!-- needs a variable-font weight range loaded, e.g.: --&gt;
&lt;link href="https://fonts.googleapis.com/css2?family=Fraunces:wght@400..900&amp;display=swap" rel="stylesheet"&gt;

&lt;style&gt;
.dynamic-weight {
  transition: font-weight 0.3s ease;
}
.dynamic-weight:hover {
  font-weight: 900;
}
&lt;/style&gt;</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Entry Toggle</h3>
      </div>
      <p class="lab-card-desc">These are the "Show details" buttons on my résumé. Every job starts collapsed and opens only when you ask. It's a real button with <code>aria-expanded</code>, and the <code>hidden</code> attribute is timed around the open and close animation, so closed details actually leave the accessibility tree instead of just shrinking to zero height.</p>
      <div class="lab-demo" style="padding:1.5rem 1.5rem 1.5rem 3rem; justify-content:flex-start;" data-lazy-src="/assets/js/entry-toggle.js" data-demo-id="entry-toggle">
        <div class="resume-entry" style="max-width:440px; margin:0; text-align:left;">
          <p class="entry-heading">
            <span>Senior Engineer, Some Company</span>
            <span class="entry-meta">2024 &ndash; Present</span>
          </p>
          <p class="entry-summary">One line on what the job was. The rest waits behind the button.</p>
          <button type="button" class="entry-toggle" aria-expanded="false" aria-controls="lab-entry-detail">
            <span class="entry-toggle-label">Show details</span>
            <svg class="entry-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
          <div class="entry-details-wrap">
            <ul class="entry-details" id="lab-entry-detail" hidden>
              <li><strong>First point:</strong> the detail you only need once you're interested.</li>
              <li><strong>Second point:</strong> more of the same, still one click away.</li>
            </ul>
          </div>
        </div>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/entry-toggle.js">Copy JS</button>
      </div>
    </div>

  </div>
</section>

<section class="lab-section">
  <div class="lab-section-head">
    <h2>Cursor Effects</h2>
    <p>Things that follow your pointer or react to a click.</p>
  </div>
  <div class="lab-grid" data-liquid=".lab-card" data-liquid-popup="#lab-modal">

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Cursor Trail</h3>
      </div>
      <p class="lab-card-desc">If you're using a mouse, the small glowing glyphs following it are this effect: it runs on every page here, this one included. Click for a burst. It started as an Originkit "Glyph Burst" component that hid the real cursor and drew its own; I kept the system cursor and took only the particles. The colors are this page's accent plus five fixed bright ones, because the site is mostly white.</p>
      <div class="lab-demo" style="padding:1.5rem;">
        <p style="margin:0; color:var(--muted);">Move your mouse around in here, then click.</p>
      </div>
      <p class="lab-code-note">It needs a real mouse, and it stays off when your system asks for reduced motion.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/cursor-trail.js">Copy JS</button>
      </div>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Click Reticle</h3>
      </div>
      <p class="lab-card-desc">A small crosshair on every click: four ticks shoot out from the click point and shrink away while eight dots scatter and fade. It runs across all of <code>/life/</code>. The Originkit "Click Effects" component it came from had six modes; I kept this one and swapped GSAP for plain CSS transitions.</p>
      <div class="lab-demo" style="padding:0; min-height:260px;">
        <iframe src="/lab-frame.html?demo=click-reticle" loading="lazy" style="width:100%; height:260px; border:0; display:block;" title="Click Reticle demo"></iframe>
      </div>
      <p class="lab-code-note">Click inside the box. The script listens on the whole document, so here it runs in its own frame.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/click-effects.js">Copy JS</button>
      </div>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Sticky Icon Labels</h3>
      </div>
      <p class="lab-card-desc">Hover an icon in this page's footer and your cursor turns into a small pill with that icon's name. The pill leans toward the icon's center and only follows the pointer part of the way, so it clings to one icon, then slides across to the next. Keyboard focus shows it too. Touch screens have no hover, so there each icon gets a plain text label underneath instead.</p>
      <div class="lab-demo" style="padding:0; min-height:240px;">
        <iframe src="/lab-frame.html?demo=footer-tip" loading="lazy" style="width:100%; height:240px; border:0; display:block;" title="Sticky Icon Labels demo"></iframe>
      </div>
      <p class="lab-code-note">Hover the icons and slide between them; the links don't go anywhere in here. On a touch screen each icon shows its name underneath instead. The footer at the bottom of this page runs the same script.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/footer-tip.js">Copy JS</button>
      </div>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Joke on the Cursor</h3>
      </div>
      <p class="lab-card-desc">Press J on the homepage and a one-line joke appears at your cursor, then follows it until you click. If you've spent twelve seconds on the page with a mouse and haven't found it, a small hint suggests it, once per visit. The jokes come from JokeAPI's free, keyless endpoint, limited to safe one-liners.</p>
      <div class="lab-demo" style="padding:0; min-height:260px;">
        <iframe src="/lab-frame.html?demo=joke" loading="lazy" style="width:100%; height:260px; border:0; display:block;" title="Joke on the Cursor demo"></iframe>
      </div>
      <p class="lab-code-note">Click inside the box so it has keyboard focus, then press J. The joke needs a network connection.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/joke-easter-egg.js">Copy JS</button>
      </div>
    </div>

  </div>
</section>

<section class="lab-section">
  <div class="lab-section-head">
    <h2>Navigation</h2>
    <p>Getting around: the header at the top of this page, and the side nav on <code>/life/</code>.</p>
  </div>
  <div class="lab-grid" data-liquid=".lab-card" data-liquid-popup="#lab-modal">

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Glass Nav</h3>
      </div>
      <p class="lab-card-desc">The header at the top of this page is a clear glass pill, with barely any tint or blur and a thin bright rim. With a mouse, a glint slides along the rim toward your cursor. Scroll down and the header tucks away; scroll up and it comes back. The script writes the pointer's position into two CSS variables for the glint and toggles one class on scroll.</p>
      <div class="lab-demo" style="padding:0; min-height:300px;">
        <iframe src="/lab-frame.html?demo=glass-nav" loading="lazy" style="width:100%; height:300px; border:0; display:block;" title="Glass Nav demo"></iframe>
      </div>
      <p class="lab-code-note">Scroll inside the box: the header tucks away on the way down and comes back on the way up. Hover it with a mouse for the glint. The header at the top of this page works the same way.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/nav-autohide.js">Copy JS</button>
        <button class="lab-copy-btn" data-copy-target="snippet-glass-nav">Copy CSS</button>
      </div>
      <details class="lab-code-details">
        <summary>View CSS</summary>
        <pre class="lab-code" id="snippet-glass-nav"><code>/* This site's values for the tokens used below. */
:root {
  --space-2: 1rem;
  --space-3: 1.5rem;
  --max-width: 780px;
  --border: #e3e6ea;
  --ease: cubic-bezier(0.2, 0.6, 0.2, 1);
}

.site-header {
  position: fixed;
  top: var(--space-2);
  left: 50%;
  transform: translateX(-50%);
  z-index: 90;
  width: calc(100% - var(--space-3) * 2);
  max-width: var(--max-width);
  border: 1px solid color-mix(in srgb, var(--border) 2%, transparent);
  border-radius: 999px;
  background: transparent;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, white 14%, transparent),
    0 8px 32px color-mix(in srgb, black 3%, transparent);
  backdrop-filter: blur(2px) saturate(105%);
  -webkit-backdrop-filter: blur(2px) saturate(105%);
  transition: transform 0.3s var(--ease);
}

.site-header::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  background: radial-gradient(
    120px 120px at var(--glass-mx, 50%) var(--glass-my, 0%),
    color-mix(in srgb, white 95%, transparent),
    transparent 70%
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  opacity: 0;
  transition: opacity 0.25s ease;
  pointer-events: none;
}

@media (hover: hover) and (pointer: fine) {
  .site-header:hover::before {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .site-header::before {
    display: none;
  }
}

.site-header.is-nav-hidden {
  transform: translateX(-50%) translateY(-150%);
}</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Section Nav</h3>
      </div>
      <p class="lab-card-desc">The jump nav on the left edge of <code>/life/</code> has one icon per section, in full color while any part of that section is on screen and gray otherwise. Each icon watches only its own section, so two can light up together when two short sections share the screen. The color change is a CSS filter; the script only toggles a class.</p>
      <div class="lab-demo lab-demo-dark" style="padding:0; min-height:300px;">
        <iframe src="/lab-frame.html?demo=section-nav" loading="lazy" style="width:100%; height:300px; border:0; display:block;" title="Section Nav demo"></iframe>
      </div>
      <p class="lab-code-note">Scroll inside the box. Each icon lights up while its section is on screen; click one to jump there. The real one is on <a href="/life/">/life/</a>.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/section-nav.js">Copy JS</button>
      </div>
    </div>

  </div>
</section>

<section class="lab-section">
  <div class="lab-section-head">
    <h2>Media</h2>
    <p>The photo album and video rows from <code>/life/</code>, with the lightboxes they open.</p>
  </div>
  <div class="lab-grid" data-liquid=".lab-card" data-liquid-popup="#lab-modal">

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Album Coverflow &amp; Lightbox</h3>
      </div>
      <p class="lab-card-desc">One photo sits in the middle, with the rest tilted back on either side. The row drifts on its own and stops as soon as you touch it, and you can drag to browse. Click a photo to open it full size, with no card around it: an arrow appears when your pointer nears either edge, and the details sit behind an info button. Only the photos near the middle load, so a long album doesn't download all at once.</p>
      <div class="lab-demo lab-demo-dark theme-personal" style="padding:0; --card-w:170px;" data-demo-id="album" data-lazy-src="/assets/js/photo-coverflow.js /assets/js/photo-modal.js">
        <div class="photo-slider" style="width:100%; margin-left:0;">
{% for photo in site.data.album %}
{% include photo-slide.html %}
{% endfor %}
        </div>
      </div>
      <p class="lab-code-note">Drag the row, or click a photo. They're the same photos as the album on <code>/life/</code>.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/photo-coverflow.js">Copy photo-coverflow.js</button>
        <button class="lab-copy-btn" data-copy-url="/assets/js/photo-modal.js">Copy photo-modal.js</button>
      </div>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Video Cards: Hover Preview &amp; Player</h3>
      </div>
      <p class="lab-card-desc">Hover a card for a moment and the thumbnail turns into the actual video, playing muted. It's a real YouTube embed swapped in, and it's removed when you leave, so playback really stops. Click and the video opens in a player on the page; only "Watch on YouTube" takes you away. The cards stay real YouTube links, so middle-click and no-JS still work.</p>
      <div class="lab-demo lab-demo-dark theme-personal" style="padding:0; --card-w:150px;" data-demo-id="video-cards" data-lazy-src="/assets/js/video-hover.js /assets/js/video-modal.js">
        <div class="video-grid" style="width:100%; margin-left:0; padding:var(--space-4) var(--space-2); scroll-padding-left:var(--space-2);">
          <a class="video-card" href="https://www.youtube.com/watch?v=pZdl8tFruTI" rel="noopener" target="_blank">
            <span class="video-thumb">
              <img src="https://img.youtube.com/vi/pZdl8tFruTI/hqdefault.jpg" alt="GOA TRIP AFTER-MOVIE (The Chainsmokers, Roses ft. Rozes) video thumbnail" loading="lazy" width="320" height="180">
              <span class="video-title">GOA Trip After-Movie</span>
            </span>
          </a>
          <a class="video-card" href="https://www.youtube.com/watch?v=vgZgmf9bxkY" rel="noopener" target="_blank">
            <span class="video-thumb">
              <img src="https://img.youtube.com/vi/vgZgmf9bxkY/hqdefault.jpg" alt="The SPARSH 2K16 After Movie video thumbnail" loading="lazy" width="320" height="180">
              <span class="video-title">SPARSH 2K16 After Movie</span>
            </span>
          </a>
          <a class="video-card" href="https://www.youtube.com/watch?v=m-RVcpSKOwU" rel="noopener" target="_blank">
            <span class="video-thumb">
              <img src="https://img.youtube.com/vi/m-RVcpSKOwU/hqdefault.jpg" alt="SPARSH 2K18 Official Pre-Movie video thumbnail" loading="lazy" width="320" height="180">
              <span class="video-title">SPARSH 2K18 Pre-Movie</span>
            </span>
          </a>
        </div>
      </div>
      <p class="lab-code-note">Hover with a mouse for the preview (touch skips it), or click to open the player.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/video-hover.js">Copy video-hover.js</button>
        <button class="lab-copy-btn" data-copy-url="/assets/js/video-modal.js">Copy video-modal.js</button>
      </div>
    </div>

  </div>
</section>

<section class="lab-section">
  <div class="lab-section-head">
    <h2>Widgets &amp; Characters</h2>
    <p>The homepage's status bar, the camera demo from my résumé, the contact form, and Kiddo.</p>
  </div>
  <div class="lab-grid" data-liquid=".lab-card" data-liquid-popup="#lab-modal">

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Status Dock</h3>
      </div>
      <p class="lab-card-desc">The glass bar at the top of the homepage holds a clock with a small cartoon character, the weather as a little animated sky, and how far you are from me. Hover a segment for a small panel. Weather comes from Open-Meteo and location from an IP lookup, both free and keyless. The page uses your browser's own location only if you've already allowed it, and it never asks. For a few seconds after load the segments take turns catching your eye, then they stop for good once you touch the bar.</p>
      <div class="lab-demo" style="padding:0; min-height:420px;" data-demo-id="status-dock">
        <template data-demo-template="status-dock">
          <iframe src="/lab-frame.html?demo=status-dock" style="width:100%; height:420px; border:0; display:block;" title="Status Dock demo"></iframe>
        </template>
        <button class="lab-btn lab-start-btn" data-replay="status-dock">Start the demo</button>
        <div class="lab-demo-controls" style="top:auto; bottom:0.5rem;">
          <button class="lab-btn" data-replay="status-dock">Replay</button>
        </div>
      </div>
      <p class="lab-code-note">Press Start, then hover a segment (or tap it on a touch screen) for its panel. The weather and distance need a network connection. The clock and its character live in <code>hero.js</code>, which also runs the rest of the homepage, so they aren't offered on their own here.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/status-dock.js">Copy status-dock.js</button>
        <button class="lab-copy-btn" data-copy-url="/assets/js/weather.js">Copy weather.js</button>
        <button class="lab-copy-btn" data-copy-url="/assets/js/distance.js">Copy distance.js</button>
        <button class="lab-copy-btn" data-copy-url="/assets/js/geo-locate.js">Copy geo-locate.js</button>
      </div>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Emotion to Emoji</h3>
      </div>
      <p class="lab-card-desc">A camera demo on my résumé: it reads your expression and shows a matching emoji. It runs entirely in the browser on face-api.js's small face detector, and no frame leaves your device. The library and models load only after you click "Try it now"; skip it and you download nothing extra.</p>
      <p class="lab-card-desc lab-card-terms">Emotion to Emoji is my own project and isn't open source, so there's no code here, and please don't lift it from this site's source either. If you'd like something like it on your own site, <a href="mailto:{{ site.email }}" data-contact-open>get in touch</a>.</p>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Contact Form</h3>
      </div>
      <p class="lab-card-desc">It's a small glass panel in place of a bare email address. The trigger is a real <code>mailto:</code> link, so without JS it still opens your mail app. With JS it opens this form, which sends through Web3Forms. If a send fails, the form hands your message to your own mail app, and nothing you typed is lost.</p>
      <div class="lab-demo" style="padding:1.5rem;">
        <a href="mailto:{{ site.email }}" class="offset-btn" data-contact-open>Open the contact form</a>
      </div>
      <p class="lab-code-note">This is the real form, and it really sends. To use it yourself you'll need your own free Web3Forms access key.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/contact-modal.js">Copy JS</button>
      </div>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Kiddo</h3>
      </div>
      <p class="lab-card-desc">The little character that wanders around every page of this site. Its eyes follow your pointer and it reacts when you scroll. Leave it alone long enough and it dozes off, then wakes up startled; click it and you get a small menu of links. There's no AI behind it, just scripted moods and lines. It started as a <a href="https://blobatar.dev" rel="noopener" target="_blank">Blobatar</a> (MIT licensed, by Alain), but the character, its moods and behavior, and the menu are my own work.</p>
      <p class="lab-card-desc lab-card-terms">Kiddo isn't open source, so there's no demo or code here, and please don't lift it from this site's source either. If you'd like a guide like it on your own site, <a href="mailto:{{ site.email }}" data-contact-open>get in touch</a> and we can talk about building one.</p>
    </div>

  </div>
</section>

<section class="lab-section">
  <div class="lab-section-head">
    <h2>Games</h2>
    <p>What's behind "Getting bored?" in the footer: a picker and two small canvas games.</p>
  </div>
  <div class="lab-grid" data-liquid=".lab-card" data-liquid-popup="#lab-modal">

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Game Picker</h3>
      </div>
      <p class="lab-card-desc">The "Getting bored?" pill in the footer opens a small panel with one card per game. The pill plays its own tiny loop: a slash cuts through the word SLICE and a paper plane glides past.</p>
      <div class="lab-demo" style="padding:1.5rem;">
        <button type="button" class="bored-trigger" data-game-picker-open aria-haspopup="dialog"><span class="bored-trigger-icon" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M7 8h10a4 4 0 0 1 3.9 4.9l-.7 3a2.4 2.4 0 0 1-4 1.2L14 15h-4l-2.2 2.1a2.4 2.4 0 0 1-4-1.2l-.7-3A4 4 0 0 1 7 8zM8 10.5v3M6.5 12h3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span> Getting bored?</button>
      </div>
      <p class="lab-code-note">Open it from the button here, or from the pill in this page's footer.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/game-picker.js">Copy JS</button>
      </div>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Slice Blade</h3>
      </div>
      <p class="lab-card-desc">Swipe through the falling letters and dodge the bombs. Until you join in, it plays itself. It reads its colors from whichever page opens it, so it matches every theme here, and at game over you can share your score as a challenge link. I adapted it from an Originkit React component and kept the original's game logic.</p>
      <div class="lab-demo" style="padding:1.5rem;">
        <button type="button" class="offset-btn" data-slice-blade-open aria-haspopup="dialog">Play Slice Blade</button>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/slice-blade.js">Copy JS</button>
      </div>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Glide</h3>
      </div>
      <p class="lab-card-desc">Steer a paper plane through the gaps in the gates; Space, the up arrow, or a tap makes it climb. Like Slice Blade, it plays itself until you take over, and it has the same share-a-challenge panel at game over. The game loop follows an Originkit "Flap" reference, but the look is mine.</p>
      <div class="lab-demo" style="padding:1.5rem;">
        <button type="button" class="offset-btn" data-glide-open aria-haspopup="dialog">Play Glide</button>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/glide.js">Copy JS</button>
      </div>
    </div>

  </div>
</section>

<section class="lab-section">
  <div class="lab-section-head">
    <h2>Transitions</h2>
    <p>How you arrive somewhere matters as much as what's there.</p>
  </div>
  <div class="lab-grid" data-liquid=".lab-card" data-liquid-popup="#lab-modal">

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Sitewide View Transition</h3>
      </div>
      <p class="lab-card-desc">Pure CSS, no JS. One <code>@view-transition</code> rule opts every same-origin navigation into the browser's native Cross-Document View Transitions API; the new page wipes up into view rather than a plain cross-fade. Disabled under reduced motion automatically. This exact rule is already active on the lab page you're reading right now. If your page runs its own exit animation before it navigates, opt that one navigation out (the last lines of the snippet) so the two do not stack.</p>
      <div class="lab-demo" style="display:block; padding:1.5rem; text-align:center;">
        <a class="offset-btn" href="/resume/">
          See it: go to /resume/
          <svg class="btn-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </a>
        <p style="font-size:0.82rem; color:var(--muted); margin-top:0.75rem; margin-bottom:0;">(use the back button to return)</p>
      </div>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-view-transition">Copy code</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-view-transition"><code>@view-transition {
  navigation: auto;
}

@keyframes reveal-old { to { opacity: 0.3; } }
@keyframes reveal-new {
  from { clip-path: inset(100% 0 0 0); }
  to { clip-path: inset(0 0 0 0); }
}

::view-transition-old(root) {
  animation: reveal-old 0.45s cubic-bezier(0.2, 0.6, 0.2, 1) forwards;
}
::view-transition-new(root) {
  animation: reveal-new 0.5s cubic-bezier(0.2, 0.6, 0.2, 1) forwards;
}

@media (prefers-reduced-motion: reduce) {
  ::view-transition-old(root), ::view-transition-new(root) { animation: none; }
}

// JS: your own exit animation already covered the screen? Opt this one
// navigation out, so the wipe-up does not play on top of it.
var optOut = document.createElement("style");
optOut.textContent = "@view-transition { navigation: none; }";
document.head.appendChild(optOut);
location.href = "/wherever";</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Dissolve ("Thanos Snap")</h3>
      </div>
      <p class="lab-card-desc">Click the folded corner, the page fades to black, and a canvas of small squares (sampled per real content element, not one uniform grid) blows apart to the left before the actual navigation fires. Built after being deferred for months, then cut once I actually saw it running: the fuller version wasn't what I wanted after all.</p>
      <div class="lab-demo" style="padding:0; min-height:260px;" data-demo-id="dissolve">
        <template data-demo-template="dissolve">
          <iframe src="/lab-dissolve-demo.html" style="width:100%; height:260px; border:0; display:block;" title="Dissolve transition demo"></iframe>
        </template>
        <iframe src="/lab-dissolve-demo.html" style="width:100%; height:260px; border:0; display:block;" title="Dissolve transition demo"></iframe>
        <div class="lab-demo-controls">
          <button class="lab-btn" data-replay="dissolve">Replay</button>
        </div>
      </div>
      <p class="lab-code-note"><code>dissolve.js</code> toggles a <code>.dissolving</code> class on <code>&lt;html&gt;</code> itself: the fade spans the whole document, which is why this demo runs in its own iframe rather than inline on this page.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/dissolve.js">Copy JS</button>
      </div>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Globe: Focus-Zoom-to-Marker</h3>
      </div>
      <p class="lab-card-desc">An exit transition built into the Globe (above): spin the sphere to bring a specific marker to front-center (solved analytically from its lat/lng, not searched), then zoom the camera into it until its color fills the screen. A double-<code>requestAnimationFrame</code> guard makes sure the final frame actually paints before anything navigates (a real Chrome-only bug: it didn't wait for this without that guard). Two later fixes keep the huge marker crisp instead of blurry: the fragment shader's soft edge tightens as the marker grows (a fixed fraction of a tiny dot's radius is invisible, but the same fraction of a screen-filling circle is a visible soft ring), and the canvas itself renders at 4x its normal resolution for the duration of the zoom, since the CSS scale that blows the whole element up to cover the viewport otherwise has to stretch a much lower-resolution source than it needs to.</p>
      <div class="lab-demo" style="padding:0; min-height:300px;" data-demo-id="globe-zoom">
        <template data-demo-template="globe-zoom">
          <iframe src="/lab-frame.html?demo=globe-zoom" style="width:100%; height:300px; border:0; display:block;" title="Globe Focus-Zoom demo"></iframe>
        </template>
        <button class="lab-btn lab-start-btn" data-replay="globe-zoom">Start the demo</button>
        <div class="lab-demo-controls">
          <button class="lab-btn" data-replay="globe-zoom">Replay</button>
        </div>
      </div>
      <p class="lab-code-note">Press Start. After a moment the globe turns to bring the amber dot to the front, then zooms in on it until amber fills the box. On the homepage this plays when you scroll down, just before the résumé opens.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-globe-zoom">Copy the trigger snippet</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-globe-zoom"><code>// Inside globe.js: spin uAngleY to the analytically-solved angle that
// puts a fixed marker position at screen-center facing the camera —
// r.x = m·sin(θ+angleY), r.z = m·cos(θ+angleY), so r.x=0 (centered) and
// r.z maximized (front-facing) exactly when angleY = -atan2(x, z).
function angleToFrontMarker() {
  var ct = Math.cos(tiltX), st = Math.sin(tiltX);
  var px = markerPos[0];
  var pz = markerPos[1] * st + markerPos[2] * ct;
  var theta = Math.atan2(px, pz);
  var base = -theta;
  var twoPi = Math.PI * 2;
  return base + Math.round((angleY - base) / twoPi) * twoPi; // shortest turn
}

window.globeFocusMarker = function (callback) {
  focusFromAngle = angleY;
  focusTargetAngle = angleToFrontMarker();
  focusCallback = callback;
  focusPhase = "spin"; // then "zoom" (shrinks camDist, grows the marker's
                       // own point size), then "held" (frozen, waits a
                       // double rAF before firing callback so the final
                       // frame is guaranteed to have painted)
};</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Resume Wipe</h3>
      </div>
      <p class="lab-card-desc">A real full-viewport cover for the white handoff at the end of the Globe zoom above, not a fade on the globe's own canvas. Fading only the canvas used to reveal everything else still sitting in the hero (headline, subhead, glitter, the pull button, copyright) untouched, which showed up as "the landing page again for half a second" between the amber zoom and the actual navigation. This sits above everything else on the page and fades to opaque white on its own, so nothing is left showing through underneath it.</p>
      <div class="lab-demo lab-demo-dark" style="padding:1.5rem; text-align:center;">
        <button class="lab-btn" style="position:static;" id="lab-resume-wipe-btn">Fade to white</button>
        <div class="resume-wipe" id="lab-resume-wipe" aria-hidden="true" style="position:absolute;"></div>
      </div>
      <script>
        (function () {
          var demo = document.getElementById("lab-resume-wipe");
          var btn = document.getElementById("lab-resume-wipe-btn");
          if (!demo || !btn) return;
          var hideTimer = null;
          btn.addEventListener("click", function () {
            demo.classList.add("resume-wipe-active");
            clearTimeout(hideTimer);
            hideTimer = setTimeout(function () {
              demo.classList.remove("resume-wipe-active");
            }, 900);
          });
        })();
      </script>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-resume-wipe">Copy HTML + CSS + trigger</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-resume-wipe"><code>&lt;div class="resume-wipe" aria-hidden="true"&gt;&lt;/div&gt;

&lt;style&gt;
.resume-wipe {
  position: fixed;
  inset: 0;
  z-index: 950; /* above absolutely everything else on the page */
  background: #ffffff;
  opacity: 0;
  pointer-events: none;
}
.resume-wipe-active {
  transition: opacity 0.3s ease;
  opacity: 1;
}
&lt;/style&gt;

&lt;script&gt;
// Trigger this once whatever exit animation you're covering for has
// reached its final frame, then navigate after the fade completes.
var wipe = document.querySelector(".resume-wipe");
wipe.classList.add("resume-wipe-active");
setTimeout(function () {
  window.location.href = "/wherever";
}, 320);
&lt;/script&gt;</code></pre>
      </details>
    </div>

    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Life Wipe: Dot-to-Bubble</h3>
      </div>
      <p class="lab-card-desc">Click the Life Pull Button (above) or swipe left on the real homepage, and a circle grows from that exact dot until it covers the whole screen, then navigates. One <code>clip-path: circle()</code>, not a multi-property choreography: the center point never moves, so only the radius needs to animate, computed by hand as the distance from that center to whichever screen corner is farthest away, the same idea as <code>clip-path</code>'s own <code>farthest-corner</code> keyword, worked out manually since a transition needs two real numbers to interpolate between, not a keyword on one end. An earlier version split a rectangular sweep across several <code>@property</code>-registered custom properties for independent timing; on a browser without <code>@property</code> support that silently stopped animating at all, reported directly as "the transition is very fast and unable to see it happening." A single circle radius needs no such registration.</p>
      <div class="lab-demo">
        <a class="life-pull-btn" href="#" onclick="return false;" id="lab-life-wipe-btn" style="position:absolute; top:50%;" aria-label="Expand">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M15 4L7 12l8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </a>
        <div class="life-wipe" id="lab-life-wipe" aria-hidden="true" style="position:absolute;"></div>
      </div>
      <script>
        (function () {
          var demo = document.getElementById("lab-life-wipe");
          var btn = document.getElementById("lab-life-wipe-btn");
          if (!demo || !btn) return;
          var box = btn.closest(".lab-demo");
          var REST_R = 20;
          function measure() {
            var r = btn.getBoundingClientRect();
            var b = box.getBoundingClientRect();
            return {
              cx: r.left + r.width / 2 - b.left,
              cy: r.top + r.height / 2 - b.top,
              w: b.width,
              h: b.height,
            };
          }
          function setClip(radius) {
            var m = measure();
            demo.style.clipPath = "circle(" + radius + "px at " + m.cx + "px " + m.cy + "px)";
          }
          setClip(REST_R);
          var expanded = false;
          btn.addEventListener("click", function (e) {
            e.preventDefault();
            // .life-wipe-active (home.css) already carries the real
            // z-index:41 that jumps this above the button — nothing to
            // set by hand here, same as on the real site.
            demo.classList.add("life-wipe-active");
            if (expanded) {
              setClip(REST_R);
              // Back under the dot once it has shrunk, or it hides the arrow.
              setTimeout(function () {
                if (!expanded) demo.classList.remove("life-wipe-active");
              }, 650);
            } else {
              var m = measure();
              var dx = Math.max(m.cx, m.w - m.cx);
              var dy = Math.max(m.cy, m.h - m.cy);
              setClip(Math.sqrt(dx * dx + dy * dy));
            }
            expanded = !expanded;
          });
        })();
      </script>
      <p class="lab-code-note">Click the dot to expand, click again to collapse: the real site expands once and navigates instead of collapsing back.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-target="snippet-life-wipe">Copy the trigger snippet</button>
      </div>
      <details class="lab-code-details">
        <summary>View code</summary>
        <pre class="lab-code" id="snippet-life-wipe"><code>// Inside hero.js: keep the circle's rest state pinned to the button's
// own center so it genuinely starts as the dot, not a separate shape.
var lifeWipe = document.querySelector(".life-wipe");
var pullBtn = document.querySelector(".life-pull-btn");

function syncLifeWipe() {
  var r = pullBtn.getBoundingClientRect();
  var cx = r.left + r.width / 2;
  var cy = r.top + r.height / 2;
  var restR = Math.min(r.width, r.height) / 2;
  lifeWipe.style.clipPath = "circle(" + restR + "px at " + cx + "px " + cy + "px)";
}
syncLifeWipe();
window.addEventListener("resize", syncLifeWipe);

function goToLife() {
  syncLifeWipe();
  lifeWipe.classList.add("life-wipe-active");
  var r = pullBtn.getBoundingClientRect();
  var cx = r.left + r.width / 2;
  var cy = r.top + r.height / 2;
  // Farthest-corner distance from the center — Pythagoras on whichever
  // horizontal gap and whichever vertical gap is bigger.
  var dx = Math.max(cx, window.innerWidth - cx);
  var dy = Math.max(cy, window.innerHeight - cy);
  var farthest = Math.sqrt(dx * dx + dy * dy);
  lifeWipe.style.clipPath = "circle(" + farthest + "px at " + cx + "px " + cy + "px)";
  setTimeout(function () {
    window.location.href = "/wherever";
  }, 700);
}</code></pre>
      </details>
    </div>


    <div class="lab-card">
      <div class="lab-card-head">
        <h3>Life Intro</h3>
      </div>
      <p class="lab-card-desc">How <code>/life/</code> loads: a black screen, then the black hole grows out of its own center, followed by the nav, the heading, and the side nav's icons one at a time. The heading's words are pulled out of the black hole one by one, and the line under it tries a few sentences the same way before it settles on the real one (that part is <code>life-line.js</code>, loaded before <code>life-intro.js</code>). The grow waits for the black hole's first real frame instead of a guessed timer, because that first frame can take anywhere from a few hundred milliseconds to several seconds depending on the graphics card. If anything stalls, a CSS-only failsafe shows the page after six seconds anyway.</p>
      <div class="lab-demo lab-demo-dark" style="padding:0; min-height:360px;" data-demo-id="life-intro">
        <template data-demo-template="life-intro">
          <iframe src="/lab-frame.html?demo=life-intro" style="width:100%; height:360px; border:0; display:block;" title="Life Intro demo"></iframe>
        </template>
        <button class="lab-btn lab-start-btn" data-replay="life-intro">Start the demo</button>
        <div class="lab-demo-controls" style="top:auto; bottom:0.5rem;">
          <button class="lab-btn" data-replay="life-intro">Replay</button>
        </div>
      </div>
      <p class="lab-code-note">Press Start to watch it with placeholder text, or see the real one on <a href="/life/">/life/</a>. Without WebGPU the black hole is skipped, and the rest plays after a short wait.</p>
      <div class="lab-card-actions">
        <button class="lab-copy-btn" data-copy-url="/assets/js/life-intro.js">Copy JS</button>
        <button class="lab-copy-btn" data-copy-url="/assets/js/life-line.js">Copy line JS</button>
      </div>
    </div>
  </div>
</section>

{% include photo-modal.html %}

{% include video-modal.html %}
