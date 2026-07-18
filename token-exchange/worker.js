/**
 * Deriv OAuth2 token-exchange proxy — Cloudflare Worker.
 *
 * Why this exists: GitHub Pages only serves static files, it can't run
 * backend code. Deriv's OAuth 2.0 docs say the authorization-code-for-token
 * exchange must be done off the browser (a plain POST from client-side JS
 * to auth.deriv.com/oauth2/token is not supported). This worker is the
 * smallest possible "backend" — one file, no dependencies, free tier —
 * that does just that one step and nothing else.
 *
 * It never sees or needs a client secret: this is a public client using
 * PKCE, so the code_verifier (sent by the browser) is what proves identity.
 *
 * Deploy:
 *   1. Install Wrangler:  npm install -g wrangler
 *   2. wrangler login
 *   3. wrangler deploy   (from this folder, with wrangler.toml alongside)
 *   4. Copy the resulting *.workers.dev URL into index.html's
 *      TOKEN_EXCHANGE_ENDPOINT constant.
 */

const TOKEN_URL = "https://auth.deriv.com/oauth2/token";

// Restrict which origins may call this worker. Update to your GitHub Pages URL.
const ALLOWED_ORIGIN = "https://htsolutions1.github.io";

export default {
  async fetch(request) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let incomingBody;
    try {
      incomingBody = await request.text(); // already x-www-form-urlencoded from index.html
    } catch (e) {
      return new Response(JSON.stringify({ error: "Invalid request body" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const upstream = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: incomingBody,
    });

    const data = await upstream.text();

    return new Response(data, {
      status: upstream.status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  },
};
