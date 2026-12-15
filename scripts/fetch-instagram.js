#!/usr/bin/env node
// Writes assets/data/instagram-feed.json: a merged, newest-first list of posts from
// every Instagram account the IG_TOKEN_* secrets can read. A self-hosted alternative to
// Behold.so, whose free tier covers 1 account (this site has 3). Run twice a day by
// .github/workflows/instagram-feed.yml, which publishes the file to the
// instagram-feed-data branch that the frontend reads.
//
// Tokens come from the Meta app dashboard: "API setup with unified login" > Generate
// token. Those are system-user tokens, so they go to graph.facebook.com (graph.instagram.com
// rejects them), and each token reports which Instagram account(s) it can read, so no
// account IDs are configured. Verified with a real token: /me/assigned_instagram_accounts,
// then /<id>/media. A media item's thumbnail_url only exists on VIDEO items (their media_url
// is the video file, not an image). Instagram's image URLs are temporary (about 4 days),
// which is why this runs twice a day. See INSTAGRAM_SETUP.md.

const fs = require("fs");
const path = require("path");

// Secret name → the account its token is meant to read. A secret name can't hold a dot,
// so lord.unbothered's is LORD_UNBOTHERED.
const TOKENS = {
  IG_TOKEN_1MCREATIVE: "1mcreative",
  IG_TOKEN_STRAIGHTFORKWARD: "straightforkward",
  IG_TOKEN_LORD_UNBOTHERED: "lord.unbothered"
};
const GRAPH = "https://graph.facebook.com/v27.0";
const OUTPUT_PATH = path.join(__dirname, "..", "assets", "data", "instagram-feed.json");
const MEDIA_FIELDS = "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp";
const MEDIA_LIMIT = 12;
const PROFILE_FIELDS = "name,followers_count,media_count,profile_picture_url";

async function graphGet(route, token) {
  const sep = route.includes("?") ? "&" : "?";
  const res = await fetch(GRAPH + route + sep + "access_token=" + encodeURIComponent(token));
  const body = await res.text();
  if (!res.ok) throw new Error(res.status + " " + body);
  return JSON.parse(body);
}

function toImageUrl(item) {
  return item.media_type === "VIDEO" ? item.thumbnail_url : item.media_url;
}

async function postsForToken(token, env) {
  const accounts = (await graphGet("/me/assigned_instagram_accounts?fields=id,username", token)).data || [];
  if (!accounts.length) throw new Error("this token has no Instagram account assigned");

  const posts = [];
  const profiles = [];
  for (const account of accounts) {
    // The page's profile card. Optional: if Meta refuses it, the posts still publish.
    try {
      const p = await graphGet("/" + account.id + "?fields=" + PROFILE_FIELDS, token);
      profiles.push({
        account: account.username,
        name: p.name || "",
        followers: p.followers_count,
        posts: p.media_count,
        pictureUrl: p.profile_picture_url || ""
      });
    } catch (err) {
      console.log("::warning::" + env + " could not read the profile of @" + account.username + ": " + err.message);
    }

    const media = (await graphGet("/" + account.id + "/media?fields=" + MEDIA_FIELDS + "&limit=" + MEDIA_LIMIT, token)).data || [];
    console.log(env + " reads @" + account.username + ": fetched " + media.length + " media items");
    for (const item of media) {
      const imageUrl = toImageUrl(item);
      if (!imageUrl || !item.permalink) continue;
      posts.push({
        id: item.id,
        permalink: item.permalink,
        imageUrl: imageUrl,
        caption: item.caption || "",
        mediaType: item.media_type,
        timestamp: item.timestamp,
        account: account.username
      });
    }
  }
  return { posts: posts, profiles: profiles, usernames: accounts.map(function (a) { return a.username; }) };
}

async function run() {
  const all = [];
  const profiles = new Map(); // by account, so two tokens reading one account give one profile
  let configured = 0;
  let failed = 0;
  let wrongAccount = false;
  const firstEnvFor = new Map(); // token → first secret holding it; the token itself is never printed

  for (const env of Object.keys(TOKENS)) {
    const token = process.env[env];
    if (!token) {
      console.error("Skipping " + env + ": not set");
      continue;
    }
    if (firstEnvFor.has(token)) console.log(env + " holds the same token as " + firstEnvFor.get(token));
    else firstEnvFor.set(token, env);
    configured++;
    try {
      const result = await postsForToken(token, env);
      all.push(...result.posts);
      result.profiles.forEach(function (p) { profiles.set(p.account, p); });
      // A working token for the wrong account is a silent failure (the run used to stay
      // green while an account was missing), so warn and fail the run to email the owner.
      if (!result.usernames.includes(TOKENS[env])) {
        wrongAccount = true;
        console.log("::warning::" + env + " can't read @" + TOKENS[env] + " (it reads @" + result.usernames.join(", @") + "). Make a new token while logged in to Instagram as @" + TOKENS[env] + ", check it, then update the secret. See INSTAGRAM_SETUP.md, Part 7.");
      }
    } catch (err) {
      failed++;
      console.error(env + " failed: " + err.message);
    }
  }

  if (configured === failed) {
    console.error(configured ? "Every token failed, leaving the existing feed file untouched." : "No IG_TOKEN_* secrets are set.");
    process.exit(1);
  }

  // One token can list several accounts, or two tokens can overlap, so dedupe by post id.
  // No overall cap: a cut to the newest N would let a busy account push a quieter one
  // out of the file. The page picks a fair share of these (see instagram-feed.js).
  const seen = new Set();
  const posts = all
    .filter(function (p) { return !seen.has(p.id) && seen.add(p.id); })
    .sort(function (a, b) { return new Date(b.timestamp) - new Date(a.timestamp); });

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify({ generatedAt: new Date().toISOString(), profiles: [...profiles.values()], posts: posts }, null, 2) + "\n");
  console.log("Wrote " + posts.length + " posts to " + OUTPUT_PATH);

  // A partial failure still publishes what worked, but fails the run so GitHub emails the owner.
  if (failed || wrongAccount) process.exitCode = 1;
}

run().catch(function (err) {
  console.error("Unexpected failure:", err);
  process.exit(1);
});
