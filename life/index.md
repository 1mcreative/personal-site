---
layout: personal
title: "Life & Instagram"
description: "Bhavesh Nakum outside of work: Instagram posts, travel shorts and event films from his two YouTube channels, and photos from his trips."
image:
  path: /assets/img/og-image-v2.png
  width: 1200
  height: 627
  alt: "Bhavesh Nakum, Senior Backend & Data Engineer"
permalink: /life/
---

<div class="life-hero" aria-hidden="true">
  <canvas class="life-hero-canvas"></canvas>
</div>

<!-- The line under the heading starts as the sentence below (what no-JS and reduced-motion visitors keep);
     assets/js/life-line.js steps through data-lines first, then rests on it again. -->
<div class="life-hero-inner">
  <div class="life-hero-copy">
    <h1 class="life-title">{% include hero-words.html text="Outside of&nbsp;work" %}</h1>
    <p class="life-line" data-lines="I judge restaurants.|I post cat memes.|I try to vlog.|I edit dance covers.|I collect places."><span class="life-line-text">{% include hero-words.html text="Mostly Instagram. Occasionally something weirder." %}</span></p>
    <span class="life-scroll" aria-hidden="true">Fall in<svg viewBox="0 0 14 18" fill="none"><path d="M7 1v15M1.5 10.5 7 16l5.5-5.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
  </div>
</div>

{% include section-nav.html %}

<!-- A storyboard. Each [data-chapter] is a headed set of cards; assets/js/story.js pins it
     while scrolling flips through them and turns Kiddo into a comet that shows them around.
     Without JS they are plain grids. -->
<section class="life-section story-part" id="instagram">
  <h2 class="sr-only">Instagram</h2>

  <article class="chapter" data-chapter>
    <div class="scene">
      <div class="scene-copy">
        <p class="chapter-eyebrow">Instagram</p>
        <h3 class="chapter-title">The everyday feed.</h3>
        <div class="chapter-voice"><span class="star-slot" data-star-slot aria-hidden="true"></span><p class="chapter-says" data-says>Trips, people, and a head that's busier than it looks.</p></div>
        <div data-profile></div>
        <p class="ig-feed-error" id="ig-feed-error" hidden>Couldn't load the latest posts right now.</p>
        <p class="ig-feed-links" id="ig-feed-links">
          <a href="https://www.instagram.com/1mcreative" rel="me noopener" target="_blank">@1mcreative</a>
          <a href="https://www.instagram.com/straightforkward" rel="me noopener" target="_blank">@straightforkward</a>
          <a href="https://www.instagram.com/lord.unbothered" rel="me noopener" target="_blank">@lord.unbothered</a>
        </p>
      </div>
      <div class="ig-feed-loading" id="ig-feed-loading" aria-hidden="true" hidden>
        <span></span><span></span><span></span>
        <span></span><span></span><span></span>
      </div>
      <div class="ig-feed-grid reel" data-reel data-account="1mcreative" hidden></div>
    </div>
  </article>

  <article class="chapter" data-chapter>
    <div class="scene">
      <div class="scene-copy">
        <p class="chapter-eyebrow">Instagram</p>
        <h3 class="chapter-title">Food, judged.</h3>
        <div class="chapter-voice"><span class="star-slot" data-star-slot aria-hidden="true"></span><p class="chapter-says" data-says>This planet smells like food. Bhavesh only reviews places actually visited. Taste, price, worth it?</p></div>
        <div data-profile></div>
      </div>
      <div class="ig-feed-grid reel" data-reel data-account="straightforkward" hidden></div>
    </div>
  </article>

  <article class="chapter" data-chapter>
    <div class="scene">
      <div class="scene-copy">
        <p class="chapter-eyebrow">Instagram</p>
        <h3 class="chapter-title">The unbothered one.</h3>
        <div class="chapter-voice"><span class="star-slot" data-star-slot aria-hidden="true"></span><p class="chapter-says" data-says>Careful, royalty ahead. Cat memes, plus daily decrees on money, work and sleep.</p></div>
        <div data-profile></div>
      </div>
      <div class="ig-feed-grid reel" data-reel data-account="lord.unbothered" hidden></div>
    </div>
  </article>
</section>

