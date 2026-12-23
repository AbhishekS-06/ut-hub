import { isSignedIn, signIn } from './auth.js';
import { listItems, setDone } from './items.js';
import { syncFeed } from './sync.js';

const HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  'Content-Security-Policy':
    "default-src 'none'; style-src 'self'; script-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
};

const page = (body, status = 200) => new Response(`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="robots" content="noindex">
<title>UT Deadline Hub</title>
<link rel="stylesheet" href="/style.css">
<h1>UT Deadline Hub</h1>
${body}`, { status, headers: HEADERS });

const signInPage = (error = '') => page(`<form method="post" action="/sign-in">
  <label for="code">Password</label>
  <input id="code" name="code" type="password" autocomplete="current-password" required autofocus>
  ${error && `<p role="alert">${error}</p>`}
  <button>Sign in</button>
</form>`, 401);

const LIST = `<p id="status" role="status">Loading…</p>
<main id="list"></main>
<script type="module" src="/app.js"></script>`;

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (request.method === 'POST' && pathname === '/sign-in') {
      const cookie = await signIn(request, env.SIGN_IN_CODE);
      if (!cookie) return signInPage('That password is not right.');
      return new Response(null, { status: 303, headers: { Location: '/', 'Set-Cookie': cookie } });
    }
    // Everything below this line is private.
    if (!(await isSignedIn(request, env.SIGN_IN_CODE))) return signInPage();
    if (pathname === '/api/items') {
      return Response.json(await listItems(env.DB), { headers: { 'Cache-Control': 'no-store' } });
    }
    if (request.method === 'POST' && pathname === '/api/done') {
      return new Response(null, { status: await setDone(env.DB, request) });
    }
    return page(LIST);
  },
  scheduled: (_event, env) => syncFeed(env.DB, env.CANVAS_FEED_URL),
};
