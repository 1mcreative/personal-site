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
| `@straightforkward` | Added as a tester. No token yet (Part 8) |
| Posts on the live site | Live: a snapshot fetched by hand on Dec 10, 05:15 UTC ([PR #89](https://github.com/1mcreative/personal-site/pull/89), [#99](https://github.com/1mcreative/personal-site/pull/99), [#101](https://github.com/1mcreative/personal-site/pull/101)) |
| Tokens saved as GitHub secrets | Not yet. `gh secret list` is empty (Part 5) |
| `SECRETS_PAT` secret | Not yet (Part 6) |
| Daily workflow on `main` | Not yet. Its full text is in Appendix A (Part 7) |
| Token expiry date | Unknown (see 2.5, step 7) |

The image links in the live snapshot expire on **Dec 14, 2026, from 13:18 UTC
(18:48 IST)**. After that the site hides the posts and shows the plain profile
links. Parts 5 to 7 make the refresh automatic; until then, running Part 4
again buys about four more days.

## How it works

1. A GitHub Action runs `scripts/fetch-instagram.js` once a day.
2. The script uses each token (stored as a GitHub secret) to ask Meta for that
   account's 12 latest posts, merges them newest first, and saves them to
   `assets/data/instagram-feed.json`.
3. The Action commits that file to `main`, and GitHub Pages redeploys the site.
4. On `/life/`, `assets/js/instagram-feed.js` reads the file and draws the row.

A visitor's browser never talks to Instagram's API and never sees a token,
because anything in a website's code is public. There is no server to host or
pay for. Until the Action is in place, the same script is run by hand on a Mac
(Part 4) and the file goes live through a pull request.

| File | Role |
| --- | --- |
| `scripts/fetch-instagram.js` | Calls Meta and writes the JSON. Reads tokens from `IG_TOKEN_1MCREATIVE` and `IG_TOKEN_STRAIGHTFORKWARD`. |
| `.github/workflows/instagram-feed.yml` | Runs the script daily and commits the result. Not in the repo yet; the full text is in Appendix A. |
| `assets/data/instagram-feed.json` | The posts the site shows: image links, captions, post types, dates. It holds no token, so it is safe to commit. |
| `assets/js/instagram-feed.js` | Draws one profile card per account, then up to 10 posts. |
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
to 3, 4.1 to 4.4, Parts 5 to 7). Claude can do the rest (checking the file,
the preview, the pull request) without ever needing the token.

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
(see "When it breaks"). Parts 5 to 7 make it automatic.

## Part 5. Save the tokens as GitHub secrets

Either way works.

**Terminal**, in the window that still has `T` (check first that
`gh auth status` shows `1mcreative`):

```bash
printf %s "$T" | gh secret set IG_TOKEN_1MCREATIVE -R 1mcreative/personal-site
```

It should print `✓ Set Actions secret IG_TOKEN_1MCREATIVE for
1mcreative/personal-site`. `printf %s` passes the token without a trailing
newline.

**Browser**: the repo on GitHub → **Settings** → **Secrets and variables** →
**Actions** → **New repository secret**. Name it `IG_TOKEN_1MCREATIVE`, paste
the token as the value, and click **Add secret**. Pasting into GitHub's own
secret form is fine; that is where the token belongs.

Then check:

```bash
gh secret list -R 1mcreative/personal-site
```

It should list `IG_TOKEN_1MCREATIVE`. On 2026-12-10 the list was empty: an
earlier save never went through, so this step still has to be done.

The second account's secret is `IG_TOKEN_STRAIGHTFORKWARD` (Part 8). No account
ids are needed: each token tells the script which account it reads.

## Part 6. Create the `SECRETS_PAT` secret

The workflow's last step pushes the new JSON to `main`, and `main` requires a
reviewed pull request. GitHub's built-in workflow token can't skip that. The
repository owner's own token can, because the branch protection doesn't apply
to admins. This hasn't been tested with a real run yet.

1. Log in to github.com as `1mcreative`.
2. Profile picture → **Settings** → **Developer settings** →
   **Personal access tokens** → **Tokens (classic)** → **Generate new token** →
   **Generate new token (classic)**. GitHub may ask for your password again.
3. **Note**: `personal-site instagram feed`. **Expiration**: your choice, but
   put the date in your calendar, because the daily push stops working when it
   lapses. **Scopes**: tick `repo`.
4. Click **Generate token** and copy it. It starts with `ghp_`, and GitHub shows
   it once.
5. Save it as in Part 5, under the name `SECRETS_PAT`. In Terminal, typed by
   hand: `pbpaste | gh secret set SECRETS_PAT -R 1mcreative/personal-site`.

## Part 7. Add the daily workflow and run it

GitHub only lets a token with the `workflow` permission add files under
`.github/workflows/`. Claude's GitHub login doesn't have that permission, so
the file isn't in the repo yet; its full text is in Appendix A. Add it one of
two ways.

**Browser** (no Terminal):

1. [github.com/1mcreative/personal-site](https://github.com/1mcreative/personal-site)
   → **Add file** → **Create new file**.
2. Name it `.github/workflows/instagram-feed.yml`. Typing the slashes creates
   the folders.
3. Paste the text from Appendix A.
4. **Commit changes…** → **Create a new branch for this commit and start a pull
   request** → **Propose changes** → **Create pull request**, then merge it as
   in 4.7.

**Terminal**:

1. Run `gh auth refresh -h github.com -s workflow`. It shows a one-time code and
   opens the browser; enter the code and approve.
2. Ask Claude to push the file as a pull request, or commit it on a branch
   yourself. Then merge as in 4.7.

Then run it once:

1. Repo → **Actions** → **Refresh Instagram feed** (in the list on the left) →
   **Run workflow** → branch `main` → **Run workflow**.
2. Open the run when it appears (about a minute). The **Fetch posts** step
   should print `1mcreative: fetched 12 media items` and `Wrote 12 posts …`.
   The **Commit updated feed** step should push "Update Instagram feed data" to
   `main`.
3. A **pages build and deployment** run follows. When it's green, the site has
   the fresh posts.

From then on it runs every day at 06:00 UTC (11:30 IST). Every run makes a
commit, because the file's `generatedAt` time changes each time.

## Part 8. Add the second account

This hasn't been done yet, so it's the plan rather than a record.

1. Part 1 for `@straightforkward`, if it's still a personal account.
2. Part 3. It's already been added as a tester, so accept its invite if you
   haven't (3.2), then click **Generate token** next to it and copy it.
3. In Terminal, type `T2=$(pbpaste)`, check it with `echo ${#T2}`, and run the
   4.2 check with `$T2` in place of `$T`. It should name `straightforkward`.
4. Save it:
   `printf %s "$T2" | gh secret set IG_TOKEN_STRAIGHTFORKWARD -R 1mcreative/personal-site`.
5. Run the workflow once (Part 7). Both accounts' posts merge into one row,
   newest first, and a second profile card appears by itself.

## How the page shows the posts

`assets/js/instagram-feed.js` loads `/assets/data/instagram-feed.json` (with
`cache: "no-cache"`, so a returning visitor gets the new file) and builds the
row:

- One profile card per account, in the order the accounts first appear, linking
  to the Instagram profile.
- Then up to 10 posts. Each shows its image, its first caption line (trailing
  hashtags dropped, em dashes turned into commas per the site's copy rule), a
  short date, and a corner icon for videos and multi-photo posts.
- A post whose image fails to load is removed. If none are left, the row hides
  and the page shows "Couldn't load the latest posts right now." with the plain
  profile links.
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
2. Do Parts 1 to 7 for that repo. The Redirect URL in 2.5 can be that site's
   homepage.
3. For the page, copy `instagram-feed.js`, the `#instagram` markup and the
   `.ig-feed-*` / `.ig-profile-card` CSS, or write your own reader for the JSON
   above.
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
  token (3.3) and save it again (Part 5).
- **Error 100 from `debug_token`**: expected for these tokens; ignore it.
- **A workflow run failed**: open its log, which names the token and Meta's
  error. If only one account's token failed, the other account's posts were
  still published; the run is marked failed on purpose so GitHub emails you.
- **The "Commit updated feed" step can't push**: `SECRETS_PAT` is missing,
  expired, or lacks `repo` (Part 6).
- **The daily runs stopped**: GitHub turns off scheduled workflows in a public
  repo after 60 days without activity. Actions → **Refresh Instagram feed** →
  **Enable workflow**.
- **Posts disappeared and the profile links show instead**: the image links
  expired. Each fetch gets links that last about 4 days and 8 hours from the
  moment it runs. Measured on Dec 10: a fetch at 03:14 UTC got links expiring
  Dec 14 from 11:24 UTC, and one at 05:15 UTC got links from 13:18 UTC. So a
  new fetch fixes it (Part 4, or a workflow run). Each `imageUrl` has an `oe=`
  stamp, a hex Unix time; this prints the expiry of every image in the file:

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

The workflow file, kept here because it can't be pushed to the repo yet
(Part 7). Copy it exactly.

```yaml
name: Refresh Instagram feed

on:
  schedule:
    # Daily: Instagram's image links last about 5 days, so a daily refresh
    # keeps a few days of slack if one run fails.
    - cron: "0 6 * * *"
  workflow_dispatch: {}

permissions:
  contents: write

jobs:
  refresh:
    runs-on: ubuntu-latest
    steps:
      # main requires a PR review, which the default GITHUB_TOKEN can't skip.
      # The owner's PAT can (branch protection doesn't enforce on admins), so
      # the final `git push` below goes out as the owner, not as the bot.
      - uses: actions/checkout@v4
        with:
          token: ${{ secrets.SECRETS_PAT }}

      - uses: actions/setup-node@v4
        with:
          node-version: "20"

      - name: Fetch posts
        env:
          IG_TOKEN_1MCREATIVE: ${{ secrets.IG_TOKEN_1MCREATIVE }}
          IG_TOKEN_STRAIGHTFORKWARD: ${{ secrets.IG_TOKEN_STRAIGHTFORKWARD }}
        run: node scripts/fetch-instagram.js

      # always(): if only one account's token failed, the script still wrote the
      # other account's posts and failed the run on purpose so the owner gets an
      # email. Those posts should still go live.
      - name: Commit updated feed
        if: always()
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"
          git add assets/data/instagram-feed.json
          if git diff --cached --quiet; then
            echo "No changes to commit"
          else
            git commit -m "Update Instagram feed data"
            git fetch origin main
            git rebase origin/main
            git push origin HEAD:main
          fi
```
