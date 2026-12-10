# Instagram feed: the full setup, step by step

This is the record of how the Instagram posts on `/life/` were set up in
November and December 2026. It is written so the setup can be repeated: for the
second account, when a token expires, or on another site. It includes the small
steps (logging in, opening Terminal, copying a token), because those are where
we got stuck.

**Tokens.** Never put an Instagram or GitHub token in a chat, a screenshot, a
note in this repository, or a commit. In these steps a token only lives in two
places: your Terminal window (deleted when you close it) and GitHub's secret
storage. If you kept a copy anywhere else while working, delete it once the
token is saved in GitHub.

## Status on 2026-12-10

| Piece | State |
| --- | --- |
| Meta app, business portfolio, configuration | Done |
| `@1mcreative`: professional account, tester invite, token | Done |
| `@straightforkward` | Added as a tester. No token yet (Part 7) |
| Posts on the live site | Live: a snapshot fetched by hand on Dec 10, 05:15 UTC, bundled with the site ([PR #89](https://github.com/1mcreative/personal-site/pull/89), [#99](https://github.com/1mcreative/personal-site/pull/99), [#101](https://github.com/1mcreative/personal-site/pull/101)) |
| Token saved as a GitHub secret | Not yet. `gh secret list` is empty (Part 5) |
| Daily workflow on `main` | Not yet. Its full text is in Appendix A (Part 6) |
| `instagram-feed-data` branch | Not yet. The workflow's first run creates it |
| Token expiry date | Unknown (see 2.5, step 7) |

The image links in the live snapshot expire on **Dec 14, 2026, from 13:18 UTC
(18:48 IST)**. After that the site hides the posts and shows the plain profile
links. Parts 5 and 6 make the refresh automatic; until then, running Part 4
again buys about four more days.

## How it works

1. A GitHub Action runs `scripts/fetch-instagram.js` once a day.
2. The script uses each token (stored as a GitHub secret) to ask Meta for that
   account's 12 latest posts, merges them newest first, and saves them as
   `assets/data/instagram-feed.json` in the job's own copy of the repo.
3. The Action publishes that one file to the `instagram-feed-data` branch,
   replacing the previous day's. It never touches `main`, so there's no daily
   commit there and no daily rebuild of the site.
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
| `scripts/fetch-instagram.js` | Calls Meta and writes the JSON. Reads tokens from `IG_TOKEN_1MCREATIVE` and `IG_TOKEN_STRAIGHTFORKWARD`. |
| `.github/workflows/instagram-feed.yml` | Runs the script daily and publishes the result to `instagram-feed-data`. Not in the repo yet; the full text is in Appendix A. |
| `instagram-feed-data` branch | The live data: one file, `instagram-feed.json`, in one commit that each run replaces. |
| `assets/data/instagram-feed.json` | The fallback copy bundled with the site (the Dec 10 hand-run fetch). It holds image links, captions, post types and dates, never a token. |
| `assets/js/instagram-feed.js` | Reads the data branch (or the fallback), then draws one profile card per account and up to 10 posts. |
| `life/index.md` | The `#instagram` section: loading placeholder, grid, error line and plain profile links. |
| `_layouts/personal.html` | Loads `instagram-feed.js`. |
| `assets/css/personal.css` | The `.ig-feed-*` and `.ig-profile-card` styles. |

### Why this approach

- Behold.so and Feedframer do this as a service, but their free tiers cover one
  account and this site has two.
- Elfsight's free tier allows more accounts, but it gives you its own widget
  rather than the data, so the row couldn't match the rest of the site.
- Meta's Instagram Basic Display API, which worked with personal accounts, shut
  down in December 2024. That is why both accounts must be Business or Creator.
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
4. Repeat for `@straightforkward`.

## Part 2. Create the Meta app (once, shared by both accounts)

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

1. Back on **Generate access tokens**, the account is now listed. Click
   **Generate token** next to it, and log in to Instagram if a window asks.
2. Copy the token. It's one long string of letters and digits starting with
   `EAA`. Copy only that: no label, spaces or quotes. If you lose it, click
   **Generate token** again.

## Part 4. Test the token and fetch the posts on your Mac

This is how the first posts got onto the site, and it's how to check a new
token. Once the daily workflow has run (Part 6), refresh by running the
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
   1mcreative: fetched 12 media items
   Skipping IG_TOKEN_STRAIGHTFORKWARD: not set
   Wrote 12 posts to …/assets/data/instagram-feed.json
   ```

   The "Skipping" line is normal until the second account has a token.
   `No IG_TOKEN_* secrets are set.` means `T` is empty in this window: go back
   to 4.1. With both tokens, run
   `IG_TOKEN_1MCREATIVE="$T" IG_TOKEN_STRAIGHTFORKWARD="$T2" node scripts/fetch-instagram.js`.

### 4.5 Check the file has no token

```bash
grep -c -E 'access_token|EAA' assets/data/instagram-feed.json
```

It should print `0`. The file holds image links, captions, post types, dates
and account names, never a token.

### 4.6 Look at it locally

```bash
PATH="/opt/homebrew/opt/ruby/bin:/opt/homebrew/lib/ruby/gems/4.0.0/bin:$PATH" bundle exec jekyll serve --port 4000
```

Open http://localhost:4000/life/ and scroll to Instagram. You should see the
`@1mcreative` profile card, then up to 10 posts, each with its first caption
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
value back, Claude included). On 2026-12-10 the list was empty: an earlier save
never went through, so this step still has to be done.

The second account's secret is `IG_TOKEN_STRAIGHTFORKWARD` (Part 7). No account
ids are needed: each token tells the script which account it reads.

## Part 6. Add the daily workflow and run it

GitHub only lets a token with the `workflow` permission add files under
`.github/workflows/`. Claude's GitHub login doesn't have that permission yet,
so the file isn't in the repo; its full text is in Appendix A. Add it one of
two ways.

**Terminal** (less copying):

1. Run `gh auth refresh -h github.com -s workflow`. It shows a one-time code and
   opens the browser; enter the code and approve.
2. Claude can then push the file as a pull request. Merge it as in 4.7.

**Browser**:

1. [github.com/1mcreative/personal-site](https://github.com/1mcreative/personal-site)
   → **Add file** → **Create new file**.
2. Name it `.github/workflows/instagram-feed.yml`. Typing the slashes creates
   the folders.
3. Paste the text from Appendix A.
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
   should print `1mcreative: fetched 12 media items` and `Wrote 12 posts …`.
   The **Publish to the instagram-feed-data branch** step should end with
   `* [new branch] … -> instagram-feed-data` on the first run, and with
   `(forced update)` on later runs.
3. Open
   [the published file](https://raw.githubusercontent.com/1mcreative/personal-site/instagram-feed-data/instagram-feed.json).
   Its `generatedAt` should be the run's time (in UTC).
4. Reload [bhaveshnakum.com/life/](https://bhaveshnakum.com/life/). No site
   rebuild is needed. GitHub caches that file for up to 5 minutes, so the page
   can lag a run by that much.

From then on it runs every day at around 06:00 UTC (11:30 IST). Each run
replaces the branch's one commit, so the branch never grows and `main` is never
touched. To refresh by hand, use **Run workflow** again.

## Part 7. Add the second account

This hasn't been done yet, so it's the plan rather than a record.

1. Part 1 for `@straightforkward`, if it's still a personal account.
2. Part 3. It's already been added as a tester, so accept its invite if you
   haven't (3.2), then click **Generate token** next to it and copy it.
3. Optionally check it: in Terminal, type `T2=$(pbpaste)`, check it with
   `echo ${#T2}`, and run the 4.2 check with `$T2` in place of `$T`. It should
   name `straightforkward`.
4. Save it as in Part 5, under the name `IG_TOKEN_STRAIGHTFORKWARD`.
5. Run the workflow once (Part 6). Both accounts' posts merge into one row,
   newest first, and a second profile card appears by itself.

## How the page shows the posts

`assets/js/instagram-feed.js` loads the feed from the `instagram-feed-data`
branch, falling back to the bundled `/assets/data/instagram-feed.json` (both
with `cache: "no-cache"`, so a returning visitor gets the new file), and builds
the row:

- One profile card per account, in the order the accounts first appear, linking
  to the Instagram profile.
- Then up to 10 posts. Each shows its image, its first caption line (trailing
  hashtags dropped, em dashes turned into commas per the site's copy rule), a
  short date, and a corner icon for videos and multi-photo posts.
- A post whose image fails to load is removed. If none are left, the row hides
  and the page shows "Couldn't load the latest posts right now." with the plain
  profile links. The same happens if neither copy of the file loads.
- The plain links (`#ig-feed-links` in `life/index.md`) also show when
  JavaScript is off.
- Meta's dates end in `+0000`, which Safari can't parse, so the script rewrites
  that to `+00:00` first.

The JSON looks like this (one post shown):

```json
{
  "generatedAt": "2026-12-10T05:15:17.940Z",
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

1. Copy `scripts/fetch-instagram.js` and the workflow in Appendix A. Change
   `TOKEN_ENVS` in the script and the `env:` block in the workflow to one name
   per token.
2. Do Parts 1 to 6 for that repo. The Redirect URL in 2.5 can be that site's
   homepage.
3. For the page, copy `instagram-feed.js` (change the repo in `DATA_URLS`), the
   `#instagram` markup and the `.ig-feed-*` / `.ig-profile-card` CSS, or write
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
  error. If only one account's token failed, the other account's posts were
  still published; the run is marked failed on purpose so GitHub emails you.
  If every token failed, nothing is published and the page keeps the last good
  data until its image links expire.
- **The publish step fails with a 403**: the workflow's
  `permissions: contents: write` was removed, or someone added a protection
  rule to `instagram-feed-data`.
- **The page shows old posts right after a run**: GitHub caches the published
  file for up to 5 minutes. Wait and reload.
- **The browser console shows a 404 for `instagram-feed-data`**: the workflow
  hasn't run yet, so the branch doesn't exist and the page is using the bundled
  copy (4.6).
- **The daily runs stopped**: GitHub turns off scheduled workflows in a public
  repo after 60 days without activity. Actions → **Refresh Instagram feed** →
  **Enable workflow**.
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

## Appendix A. `.github/workflows/instagram-feed.yml`

The workflow file, kept here because it isn't in the repo yet (Part 6). Copy it
exactly.

```yaml
name: Refresh Instagram feed

on:
  schedule:
    # Daily: each fetch gets image links that last about 4 days, so a daily
    # refresh keeps a few days of slack if one run fails.
    - cron: "0 6 * * *"
  workflow_dispatch: {}

permissions:
  contents: write

jobs:
  refresh:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: "20"

      - name: Fetch posts
        env:
          IG_TOKEN_1MCREATIVE: ${{ secrets.IG_TOKEN_1MCREATIVE }}
          IG_TOKEN_STRAIGHTFORKWARD: ${{ secrets.IG_TOKEN_STRAIGHTFORKWARD }}
        run: node scripts/fetch-instagram.js

      # Publishes to its own branch, not main: main requires a reviewed PR, which
      # the built-in token can't skip, and the page reads this branch directly
      # (assets/js/instagram-feed.js). Each run replaces the branch with one
      # fresh commit, so it never grows.
      # always(): if only one account's token failed, the script still wrote the
      # other account's posts and failed the run on purpose so the owner gets an
      # email. Those posts should still go live.
      - name: Publish to the instagram-feed-data branch
        if: always()
        run: |
          # Every token failed: the script left the file untouched, so keep the last good data.
          if git diff --quiet -- assets/data/instagram-feed.json; then
            echo "Feed not updated, nothing to publish"
            exit 0
          fi
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          blob=$(git hash-object -w assets/data/instagram-feed.json)
          tree=$(printf '100644 blob %s\tinstagram-feed.json\n' "$blob" | git mktree)
          commit=$(git commit-tree "$tree" -m "Instagram feed data")
          git push --force origin "$commit:refs/heads/instagram-feed-data"
```
