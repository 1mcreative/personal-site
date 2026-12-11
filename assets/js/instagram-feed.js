// Self-hosted alternative to Behold.so, whose free tier only covers 1
// connected Instagram account — this site has 3. A scheduled GitHub
// Action (.github/workflows/instagram-feed.yml, see scripts/fetch-instagram.js)
// reads every account and publishes their merged, timestamp-sorted
// posts to the instagram-feed-data branch; this fetches that file.
// No third-party service, no API key ever touches the browser, no
// per-source limit.
(function () {
  // The workflow publishes to its own branch because main needs a reviewed
  // PR, which its built-in token can't skip. Until that branch exists, or if
  // GitHub doesn't answer, fall back to the snapshot bundled with the site.
  var DATA_URLS = [
    "https://raw.githubusercontent.com/1mcreative/personal-site/instagram-feed-data/instagram-feed.json",
    "/assets/data/instagram-feed.json"
  ];
  var POST_COUNT = 10; // one Netflix-style "Top 10" row

  var loadingEl = document.getElementById("ig-feed-loading");
  var gridEl = document.getElementById("ig-feed-grid");
  var errorEl = document.getElementById("ig-feed-error");
  var linksEl = document.getElementById("ig-feed-links");
  if (!loadingEl || !gridEl || !errorEl) return;

  // Fixed markup, never feed data, so innerHTML is safe for these.
  var ICON_INSTAGRAM = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="6" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.5" stroke="currentColor" stroke-width="1.8"/><circle cx="17.2" cy="6.8" r="1.15" fill="currentColor"/></svg>';
  var BADGES = {
    VIDEO: { label: "Video", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>' },
    CAROUSEL_ALBUM: { label: "Several photos", svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="7" width="13" height="13" rx="2.5" stroke="currentColor" stroke-width="2"/><path d="M8 4h10.5A2.5 2.5 0 0 1 21 6.5V17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' }
  };

  loadFeed(0)
    .then(function (data) {
      var posts = (data && data.posts) || [];
      if (!posts.length) throw new Error("Instagram feed data has no posts yet");
      renderGrid(pickPosts(posts, POST_COUNT));
    })
    .catch(function (err) {
      console.error("Instagram feed:", err);
      showError();
    });

  // no-cache, not the default: the workflow rewrites this file twice
  // a day, and a returning visitor's browser otherwise has no reason to
  // ever re-check it once cached — confirmed directly in this session's
  // own local testing, where a stale cached response persisted across a
  // brand new tab until this was added.
  function loadFeed(i) {
    return fetch(DATA_URLS[i], { cache: "no-cache" })
      .then(function (res) {
        if (!res.ok) throw new Error("Instagram feed data request failed: " + res.status);
        return res.json();
      })
      .catch(function (err) {
        if (i + 1 < DATA_URLS.length) return loadFeed(i + 1);
        throw err;
      });
  }

  // Accounts share the row: each one's newest post, then each one's second
  // newest, and so on, so a busy account can't push a quieter one (and its
  // profile card) off the row. The picks keep the file's newest-first order.
  function pickPosts(posts, count) {
    var queues = new Map(); // keeps insertion order: the most recently active account first
    posts.forEach(function (post) {
      if (!queues.has(post.account)) queues.set(post.account, []);
      queues.get(post.account).push(post);
    });
    var picked = [];
    for (var round = 0; picked.length < count && picked.length < posts.length; round++) {
      queues.forEach(function (queue) {
        if (queue[round] && picked.length < count) picked.push(queue[round]);
      });
    }
    return posts.filter(function (post) { return picked.indexOf(post) !== -1; });
  }

  function renderGrid(posts) {
    // One profile card per account, first in the row like the YouTube channel
    // cards, backed by that account's newest post. It replaces the handle links.
    var seen = {};
    posts.forEach(function (post) {
      if (post.account && !seen[post.account]) {
        seen[post.account] = true;
        gridEl.appendChild(profileCard(post));
      }
    });
    posts.forEach(function (post) { gridEl.appendChild(postCard(post)); });

    loadingEl.hidden = true;
    gridEl.hidden = false;
    if (linksEl) linksEl.hidden = true;
  }

  function profileCard(post) {
    var card = el("a", "ig-profile-card video-channel-card");
    card.href = "https://www.instagram.com/" + encodeURIComponent(post.account) + "/";
    card.target = "_blank";
    card.rel = "me noopener";

    var inner = el("span", "video-channel-card-inner");
    inner.style.setProperty("--channel-bg", 'url("' + String(post.imageUrl).replace(/["\\\n]/g, encodeURIComponent) + '")');
    var icon = el("span", "video-channel-card-icon");
    icon.innerHTML = ICON_INSTAGRAM;
    inner.appendChild(icon);
    inner.appendChild(el("span", "video-channel-card-name", "@" + post.account));
    inner.appendChild(el("span", "video-channel-card-cta", "View profile ↗"));
    card.appendChild(inner);
    return card;
  }

  function postCard(post) {
    var item = el("a", "ig-feed-item");
    item.href = post.permalink;
    item.target = "_blank";
    item.rel = "noopener";

    var caption = captionLine(post.caption);
    var img = document.createElement("img");
    img.src = post.imageUrl;
    img.alt = caption ? "" : "Instagram post"; // the visible caption names the link
    img.loading = "lazy";
    // Instagram's image links expire after about 5 days, so if the scheduled refresh
    // stops, drop the dead tile instead of showing a broken icon.
    img.onerror = function () {
      item.remove();
      if (!gridEl.querySelector(".ig-feed-item")) showError();
    };
    item.appendChild(img);

    var badge = BADGES[post.mediaType];
    if (badge) {
      var badgeEl = el("span", "ig-feed-badge");
      badgeEl.innerHTML = badge.svg;
      item.appendChild(badgeEl);
    }

    var meta = el("span", "ig-feed-meta");
    if (badge) meta.appendChild(el("span", "sr-only", badge.label + ": "));
    if (caption) meta.appendChild(el("span", "ig-feed-caption", caption));
    var date = shortDate(post.timestamp);
    if (date) meta.appendChild(el("span", "ig-feed-date", date));
    item.appendChild(meta);
    return item;
  }

  // First caption line that isn't only hashtags, minus trailing hashtags. Em dashes
  // become commas because the site never shows one (see CLAUDE.md).
  function captionLine(caption) {
    var lines = String(caption || "").split("\n");
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].replace(/(\s*#[^\s#]+)+\s*$/, "").replace(/\s*—\s*/g, ", ").trim();
      if (line) return line;
    }
    return "";
  }

  // Graph API timestamps end in "+0000", which Safari's Date parser rejects.
  function shortDate(timestamp) {
    var d = new Date(String(timestamp).replace(/([+-]\d{2})(\d{2})$/, "$1:$2"));
    if (isNaN(d)) return "";
    var opts = { day: "numeric", month: "short" };
    if (d.getFullYear() !== new Date().getFullYear()) opts.year = "numeric";
    return d.toLocaleDateString(undefined, opts);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function showError() {
    loadingEl.hidden = true;
    gridEl.hidden = true;
    errorEl.hidden = false;
    if (linksEl) linksEl.hidden = false;
  }
})();
