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
  var POST_COUNT = 10; // each account gets its own Netflix-style "Top 10" row

  var loadingEl = document.getElementById("ig-feed-loading");
  // One row per account, in life/index.md: a new account needs a new row there.
  var gridEls = Array.prototype.slice.call(document.querySelectorAll(".ig-feed-grid[data-account]"));
  var errorEl = document.getElementById("ig-feed-error");
  var linksEl = document.getElementById("ig-feed-links");
  if (!loadingEl || !gridEls.length || !errorEl) return;

  // Fixed markup, never feed data, so innerHTML is safe for these.
  var ICON_INSTAGRAM = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="6" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.5" stroke="currentColor" stroke-width="1.8"/><circle cx="17.2" cy="6.8" r="1.15" fill="currentColor"/></svg>';
  var BADGES = {
    VIDEO: { label: "Video", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>' },
    CAROUSEL_ALBUM: { label: "Several photos", svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="7" width="13" height="13" rx="2.5" stroke="currentColor" stroke-width="2"/><path d="M8 4h10.5A2.5 2.5 0 0 1 21 6.5V17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' }
  };

  // Each account's profile line stands in its row from the start (handle only), so a
  // stop is never empty. The links block is only for visitors without JavaScript.
  gridEls.forEach(function (grid) {
    grid.profileLine = profileLine({ account: grid.getAttribute("data-account") });
    var chapter = grid.closest("[data-chapter]");
    var slot = chapter && chapter.querySelector("[data-profile]");
    if (slot) slot.appendChild(grid.profileLine);
    else grid.before(grid.profileLine);
  });
  if (linksEl) linksEl.hidden = true;
  loadingEl.hidden = false;

  loadFeed(0)
    .then(function (data) {
      var posts = (data && data.posts) || [];
      if (!posts.length) throw new Error("Instagram feed data has no posts yet");
      renderRows(posts, data.profiles || []);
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

  // An account with no posts keeps its row hidden; its profile line stays.
  function renderRows(posts, profiles) {
    var filled = gridEls.filter(function (grid) {
      var account = grid.getAttribute("data-account");
      var profile = profiles.find(function (p) { return p.account === account; });
      if (profile) {
        var line = profileLine(profile);
        grid.profileLine.replaceWith(line);
        grid.profileLine = line;
      }
      var own = posts.filter(function (post) { return post.account === account; }).slice(0, POST_COUNT);
      own.forEach(function (post) { grid.appendChild(postCard(post, grid)); });
      grid.hidden = !own.length;
      return own.length;
    });
    if (!filled.length) return showError();
    loadingEl.hidden = true;
  }

  // The account's picture, name and counts when the feed has them
  // (scripts/fetch-instagram.js), else its handle. Kiddo tells the story, so it says nothing
  // itself. Text goes in with textContent. Same markup as _includes/profile-line.html.
  function profileLine(profile) {
    var link = el("a", "profile-line");
    link.href = "https://www.instagram.com/" + encodeURIComponent(profile.account) + "/";
    link.target = "_blank";
    link.rel = "me noopener";

    var avatar = el("span", "profile-line-avatar");
    avatar.innerHTML = ICON_INSTAGRAM; // shows when there is no picture
    if (profile.pictureUrl) {
      var img = document.createElement("img");
      img.alt = "";
      img.loading = "lazy";
      img.onerror = function () { img.remove(); }; // Instagram's image links expire
      img.src = profile.pictureUrl;
      avatar.appendChild(img);
    }
    link.appendChild(avatar);

    // "Lord Unbothered | Cat Memes" is a name and a tagline; the name is enough here.
    var name = plain(profile.name).split("|")[0].trim();
    link.appendChild(el("span", "profile-line-name", name || "@" + profile.account));
    var meta = [name ? "@" + profile.account : "", count(profile.posts, "post"), count(profile.followers, "follower")]
      .filter(Boolean).join(" · ");
    link.appendChild(el("span", "profile-line-meta", (meta || "View profile") + "\u00a0↗"));
    return link;
  }

  // "1.2K followers". English, because Indian locales abbreviate a thousand as "T".
  function count(n, noun) {
    if (typeof n !== "number") return "";
    var short = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
    return short + " " + noun + (n === 1 ? "" : "s");
  }

  // Em dashes become commas because the site never shows one (see CLAUDE.md).
  function plain(text) {
    return String(text || "").replace(/\s*—\s*/g, ", ");
  }

  function postCard(post, grid) {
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
      if (grid.querySelector(".ig-feed-item")) return;
      grid.hidden = true;
      if (gridEls.every(function (row) { return row.hidden; })) showError();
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

  // First caption line that isn't only hashtags, minus trailing hashtags.
  function captionLine(caption) {
    var lines = String(caption || "").split("\n");
    for (var i = 0; i < lines.length; i++) {
      var line = plain(lines[i].replace(/(\s*#[^\s#]+)+\s*$/, "")).trim();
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
    gridEls.forEach(function (grid) { grid.hidden = true; });
    errorEl.hidden = false;
  }
})();
