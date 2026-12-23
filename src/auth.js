const COOKIE = '__Host-code';
const YEAR = 365 * 24 * 60 * 60;

const digest = async (text) =>
  String(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));

// Comparing hashes means response timing reveals nothing useful about the code.
async function isCode(guess, code) {
  // A missing or weak secret must lock everyone out, not let everyone in.
  if (!code || code.length < 32) return false;
  return (await digest(guess)) === (await digest(code));
}

export function isSignedIn(request, code) {
  const cookies = (request.headers.get('Cookie') ?? '').split('; ');
  const cookie = cookies.find((c) => c.startsWith(`${COOKIE}=`)) ?? '';
  return isCode(cookie.slice(COOKIE.length + 1), code);
}

// Returns the cookie that keeps this device signed in, or null for a wrong code.
export async function signIn(request, code) {
  const form = await request.formData().catch(() => new FormData());
  const guess = String(form.get('code') ?? '').trim();
  if (!(await isCode(guess, code))) return null;
  return `${COOKIE}=${guess}; Path=/; Max-Age=${YEAR}; HttpOnly; Secure; SameSite=Lax`;
}
