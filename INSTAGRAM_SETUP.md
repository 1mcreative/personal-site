# Instagram feed setup

One-time setup for the self-hosted Instagram feed (`scripts/fetch-instagram.js`,
`.github/workflows/instagram-feed.yml`). Built as a free alternative to
Behold.so, whose free tier only covers one connected account.

There is no server to run or host. A scheduled GitHub Action reads your latest
posts from Instagram once a day and saves them in this repository
(`assets/data/instagram-feed.json`), and the site just reads that file.
Instagram's image links are temporary (about 5 days), which is why it runs
daily.

Every step below needs your own Meta and Instagram logins, so none of it can be
done for you. Never paste a token into a chat or a screenshot. Step 5 moves it
straight from your clipboard into GitHub.

## 1. Make both accounts Business or Creator

Meta's API only works with Business or Creator accounts. In the Instagram app:
**Settings → Account type and tools → Switch to professional account →
Creator** (free and reversible). Do this for `@1mcreative` and
`@straightforkward` if either is still Personal.

## 2. Create the Meta app

1. Log in at [developers.facebook.com](https://developers.facebook.com/) with a
   Facebook account first. The app pages show "Page Not Found" when you are
   logged out.
2. Open [developers.facebook.com/apps](https://developers.facebook.com/apps/),
   click **Create App**, give it any name (avoid "Instagram" in it), and add the
   use case **Manage messaging & content on Instagram**.
3. Open that use case and choose **API setup with unified login**. It needs a
   business portfolio: create a free one when asked. It does not need to be
   verified.

## 3. Create a configuration

On the **API setup with unified login** page, under **Configure your app**,
click **Create new configuration**:

- Keep the permission **instagram_basic** (it reads profile and photos). Remove
  the rest if Meta lets you; this feed only reads.
- Keep the Instagram account as the asset.
- Click **Use this configuration**, enter `https://bhaveshnakum.com/` as the
  **Redirect URL** (required, never used) and **Save**.

The configuration preview shows the token's **expiration**. Skip the webhooks
section: webhooks push events to a server, and this setup has none.

## 4. Generate a token for each account

Under **Generate access tokens**, click **Add account** and invite the account
as an **Instagram Tester**. Accept the invite on instagram.com under **Settings
→ Website permissions → Apps and websites → Tester invites**. Then click
**Generate token**, and copy it right away (it is shown once). Do this once for
each account.

## 5. Save each token as a GitHub secret

With the token copied, type this in a terminal (type it; don't paste it from
here, or you replace the token on your clipboard). The token never shows on
screen:

```bash
pbpaste | gh secret set IG_TOKEN_1MCREATIVE -R 1mcreative/personal-site
```

Repeat with `IG_TOKEN_STRAIGHTFORKWARD` for the second account. You do not need
account IDs: each token tells the script which account it can read.

## 6. Create a GitHub token so the feed can be pushed

`main` requires a PR review, which the built-in bot token cannot skip but the
repository owner's own token can. While signed in as `1mcreative`, go to
[github.com/settings/tokens](https://github.com/settings/tokens), choose
**Generate new token (classic)** with the `repo` scope, and copy it. Save it the
same way as step 5, under the name `SECRETS_PAT`. When it expires, make a new
one and save it again.

## 7. Put the workflow file on `main`

GitHub only lets a token with the `workflow` scope add files under
`.github/workflows/`. Either run `gh auth refresh -s workflow` once and ask
Claude to push `.github/workflows/instagram-feed.yml` as a PR you merge, or in
the GitHub web UI choose **Add file → Create new file**, name it
`.github/workflows/instagram-feed.yml`, and paste the file's contents.

## 8. Run it once

Repository → **Actions → Refresh Instagram feed → Run workflow**. The log should
show `<username>: fetched N media items` for each account, then a commit
updating `assets/data/instagram-feed.json`. After that it runs daily on its
own.

## When it breaks

- **A run fails.** If one account's token fails, the other account's posts are
  still published, but the run is marked failed on purpose so GitHub emails you.
  Open the run's log; it names the token and Meta's error.
- **"Error validating access token" or code 190.** The token expired or was
  revoked. Generate a new one (step 4) and save it again (step 5).
- **Images stop loading.** If runs keep failing for about 5 days, Instagram's
  image links expire. Fix the failing run and the next one refreshes them.
- **Meta changes the API.** It has changed more than once. This is the tradeoff
  against paying for Behold: free and unlimited, but you find out when Meta
  breaks something.
