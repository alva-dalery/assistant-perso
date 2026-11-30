export const SESSION_COOKIE_NAME = "alfred_session";
export const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 jours

/** Comparaison à durée constante. */
export function safeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function signValue(payload: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  const bytes = new Uint8Array(sig);
  let hex = "";
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

export async function createSessionToken(user: string, secret: string): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SEC;
  const payload = `${user}|${exp}`;
  const sig = await signValue(payload, secret);
  return `${payload}|${sig}`;
}

export async function verifySessionToken(
  token: string | undefined,
  expectedUser: string,
  secret: string
): Promise<boolean> {
  if (!token || !expectedUser || !secret) return false;
  const parts = token.split("|");
  if (parts.length !== 3) return false;
  const [user, expStr, sig] = parts;
  if (!safeCompare(user, expectedUser)) return false;

  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;

  const expectedSig = await signValue(`${user}|${expStr}`, secret);
  return safeCompare(sig, expectedSig);
}
