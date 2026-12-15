# Instagram feed: the full setup, step by step

This is the record of how the Instagram posts on `/life/` were set up in
November and December 2026. It is written so the setup can be repeated: for
another account, when a token expires, or on another site. It includes the small
steps (logging in, opening Terminal, copying a token), because those are where
we got stuck.

**Tokens.** Never put an Instagram or GitHub token in a chat, a screenshot, a
note in this repository, or a commit. In these steps a token only lives in two
places: your Terminal window (deleted when you close it) and GitHub's secret
storage. If you kept a copy anywhere else while working, delete it once the
token is saved in GitHub.

## Status on 2026-12-11

| Piece | State |
| --- | --- |
| Meta app, business portfolio, configuration | Done |
| `@1mcreative`: professional account, tester invite, token | Done |
| `@straightforkward`, `@lord.unbothered`: tester invite, token | Done on Dec 11 (Part 7) |
| Posts on the live site | All three accounts, read from the `instagram-feed-data` branch. The copy bundled with the site (fetched by hand on Dec 10: [PR #89](https://github.com/1mcreative/personal-site/pull/89), [#99](https://github.com/1mcreative/personal-site/pull/99), [#101](https://github.com/1mcreative/personal-site/pull/101)) is only the fallback now and holds `@1mcreative` alone |
| Tokens saved as GitHub secrets | `IG_TOKEN_1MCREATIVE` (Dec 10), `IG_TOKEN_STRAIGHTFORKWARD` and `IG_TOKEN_LORD_UNBOTHERED` (Dec 11) |
| Scheduled workflow on `main` | Running since [PR #103](https://github.com/1mcreative/personal-site/pull/103) was merged. First run started by hand on Dec 10, 18:31 UTC. The 06:00 UTC daily slot never fired, so since Dec 11 it runs twice a day at 06:23 and 18:23 UTC (Part 6) |
| `instagram-feed-data` branch | Created by that first run: one file, one commit |
| Token expiry date | Unknown (see 2.5, step 7) |

Each run gets image links that last about 4 days (the first run's expire on
Dec 15 from 02:59 UTC), and the scheduled runs replace them long before then. If the
runs stop, the posts disappear about 4 days after the last good one and the
page keeps only each account's profile link; see "When it breaks".

## How it works

1. A GitHub Action runs `scripts/fetch-instagram.js` twice a day.
2. The script uses each token (stored as a GitHub secret) to ask Meta for that
   account's public profile (name, picture, post and follower counts) and
   12 latest posts, merges the posts newest first, and saves it all as
   `assets/data/instagram-feed.json` in the job's own copy of the repo.
3. The Action publishes that one file to the `instagram-feed-data` branch,
   replacing the previous run's. It never touches `main`, so there's no commit
   there and no rebuild of the site.
4. On `/life/`, `assets/js/instagram-feed.js` reads the file from that branch
   (through raw.githubusercontent.com, which serves files from public repos to
   any website). If GitHub doesn't answer, or before the first run has created
   the branch, it falls back to the copy bundled with the site.

Why a separate branch: `main` only accepts reviewed pull requests, and GitHub's
built-in job token can't skip that. Committing to `main` would need a personal
access key stored as a secret, which you'd have to create and renew. The data
branch has no such rule, so the built-in token is enough.

A visitor's browser never talks to Instagram's API and never sees a token,
because anything in a website's code is public. There is no server to host or
pay for.

| File | Role |
| --- | --- |
| `scripts/fetch-instagram.js` | Calls Meta and writes the JSON. Reads tokens from `IG_TOKEN_1MCREATIVE`, `IG_TOKEN_STRAIGHTFORKWARD` and `IG_TOKEN_LORD_UNBOTHERED`. |
| `.github/workflows/instagram-feed.yml` | Runs the script twice a day and publishes the result to `instagram-feed-data`. |
| `instagram-feed-data` branch | The live data: one file, `instagram-feed.json`, in one commit that each run replaces. |
| `assets/data/instagram-feed.json` | The fallback copy bundled with the site (the Dec 10 hand-run fetch). It holds image links, captions, post types and dates, never a token. |
| `assets/js/instagram-feed.js` | Reads the data branch (or the fallback), then fills one row per account: its profile line, then its newest 10 posts. |
| `life/index.md` | The `#instagram` section: one chapter per account with an empty card carousel, loading placeholder, error line and the no-JavaScript profile links. |
| `_layouts/personal.html` | Loads `instagram-feed.js`. |
| `assets/css/personal.css` | The `.ig-feed-*` and `.profile-line` styles (YouTube rows use `.profile-line` too). |

### Why this approach

- Behold.so and Feedframer do this as a service, but their free tiers cover one
  account and this site has three.
- Elfsight's free tier allows more accounts, but it gives you its own widget
  rather than the data, so the row couldn't match the rest of the site.
- Meta's Instagram Basic Display API, which worked with personal accounts, shut
  down in December 2024. That is why every account must be Business or Creator.
- Instagram's embed code needs each post's link added by hand and looks like
  Instagram, not like this site.

## What you need

- The login for each Instagram account.
- A Facebook account. Meta's developer site uses a Facebook login; an Instagram
  login alone doesn't get you in.
- Admin access to `1mcreative/personal-site` on GitHub, and the GitHub CLI
  logged in as `1mcreative` (`gh auth status` shows it). To install it:
  `brew install gh`, then `gh auth login`.
- Node.js 18 or newer (`node -v`). To install it: `brew install node`.
- For the local preview only: Homebrew Ruby and the site's gems (see "Known
  environment quirks" in `CLAUDE.md`).
- Terminal (Applications → Utilities → Terminal). The commands assume zsh, the
  macOS default.

Who does what: the steps that touch a token or your logins are yours (Parts 1
to 3, 4.1 to 4.4, Parts 5 and 6). Claude can do the rest (checking the file,
the preview, the pull requests, starting and checking a workflow run) without
ever needing the token.

## Part 1. Make each Instagram account Business or Creator

Meta's API only reads Business or Creator accounts.

1. Open the Instagram app and switch to the account (`@1mcreative`).
2. Profile → menu (☰) → **Settings** → **Account type and tools** →
   **Switch to professional account**.
3. Pick any category and choose **Creator**. It's free and can be switched back.
4. Repeat for `@straightforkward` and `@lord.unbothered`.

## Part 2. Create the Meta app (once, shared by all the accounts)

### 2.1 Log in to Meta for Developers

1. In a browser, go to [facebook.com](https://www.facebook.com/) and log in.
2. Open [developers.facebook.com](https://developers.facebook.com/). If the top
   right says **Log in**, click it. If it shows your profile picture, you're in.
3. First time only: Meta asks you to register as a developer. Follow its
   prompts.

While you're logged out,
[developers.facebook.com/apps](https://developers.facebook.com/apps/) shows
"Sorry, the link you followed may be broken, or the page may have been
removed." That page means "log in first". The link itself is fine.

### 2.2 Create the app

1. Open [developers.facebook.com/apps](https://developers.facebook.com/apps/)
   and click **Create app**.
2. **App name**: anything, for example "Bhavesh Site Feed". Leave "Instagram",
   "Insta", "IG" and "Facebook" out of it; Meta can reject names that use its
   brands. **Contact email**: your own. Click **Next**.
3. **Use cases**: choose **Manage messaging & content on Instagram** (listed
   under Content management) and click **Next**. If Meta asks for an app type,
   choose **Business**.
4. **Business**: choose **I don't want to connect a business portfolio yet**
   and click **Next**. You'll connect one in 2.4.
5. If a **Requirements** screen mentions App Review, click **Next**. App Review
   isn't needed, because the app only reads accounts you own.
6. Click **Go to dashboard**.

If you chose **Other** in step 3, Instagram won't be in the left menu. Open
**Use cases** → **Add use case** → **Manage messaging & content on Instagram**.

### 2.3 Open the Instagram setup page

1. In the left menu, open **Use cases**, then **Manage messaging & content on
   Instagram**.
2. It lists **Permissions and features**, **API setup with unified login** and
   **API setup with Facebook login**. Open **API setup with unified login**.

Skip the other two. The Facebook-login setup needs a Facebook Page and App
Review. Older guides mention "API setup with Instagram login"; our app,
created in November 2026, didn't offer it.

### 2.4 Connect a business portfolio

Unified login won't continue without one. It's free, and an unverified
portfolio is fine: verification only matters for publishing an app, which this
never does.

1. In the **Business portfolio** section of that page, click the button to
   connect one. If you have none, choose **Create a business portfolio** and
   enter a business name (your own name works), your name and your email.
2. If there's no button there, use **App settings** → **Basic** →
   **Business portfolio** in the left menu.

### 2.5 Create a configuration

The token buttons stay locked until a configuration exists.

1. Under **Configure your app**, click **Create new configuration**. Give it any
   name if asked.
2. Click **Edit permissions**. Keep **instagram_basic**, which reads the
   profile and posts. Remove the rest if Meta lets you (messaging, comments,
   publishing, ads). If it won't, leave them; the token can then do more than
   read, which is one more reason it lives only in GitHub secrets.
3. Under assets, keep the Instagram account. Skip the ad account if it lets
   you.
4. Click **Use this configuration**.
5. **Redirect URL**: `https://bhaveshnakum.com/`. It has to be HTTPS, and it's
   never used.
6. Click **Save**.
7. The preview shows the **access token type** and **expiration**. Write the
   expiration date into the status table above (the date, never the token). We
   didn't, so the current token's expiry is unknown.

Skip **Configure webhooks** and any subscription toggle. Webhooks push events
such as new comments to a server, and this setup has none.

## Part 3. Get a token for one account

Repeat this part for each account.

### 3.1 Invite the account as an Instagram Tester

1. On **API setup with unified login**, find **Generate access tokens** and
   click **Add account**.
2. Enter the Instagram username and send the **Instagram Tester** invite.

### 3.2 Accept the invite

1. In a browser, go to [instagram.com](https://www.instagram.com/) and log in as
   that account. If you're logged in as the other account, log out first.
2. Go to **Settings** → **Website permissions** → **Apps and websites** →
   **Tester invites**.
3. Accept the invite from your app.

### 3.3 Generate and copy the token

1. In the same browser, be logged in to instagram.com as **this** account. Log
   out of any other account first. The token only reads the accounts that
   Meta's login window shares, and that window starts with whoever is logged
   in: on Dec 11 the first tokens for `@straightforkward` and
   `@lord.unbothered` were made while `@1mcreative` was logged in, and both
   read `@1mcreative`.
2. Back on **Generate access tokens**, the account is now listed. Click
   **Generate token** next to it. In the window, check it shows this account
   (switch if not), pick your business portfolio, and tick this account where
   it lists accounts to share.
3. Copy the token. It's one long string of letters and digits starting with
   `EAA`. Copy only that: no label, spaces or quotes. If you lose it, click
   **Generate token** again.
4. Check which account it reads (4.1 and 4.2) before saving it anywhere.

## Part 4. Test the token and fetch the posts on your Mac

This is how the first posts got onto the site, and it's how to check a new
token. Once the workflow has run (Part 6), refresh by running the
workflow instead; see the end of 4.7.

### 4.1 Put the token in a Terminal variable

1. Open Terminal and keep this one window for everything that follows. A
   variable only exists in the window that set it, and closing the window
   deletes it. Don't use an app's Run button for these commands, because it
   may start a different shell.
2. With the token copied, **type** this and press Enter. Don't copy the command
   from this page: copying it replaces the token on your clipboard.

   ```bash
   T=$(pbpaste)
   ```

3. Check that it arrived. This prints only the length:

   ```bash
   echo ${#T}
   ```

   You want a number well over 50. `0` means the clipboard didn't hold the
   token: copy it again and repeat step 2.

### 4.2 Check which account the token reads

```bash
curl -s -w '\n' "https://graph.facebook.com/v27.0/me/assigned_instagram_accounts?fields=id,username&access_token=$T"
```

Expected: `{"data":[{"id":"1784…","username":"1mcreative"}],"paging":{…}}`.
The id isn't secret.

Use `graph.facebook.com`. `graph.instagram.com` answers
`Invalid OAuth access token - Cannot parse access token` (code 190) for these
tokens, even good ones.

### 4.3 Check it can read posts (optional)

Put the id from 4.2 in place of `<ID>`. Meta's "next page" links contain the
token, so the `sed` part blanks it out before anything is printed:

```bash
curl -s "https://graph.facebook.com/v27.0/<ID>/media?fields=id,media_type,permalink,timestamp&limit=3&access_token=$T" | sed 's/access_token=[^"&]*/access_token=REDACTED/g'
```

You should see three posts. Meta's `debug_token` call can't show the expiry for
these tokens (it fails with error 100); the configuration preview (2.5, step 7)
is where to look.

### 4.4 Run the fetch script

1. Check Node: `node -v` should print `v18` or newer.
2. Go to your copy of the repo and start a branch from the latest `main`
   (any branch name works):

   ```bash
   cd path/to/personal-site
   git fetch origin
   git switch -c instagram-feed-refresh origin/main
   ```

3. Run the script, in the same window as 4.1:

   ```bash
   IG_TOKEN_1MCREATIVE="$T" node scripts/fetch-instagram.js
   ```

   Expected:

   ```text
   IG_TOKEN_1MCREATIVE reads @1mcreative: fetched 12 media items
   Skipping IG_TOKEN_STRAIGHTFORKWARD: not set
   Skipping IG_TOKEN_LORD_UNBOTHERED: not set
   Wrote 12 posts to …/assets/data/instagram-feed.json
   ```

   A "Skipping" line is normal for an account that has no token yet.
   `No IG_TOKEN_* secrets are set.` means `T` is empty in this window: go back
   to 4.1. With more tokens, put each in its own variable (Part 7) and name
   them all:
   `IG_TOKEN_1MCREATIVE="$T" IG_TOKEN_STRAIGHTFORKWARD="$T2" IG_TOKEN_LORD_UNBOTHERED="$T3" node scripts/fetch-instagram.js`.

### 4.5 Check the file has no token

```bash
grep -c -E 'access_token|EAA[A-Za-z0-9]{50,}' assets/data/instagram-feed.json
```

It should print `0`. Search for `EAA` followed by 50 or more letters and
digits, as above, not `EAA` alone: the 12-character `edm=` code in Instagram's
image links can contain `EAA`, which made a plain `EAA` search count 12 matches
in a clean file on Dec 11. The file holds image links, captions, post types, dates
and account names, never a token.

### 4.6 Look at it locally

```bash
PATH="/opt/homebrew/opt/ruby/bin:/opt/homebrew/lib/ruby/gems/4.0.0/bin:$PATH" bundle exec jekyll serve --port 4000
```

Open http://localhost:4000/life/ and scroll to Instagram. You should see the
`@1mcreative` profile line, then up to 10 posts, each with its first caption
line and date, and a small icon on videos and multi-photo posts. Stop the
server with Ctrl+C.

Until the workflow has run once, the browser console shows a 404 for
`instagram-feed-data/instagram-feed.json`. That's the page finding no data
branch and using the bundled copy, which is expected.

### 4.7 Put it live

`main` only takes changes through a pull request:

```bash
git add assets/data/instagram-feed.json
git commit -m "Instagram feed: fresh snapshot"
git push -u origin HEAD
gh pr create --fill
```

On the pull request page:

1. Check that the commit list ends with your latest commit. PR #99 was once
   merged a minute before its last push arrived, and that commit needed a
   second pull request.
2. `main` asks for a review, so tick **Merge without waiting for requirements
   to be met (bypass branch protections)**, then merge.
3. Click **Delete branch**.
4. GitHub Pages redeploys `main` in a minute or two. Check
   [bhaveshnakum.com/life/](https://bhaveshnakum.com/life/).

Doing this by hand only buys about four days, because the image links expire
(see "When it breaks"). Parts 5 and 6 make it automatic.

Once the workflow has run, the page reads the data branch, so a file committed
this way only updates the fallback and won't show. Refresh by running the
workflow instead (Part 6, "Run it once").

## Part 5. Save the token as a GitHub secret

Either way works.

**Browser**: open
[the repo's Actions secrets](https://github.com/1mcreative/personal-site/settings/secrets/actions)
(Settings → Secrets and variables → Actions) → **New repository secret**. Name
it `IG_TOKEN_1MCREATIVE`, paste the token as the value, and click
**Add secret**. Pasting into GitHub's own secret form is fine; that is where
the token belongs.

**Terminal**, in a window that has `T` set (4.1), after checking that
`gh auth status` shows `1mcreative`:

```bash
printf %s "$T" | gh secret set IG_TOKEN_1MCREATIVE -R 1mcreative/personal-site
```

It should print `✓ Set Actions secret IG_TOKEN_1MCREATIVE for
1mcreative/personal-site`. `printf %s` passes the token without a trailing
newline.

Then check:

```bash
gh secret list -R 1mcreative/personal-site
```

It should list `IG_TOKEN_1MCREATIVE` (names only; nobody can read a secret's
value back, Claude included). Always check: on 2026-12-10 an earlier save never
went through, and the list stayed empty until the secret was added again later
that day.

The other accounts' secrets are `IG_TOKEN_STRAIGHTFORKWARD` and
`IG_TOKEN_LORD_UNBOTHERED` (Part 7). No account ids are needed: each token
tells the script which account it reads.

## Part 6. Add the scheduled workflow and run it

GitHub only lets a login with the `workflow` permission add files under
`.github/workflows/`. Claude's GitHub login didn't have it, so on 2026-12-10 we
used the Terminal way below, and the file went in with
[PR #103](https://github.com/1mcreative/personal-site/pull/103). Either way
works.

**Terminal** (what we did):

1. Run `gh auth refresh -h github.com -s workflow`. It shows a one-time code and
   asks you to press Enter, which opens github.com/login/device in the browser.
   Paste the code and approve. Terminal then says `✓ Authentication complete.`
2. Claude can then push the file as part of a pull request. Merge it as in 4.7.
3. Optional: take the permission back afterwards with
   `gh auth refresh -h github.com -r workflow`. Claude needs it again to change
   the workflow later.

**Browser**:

1. [github.com/1mcreative/personal-site](https://github.com/1mcreative/personal-site)
   → **Add file** → **Create new file**.
2. Name it `.github/workflows/instagram-feed.yml`. Typing the slashes creates
   the folders.
3. Paste the workflow's text (this repo's `.github/workflows/instagram-feed.yml`).
4. **Commit changes…** → **Create a new branch for this commit and start a pull
   request** → **Propose changes** → **Create pull request**, then merge it as
   in 4.7.

No other setup is needed: the workflow asks for permission to write to the
repo itself (`permissions: contents: write`), even though the repo's default
for workflows is read-only.

Then run it once:

1. Repo → **Actions** → **Refresh Instagram feed** (in the list on the left) →
   **Run workflow** → branch `main` → **Run workflow**.
2. Open the run when it appears (about a minute). The **Fetch posts** step
   should print a `fetched … media items` line for each account that has a
   token (for example `IG_TOKEN_1MCREATIVE reads @1mcreative: fetched 12
   media items`), then `Wrote … posts …`. A `can't read @…` warning means that
   secret holds a token made for another account (see "When it breaks").
   The **Publish to the instagram-feed-data branch** step should end with
   `* [new branch] … -> instagram-feed-data` on the first run, and with
   `(forced update)` on later runs.
3. Open
   [the published file](https://raw.githubusercontent.com/1mcreative/personal-site/instagram-feed-data/instagram-feed.json).
   Its `generatedAt` should be the run's time (in UTC).
4. Reload [bhaveshnakum.com/life/](https://bhaveshnakum.com/life/). No site
   rebuild is needed. GitHub caches that file for up to 5 minutes, so the page
   can lag a run by that much.

From then on it runs twice a day, at about 06:23 and 18:23 UTC (11:53 and
23:53 IST). It started out at 06:00 UTC once a day, but that first scheduled
run on Dec 11 never happened. GitHub's docs say scheduled runs "can be
delayed" and some "may be dropped" at busy times, which include "the start of
every hour", so the times are now off the hour and twice as frequent. A skipped
run sends no email; in Actions, scheduled runs show the event **Scheduled**,
and the ones you start show **Manually run**. Each run
replaces the branch's one commit, so the branch never grows and `main` is never
touched. To refresh by hand, use **Run workflow** again.

## Part 7. Add another account

Done on 2026-12-11 for these two:

| Account | Variable for the check | GitHub secret |
| --- | --- | --- |
| `@straightforkward` | `T2` | `IG_TOKEN_STRAIGHTFORKWARD` |
| `@lord.unbothered` | `T3` | `IG_TOKEN_LORD_UNBOTHERED` |

For each one:

1. Part 1, if it's still a personal account.
2. Part 3 with that account: the tester invite (3.1), accepted while logged in
   to instagram.com as that account (3.2), then a token made while that
   account is logged in (3.3).
3. Check it. In Terminal, **type** `T2=$(pbpaste)` (or `T3=$(pbpaste)`) so the
   clipboard still holds the token, then run:

   ```bash
   curl -s "https://graph.facebook.com/v27.0/me/assigned_instagram_accounts?fields=username&access_token=$T2" | grep -o '"username":"[^"]*"'
   ```

   It prints usernames only, never the token, and it must name this account.
   If it lists several, that token reads all of them, which is fine: the
   script drops duplicate posts. If it prints nothing, `echo ${#T2}` tells you
   whether `T2` is empty.
4. Save it under the secret name in the table, straight from Terminal (Part 5):

   ```bash
   printf %s "$T2" | gh secret set IG_TOKEN_STRAIGHTFORKWARD -R 1mcreative/personal-site
   ```

5. Run the workflow once (Part 6). The account's posts join the row and its
   profile line appears by itself.

What happened on Dec 11: the first tokens saved for both accounts read
`@1mcreative`, because they were made while the browser was logged in to
Instagram as `@1mcreative`. The workflow run still passed, since every token
worked, so the site quietly showed only `@1mcreative`. The step 3 check
caught it. Made again while each account was logged in, the tokens read the
right accounts, and the 14:31 UTC run fetched 12 posts from each. Since then
the script also warns and fails the run when a secret's token can't read the
account it's named for, so this can't pass quietly again.

Each account has its own row on the page, so a busy account can't push a
quieter one out.

A fourth account needs a small code change first: one more entry in `TOKENS`
in `scripts/fetch-instagram.js` (secret name and the account it should read),
one more line in the `env:` block of `.github/workflows/instagram-feed.yml`,
and one more row and plain link in `life/index.md`. A secret name can't contain a
dot, which is why `lord.unbothered` became `IG_TOKEN_LORD_UNBOTHERED`. Changing
the workflow needs the `workflow` permission (Part 6).

## How the page shows the posts

`assets/js/instagram-feed.js` loads the feed from the `instagram-feed-data`
branch, falling back to the bundled `/assets/data/instagram-feed.json` (both
with `cache: "no-cache"`, so a returning visitor gets the new file), and fills
the rows in `life/index.md` (one `.ig-feed-grid` per account, matched by
`data-account`):

- Each account is one chapter in the page's storyboard. Above its row is a profile
  line linking to the Instagram profile: picture, name (any text after a `|`
  is left out), then the handle, posts and followers. Without that data (Meta
  refused the profile, or an older file) it shows the handle and the Instagram
  icon. An account with no posts keeps its chapter and its profile link.
- Then its newest 10 posts (the script fetches up to 12). Each post shows its
  image, its first caption line (trailing hashtags dropped, em dashes turned
  into commas per the site's copy rule), a short date, and a corner icon for
  videos and multi-photo posts.
- A post whose image fails to load is removed. A row with no posts stays
  hidden; its profile line stays. If no row has any, the page says "Couldn't
  load the latest posts right now." The same happens if neither copy of the
  file loads.
- The plain links (`#ig-feed-links` in `life/index.md`) show only when
  JavaScript is off.
- Meta's dates end in `+0000`, which Safari can't parse, so the script rewrites
  that to `+00:00` first.

The JSON looks like this (one post shown):

```json
{
  "generatedAt": "2026-12-10T05:15:17.940Z",
  "profiles": [
    {
      "account": "1mcreative",
      "name": "…",
      "followers": 100,
      "posts": 20,
      "pictureUrl": "https://scontent….cdninstagram.com/…&oe=…"
    }
  ],
  "posts": [
    {
      "id": "1790…",
      "permalink": "https://www.instagram.com/p/…/",
      "imageUrl": "https://scontent….cdninstagram.com/…&oe=…",
      "caption": "…",
      "mediaType": "IMAGE",
      "timestamp": "2026-11-22T…+0000",
      "account": "1mcreative"
    }
  ]
}
```

`mediaType` is `IMAGE`, `VIDEO` or `CAROUSEL_ALBUM`. For a video, `imageUrl` is
its thumbnail, because Meta's `media_url` for a video is the video file.

## Reusing this on another site

1. Copy `scripts/fetch-instagram.js` and `.github/workflows/instagram-feed.yml`. Change
   `TOKENS` in the script (each secret name and the account it should read)
   and the `env:` block in the workflow to one name per token.
2. Do Parts 1 to 6 for that repo. The Redirect URL in 2.5 can be that site's
   homepage.
3. For the page, copy `instagram-feed.js` (change the repo in `DATA_URLS`), the
   `#instagram` markup and the `.ig-feed-*` / `.profile-line` CSS, or write
   your own reader for the JSON above. The repo has to be public, or
   raw.githubusercontent.com won't serve the data branch to visitors.
4. If the site is built with Jekyll, add the guide to `exclude` in
   `_config.yml`, as this repo does. Otherwise Jekyll publishes it on the site.

## When it breaks

- **"Sorry, the link you followed may be broken" on developers.facebook.com**:
  you're logged out (2.1).
- **No Instagram in the app's left menu**: add the use case (end of 2.2).
- **"Business portfolio required"**: 2.4.
- **Token buttons locked**: create the configuration first (2.5).
- **`echo ${#T}` prints 0**: `T` is empty. It was set in another window, or the
  clipboard held something else, often the command itself copied from a chat
  or this page. Copy the token and type `T=$(pbpaste)` again.
- **Code 190, "Cannot parse access token"**: the call went to
  graph.instagram.com. Use graph.facebook.com.
- **Code 190, "Error validating access token"** (expired or revoked): get a new
  token (3.3), save it again (Part 5), and run the workflow.
- **Error 100 from `debug_token`**: expected for these tokens; ignore it.
- **A workflow run failed**: open its log, which names the token and Meta's
  error. If some tokens failed, the other accounts' posts were still
  published; the run is marked failed on purpose so GitHub emails you.
  If every token failed, nothing is published and the page keeps the last good
  data until its image links expire.
- **A run warns `IG_TOKEN_… can't read @…`**: that secret holds a working token
  for another account (the log line before it says which, and a
  `holds the same token as` line means it's a copy of another secret). Make a
  new token while logged in as the right account (3.3), check it (Part 7,
  step 3) and update the secret. The other accounts' posts still went live.
- **A profile line shows only the handle and the Instagram icon**: Meta refused
  that account's profile (the run's log has a `could not read the profile`
  warning) or the file is from before profiles were saved. Posts still publish.
- **The publish step fails with a 403**: the workflow's
  `permissions: contents: write` was removed, or someone added a protection
  rule to `instagram-feed-data`.
- **The page shows old posts right after a run**: GitHub caches the published
  file for up to 5 minutes. Wait and reload.
- **The browser console shows a 404 for `instagram-feed-data`**: the workflow
  hasn't run yet, so the branch doesn't exist and the page is using the bundled
  copy (4.6).
- **The scheduled runs stopped**: GitHub turns off scheduled workflows in a public
  repo after 60 days without activity. Actions → **Refresh Instagram feed** →
  **Enable workflow**.
- **No Scheduled runs at all, only Manually run ones**: GitHub skipped them
  without telling anyone, which is what happened to the 06:00 UTC slot on
  Dec 11. Keep the cron off the start of the hour (Part 6), and start a run by
  hand if the newest posts are more than a day old.
- **Posts disappeared and the profile links show instead**: the image links
  expired. Each fetch gets links that last about 4 days and 8 hours from the
  moment it runs. Measured on Dec 10: a fetch at 03:14 UTC got links expiring
  Dec 14 from 11:24 UTC, and one at 05:15 UTC got links from 13:18 UTC. So a
  new fetch fixes it: a workflow run, or Part 4 before the workflow exists.
  Each `imageUrl` has an `oe=` stamp, a hex Unix time; this prints the expiry
  of every image in the bundled file:

  ```bash
  for h in $(grep -o 'oe=[0-9A-Fa-f]*' assets/data/instagram-feed.json | cut -d= -f2 | sort -u); do date -u -r $((16#$h)) "+%Y-%m-%d %H:%M UTC"; done | sort | uniq -c
  ```

- **A merged pull request is missing a commit**: it was merged before the last
  push arrived (this happened with PR #99). Check the commit list before
  merging (4.7).
- **A merged branch still shows as "ahead of main"**: GitHub's rebase merge
  gives the commits new ids. `git cherry -v origin/main <branch>` marks commits
  already in `main` with `-`; if they all are, delete the branch.
- **Meta changed something**: it has more than once (Basic Display shut down,
  and the Instagram-login setup isn't offered to new apps). Check Meta's
  [Get started with Unified Login](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started)
  page and update this guide. That's the cost of not paying for Behold.

## References

- Meta: [Get started with Unified Login](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started)
- Meta: [Unified Login permissions](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/permissions)