<section class="life-section story-part" id="youtube">
  <h2 class="sr-only">YouTube</h2>

  <article class="chapter" data-chapter>
    <div class="scene">
      <div class="scene-copy">
        <p class="chapter-eyebrow">YouTube</p>
        <h3 class="chapter-title">College days.</h3>
        <div class="chapter-voice"><span class="star-slot" data-star-slot aria-hidden="true"></span><p class="chapter-says" data-says>Rewind to college. After movies and teasers, mostly from the SPARSH fest.</p></div>
        {% include profile-line.html handle="redfilms3721" name="RED FILMS" rel="me noopener" picture="https://yt3.googleusercontent.com/ytc/AIdro_k8RA-LXB3y_oPTbdRokldsbAAyKPJCHdBRcNeo8jv_Qw" %}
      </div>
      <div class="video-grid reel" data-reel>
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
      <a class="video-card" href="https://www.youtube.com/watch?v=hicWv51l_5E" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/hicWv51l_5E/hqdefault.jpg" alt="SPARSH 2K18 Theme Official Teaser video thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">SPARSH 2K18 Theme Teaser</span>
        </span>
      </a>
      <a class="video-card" href="https://www.youtube.com/watch?v=PL-iZ5fIyJI" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/PL-iZ5fIyJI/hqdefault.jpg" alt="Motion Graphics Promotion video thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">Motion Graphics Promotion</span>
        </span>
      </a>
      <a class="video-card" href="https://www.youtube.com/watch?v=Te2yj3FiDUY" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/Te2yj3FiDUY/hqdefault.jpg" alt="Sparsh Aftermovie Teaser video thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">Sparsh Aftermovie Teaser</span>
        </span>
      </a>
      </div>
    </div>
  </article>

  <article class="chapter" data-chapter>
    <div class="scene">
      <div class="scene-copy">
        <p class="chapter-eyebrow">YouTube</p>
        <h3 class="chapter-title">Trying to vlog.</h3>
        <div class="chapter-voice"><span class="star-slot" data-star-slot aria-hidden="true"></span><p class="chapter-says" data-says>In the channel's own words: an engineer trying to become a vlogger.</p></div>
        {% include profile-line.html handle="1mcreative372" name="1mCreative" rel="me noopener" picture="https://yt3.googleusercontent.com/-gY1DgjwCrg7XrPlkHjvJl1GnEc9_Bvo14gDp0_uPRGSGyIrPOW3Enyqpkzzm2QXeVFya4neMmk" %}
      </div>
      <div class="video-grid reel" data-reel>
      <a class="video-card" href="https://www.youtube.com/watch?v=aZaKbsn5Hnw" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/aZaKbsn5Hnw/hqdefault.jpg" alt="GOA Vlog 001 Workation video thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">GOA Vlog #001: Workation</span>
        </span>
      </a>
      <a class="video-card" href="https://www.youtube.com/shorts/KjJsl01lUPQ" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/KjJsl01lUPQ/hqdefault.jpg" alt="Pichola Lake Udaipur Sunset Travel Short thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">Pichola Lake, Udaipur</span>
        </span>
      </a>
      <a class="video-card" href="https://www.youtube.com/shorts/Ka9JtmPsskg" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/Ka9JtmPsskg/hqdefault.jpg" alt="Jaisalmer Cityview Travel Short thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">Jaisalmer Cityview</span>
        </span>
      </a>
      <a class="video-card" href="https://www.youtube.com/shorts/_adxj9yECC0" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/_adxj9yECC0/hqdefault.jpg" alt="The Weekend Ride Travel Short thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">The Weekend Ride</span>
        </span>
      </a>
      <a class="video-card" href="https://www.youtube.com/shorts/nO5FPT0qdKI" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/nO5FPT0qdKI/hqdefault.jpg" alt="North Goa Parra Road Short thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">North Goa, Parra Road</span>
        </span>
      </a>
      <a class="video-card" href="https://www.youtube.com/shorts/XJxepFQ7REc" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/XJxepFQ7REc/hqdefault.jpg" alt="Dwarka Mini Vlog Short thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">Dwarka Mini Vlog</span>
        </span>
      </a>
      <a class="video-card" href="https://www.youtube.com/shorts/MDK_QSR7y-c" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/MDK_QSR7y-c/hqdefault.jpg" alt="Munnar Travel and Fun Short thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">Munnar Travel and Fun</span>
        </span>
      </a>
      <a class="video-card" href="https://www.youtube.com/shorts/gJk09CL9cOg" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/gJk09CL9cOg/hqdefault.jpg" alt="Before and After Lightroom Photoediting Short thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">Before &amp; After: Lightroom</span>
        </span>
      </a>
      </div>
    </div>
  </article>

  <article class="chapter" data-chapter>
    <div class="scene">
      <div class="scene-copy">
        <p class="chapter-eyebrow">YouTube</p>
        <h3 class="chapter-title">The edit desk.</h3>
        <div class="chapter-voice"><span class="star-slot" data-star-slot aria-hidden="true"></span><p class="chapter-says" data-says>Not Bhavesh's channel, this one. It's Kartik Bansal's, and Bhavesh edited these dance covers for him.</p></div>
        {% include profile-line.html name="Edit project" meta="Dance covers · Video editing" %}
      </div>
      <div class="video-grid reel" data-reel>
      <a class="video-card" href="https://www.youtube.com/watch?v=h2J2uv1jSXg" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/h2J2uv1jSXg/hqdefault.jpg" alt="HEYY MAMAA (Nicki Minaj &amp; Afrojack Remix) video thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">HEYY MAMAA (Nicki Minaj &amp; Afrojack Remix)</span>
        </span>
      </a>
      <a class="video-card" href="https://www.youtube.com/watch?v=wtqYbetLbOs" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/wtqYbetLbOs/hqdefault.jpg" alt="My Way / Let Me Love You video thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">My Way / Let Me Love You</span>
        </span>
      </a>
      <a class="video-card" href="https://www.youtube.com/watch?v=EMF4ibMb98I" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/EMF4ibMb98I/hqdefault.jpg" alt="Cake By The Ocean video thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">Cake By The Ocean</span>
        </span>
      </a>
      <a class="video-card" href="https://www.youtube.com/watch?v=aXFeZ1J2B3g" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/aXFeZ1J2B3g/hqdefault.jpg" alt="Shape of You video thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">Shape of You</span>
        </span>
      </a>
      <a class="video-card" href="https://www.youtube.com/watch?v=4n9hTMowmYk" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/4n9hTMowmYk/hqdefault.jpg" alt="What Do You Mean video thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">What Do You Mean</span>
        </span>
      </a>
      <a class="video-card" href="https://www.youtube.com/watch?v=wJuUjnG72y4" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/wJuUjnG72y4/hqdefault.jpg" alt="Mega Compilation video thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">Mega Compilation</span>
        </span>
      </a>
      <a class="video-card" href="https://www.youtube.com/watch?v=LPFDsxn_O8o" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/LPFDsxn_O8o/hqdefault.jpg" alt="BAIT video thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">BAIT</span>
        </span>
      </a>
      <a class="video-card" href="https://www.youtube.com/watch?v=VisrPMqK9r0" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/VisrPMqK9r0/hqdefault.jpg" alt="Lights Out video thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">Lights Out</span>
        </span>
      </a>
      <a class="video-card" href="https://www.youtube.com/watch?v=03jnDh7kMvk" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/03jnDh7kMvk/hqdefault.jpg" alt="Old Skool video thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">Old Skool</span>
        </span>
      </a>
      <a class="video-card" href="https://www.youtube.com/watch?v=qvF-QaE9Cfo" rel="noopener" target="_blank">
        <span class="video-thumb">
          <img src="https://img.youtube.com/vi/qvF-QaE9Cfo/hqdefault.jpg" alt="Hymn for the Weekend video thumbnail" loading="lazy" width="320" height="180">
          <span class="video-title">Hymn for the Weekend</span>
        </span>
      </a>
      </div>
    </div>
  </article>
</section>

<section class="life-section story-part" id="album">
  <!-- The left-nav icon already labels this section; the heading is for the page outline. -->
  <h2 class="sr-only">Photo album</h2>

  <article class="chapter" data-chapter>
    <div class="scene">
      <div class="scene-copy">
        <p class="chapter-eyebrow">Photos</p>
        <h3 class="chapter-title">Places.</h3>
        <div class="chapter-voice"><span class="star-slot" data-star-slot aria-hidden="true"></span><p class="chapter-says" data-says>A few places worth remembering. Tap a photo to open it, or tap me to go somewhere else.</p></div>
      </div>
      <div class="photo-reel reel" data-reel>
        {% for photo in site.data.album %}
{% include photo-slide.html eager=true %}
        {% else %}
        <div class="photo-slide photo-slide-placeholder" aria-hidden="true" style="--hue: 210"></div>
        {% endfor %}
      </div>
    </div>
  </article>
</section>

{% include photo-modal.html %}

{% include video-modal.html %}
