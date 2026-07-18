# Deriv OAuth Callback App

A minimal login flow: user signs in with Deriv, lands back on your GitHub
Pages site, sees their Live and Demo account details.

## Important correction from earlier

You registered your app on **developers.deriv.com**, and added the redirect
link there — not the legacy `app.deriv.com` dashboard. That matters, because
these two systems use *different* OAuth flows:

| | Legacy (`app.deriv.com`) | Your setup (`developers.deriv.com`) |
|---|---|---|
| Authorize URL | `oauth.deriv.com/oauth2/authorize` | `auth.deriv.com/oauth2/auth` |
| Flow type | Redirect back with tokens directly in the URL | OAuth2 Authorization Code + PKCE |
| Needs a backend? | No — fully static | **Yes, for one step** (see below) |

`index.html` has been rewritten to use the PKCE flow that matches your
`developers.deriv.com` registration and app ID `33x4yt1oLTBWGsLUTHRWo`.

## The one thing GitHub Pages can't do alone

GitHub Pages only serves static files — it cannot run backend code. Deriv's
own OAuth docs are explicit that the "exchange authorization code for
access token" step must not be done directly from browser JavaScript. So:

- **GitHub Pages (`index.html`)** handles: the login button, the redirect
  to Deriv, receiving the callback, and rendering your Live/Demo accounts.
  This part is exactly the "one file, GitHub handles the redirect" setup
  you asked for.
- **One small serverless function** (`token-exchange/worker.js`, a
  Cloudflare Worker — still a single file, free tier, no server to
  maintain) handles just the code-for-token POST request. It never sees a
  client secret; PKCE means the `code_verifier` your browser generated is
  what proves it's really your app.

You cannot skip this step and stay 100% inside GitHub Pages — that's a
structural requirement of the flow Deriv uses on the new developer portal,
not a design choice on my end.

## How it works end to end

1. User clicks **Login with Deriv**. The page generates a PKCE
   `code_verifier`/`code_challenge` pair and a random `state`, stores them
   in `sessionStorage`, and redirects to:
   `https://auth.deriv.com/oauth2/auth?response_type=code&client_id=33x4yt1oLTBWGsLUTHRWo&redirect_uri=...&scope=trade+account_manage&state=...&code_challenge=...&code_challenge_method=S256`
2. User signs in on Deriv's own page with their real Deriv credentials.
3. Deriv redirects back to your GitHub Pages URL with `?code=...&state=...`.
4. The page checks `state`, then POSTs `code` + `code_verifier` to your
   Cloudflare Worker, which forwards it to `auth.deriv.com/oauth2/token`
   and returns the `access_token`.
5. The page calls Deriv's REST API (`api.derivws.com`, with
   `Deriv-App-ID` + `Authorization: Bearer` headers) to list accounts and
   render each as **Live** or **Demo** with currency and balance.
6. Accounts are cached in `localStorage` so a refresh doesn't force a
   re-login; "Log out" clears it.

**One caveat I want to flag honestly:** I could not fully confirm the exact
REST path for listing all of a user's accounts (real + demo) on the new
platform from public documentation — I used `/trading/v1/options/accounts`
as the best-documented match (it's referenced as the resource behind the
per-account OTP endpoint), but you should confirm the exact path and
response shape against the OpenAPI spec (`schemas.zip`, downloadable from
developers.deriv.com) or your Postman collection once you're testing live,
and adjust `fetchAccounts()` in `index.html` if it differs.

## Setup steps

### 1. Deploy the token-exchange worker

```bash
cd token-exchange
npm install -g wrangler   # if not already installed
wrangler login
wrangler deploy
```

This prints a URL like `https://deriv-oauth-token-exchange.YOURNAME.workers.dev`.

- Open `worker.js` and set `ALLOWED_ORIGIN` to your GitHub Pages URL
  (e.g. `https://htsolutions1.github.io`), then redeploy.
- Open `index.html` and set `TOKEN_EXCHANGE_ENDPOINT` to the worker URL
  + `/exchange` (or whatever path you're using).

### 2. Confirm the redirect URL on developers.deriv.com

Make sure the redirect URL registered there is the *exact* URL your GitHub
Pages site will be served at, e.g.:
`https://htsolutions1.github.io/callbackoauth/`

### 3. Push both files to your repo

```bash
git clone https://github.com/htsolutions1/callbackoauth.git
cp index.html callbackoauth/
cp -r token-exchange callbackoauth/
cd callbackoauth
git add .
git commit -m "Add Deriv OAuth login/callback page and token-exchange worker"
git push origin main
```

### 4. Enable GitHub Pages

**Settings → Pages → Source** → `main` branch, root folder. Confirm the
published URL matches what you set in Step 2.

### 5. Test

Open the published URL → **Login with Deriv** → sign in → you should land
back on the page and see your Live and Demo accounts with currency and
balance.
