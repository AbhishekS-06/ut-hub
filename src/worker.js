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
${body}`, { status, headers: HEADERS });

const signInPage = (error = '') => page(`<h1>UT Deadline Hub</h1>
<form method="post" action="/sign-in">
  <label for="code">Password</label>
  <input id="code" name="code" type="password" autocomplete="current-password" required autofocus>
  ${error && `<p class="error" role="alert">${error}</p>`}
  <button>Sign in</button>
</form>`, 401);

const LIST = `<h1 id="today">UT Deadline Hub</h1>
<p id="status" role="status">Loading…</p>
<nav><button id="show-list" aria-pressed="true">List</button><button id="show-calendar" aria-pressed="false">Calendar</button></nav>
<main>
  <div id="list"></div>
  <div id="calendar" hidden>
    <div class="month-card">
    <div class="month">
      <button id="previous" aria-label="Previous month"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <h2 id="month" aria-live="polite"></h2>
      <button id="next" aria-label="Next month"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
    </div>
    <div class="grid weekdays" aria-hidden="true"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>
    <div id="days" class="grid"></div>
    </div>
    <section id="day"></section>
  </div>
</main>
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
