import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

const CODE = 'a-made-up-code-for-tests-only-0123456789';
const env = { SIGN_IN_CODE: CODE };
const visit = (cookie, e = env, path = '/') =>
  worker.fetch(new Request(`https://hub.example${path}`, { headers: cookie ? { Cookie: cookie } : {} }), e);
const signIn = (code, e = env) =>
  worker.fetch(new Request('https://hub.example/sign-in', { method: 'POST', body: new URLSearchParams({ code }) }), e);

test('a visitor who is not signed in gets only the sign-in page, on every path', async () => {
  for (const path of ['/', '/sign-in', '/api/items']) {
    const response = await visit(null, env, path);
    assert.equal(response.status, 401);
    assert.match(await response.text(), /<form method="post" action="\/sign-in">/);
  }
});

test('the right code signs the device in, even with spaces pasted around it', async () => {
  const response = await signIn(` ${CODE}\n`);
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('Location'), '/');
  const cookie = response.headers.get('Set-Cookie');
  for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) assert.ok(cookie.includes(part), part);
  assert.equal((await visit(`other=1; ${cookie.split(';')[0]}`)).status, 200);
});

test('a wrong code or cookie is refused', async () => {
  for (const code of ['', 'wrong', CODE.slice(1), `${CODE}x`]) {
    const response = await signIn(code);
    assert.equal(response.status, 401);
    assert.equal(response.headers.get('Set-Cookie'), null);
    assert.match(await response.text(), /not right/);
    assert.equal((await visit(`__Host-code=${code}`)).status, 401);
  }
});

test('nobody gets in when the secret is missing or too short', async () => {
  for (const [secret, guess] of [[undefined, 'undefined'], [undefined, ''], ['', ''], ['short', 'short']]) {
    const e = { SIGN_IN_CODE: secret };
    assert.equal((await signIn(guess, e)).status, 401);
    assert.equal((await visit(`__Host-code=${guess}`, e)).status, 401);
  }
});

test('a sign-in request that is not a form is refused, not a crash', async () => {
  const request = new Request('https://hub.example/sign-in', { method: 'POST', body: '{}' });
  assert.equal((await worker.fetch(request, env)).status, 401);
});

test('pages are never cached or shown inside another site', async () => {
  const { headers } = await visit(`__Host-code=${CODE}`);
  assert.equal(headers.get('Cache-Control'), 'no-store');
  assert.match(headers.get('Content-Security-Policy'), /frame-ancestors 'none'/);
});
