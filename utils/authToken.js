const crypto = require("crypto");

/**
 * Signed, expiring auth tokens (HMAC-SHA256) – no extra dependency needed.
 *
 *   token = base64url(payload) + "." + base64url(HMAC(payload))
 *   payload = { sub: userId, k: "admin" | "staff", pv: passwordFingerprint,
 *               iat, exp }
 *
 * Signing key (first that is available):
 *   1. AUTH_TOKEN_SECRET (min 32 chars) – recommended, set it explicitly.
 *   2. Derived from MONGO_URI. The app cannot run without MONGO_URI, so login
 *      works out of the box, and the key is identical on every server instance
 *      and after every restart (important on serverless hosts such as Vercel).
 *      MONGO_URI contains the database credentials, so it is not guessable;
 *      only a one-way SHA-256 digest of it is ever used as the key.
 * If neither exists nothing can be signed and login is refused with a clear
 * error – it never "succeeds" without a usable token.
 * Optional: AUTH_TOKEN_TTL_HOURS (default 24).
 */

const b64u = (input) => Buffer.from(input).toString("base64url");

let warned = false;
function getSecret() {
  const s = process.env.AUTH_TOKEN_SECRET;
  if (s && s.length >= 32) return s;

  const uri = process.env.MONGO_URI;
  if (uri) {
    if (!warned) {
      warned = true;
      console.warn(
        "[auth] AUTH_TOKEN_SECRET is not set (or is shorter than 32 characters); " +
          "using a key derived from MONGO_URI. Set AUTH_TOKEN_SECRET to a random " +
          "32+ character value to silence this warning.",
      );
    }
    return crypto
      .createHash("sha256")
      .update("vruksh-datahub-auth-v1|" + uri)
      .digest("hex");
  }
  throw new Error(
    "Neither AUTH_TOKEN_SECRET nor MONGO_URI is set, so login tokens cannot be signed.",
  );
}

const hmac = (data) =>
  crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");

// Short fingerprint of the stored password hash: changing the password
// invalidates every token issued before it. The hash itself is never exposed.
const pwFingerprint = (hash) =>
  crypto.createHash("sha256").update(String(hash)).digest("hex").slice(0, 16);

function signToken({ id, kind, passwordHash }, now = Date.now()) {
  const ttlHours = Number(process.env.AUTH_TOKEN_TTL_HOURS) || 24;
  const payload = {
    sub: String(id),
    k: kind,
    pv: pwFingerprint(passwordHash),
    iat: Math.floor(now / 1000),
    exp: Math.floor(now / 1000) + Math.round(ttlHours * 3600),
  };
  const body = b64u(JSON.stringify(payload));
  return `${body}.${hmac(body)}`;
}

/** Returns the payload for a valid, unexpired token, otherwise null.
 *  Throws only when the server secret is not configured. */
function verifyToken(token, now = Date.now()) {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = hmac(body); // throws if the secret is missing
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!payload || !payload.sub || !payload.exp) return null;
  if (payload.exp <= Math.floor(now / 1000)) return null;
  return payload;
}

module.exports = { signToken, verifyToken, pwFingerprint };
