import { isSignedIn, signIn } from './auth.js';
import { listItems } from './items.js';
import { syncFeed } from './sync.js';

const HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  'Content-Security-Policy':
    "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
};

const page = (body, status = 200) => new Response(`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="robots" content="noindex">
<title>UT Deadline Hub</title>
<style>
  :root { color-scheme: light dark }
  body { font: 1rem/1.5 system-ui; max-width: 22rem; margin: 20vh auto; padding: 0 1rem }
  input, button { font: inherit; width: 100%; box-sizing: border-box; padding: .6rem; margin-top: .5rem }
</style>
<h1>UT Deadline Hub</h1>
${body}`, { status, headers: HEADERS });

const signInPage = (error = '') => page(`<form method="post" action="/sign-in">
  <label for="code">Private code</label>
  <input id="code" name="code" type="password" autocomplete="current-password" required autofocus>
  ${error && `<p role="alert">${error}</p>`}
  <button>Sign in</button>
</form>`, 401);

export default {
  async fetch(request, env) {
    if (request.method === 'POST' && new URL(request.url).pathname === '/sign-in') {
      const cookie = await signIn(request, env.SIGN_IN_CODE);
      if (!cookie) return signInPage('That code is not right.');
      return new Response(null, { status: 303, headers: { Location: '/', 'Set-Cookie': cookie } });
    }
    // Everything below this line is private.
    if (!(await isSignedIn(request, env.SIGN_IN_CODE))) return signInPage();
    if (new URL(request.url).pathname === '/api/items') {
      return Response.json(await listItems(env.DB), { headers: { 'Cache-Control': 'no-store' } });
    }
    return page('<p>You are signed in. The list comes next.</p>');
  },
  scheduled: (_event, env) => syncFeed(env.DB, env.CANVAS_FEED_URL),
};
