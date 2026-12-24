/*
 * POST /api/auth-login {action: "signin"|"signup", email, password, language?}
 *   -> { ok:true, session:{access_token, refresh_token, expires_at} }
 * Email + password sign-in through Supabase Auth. Sign-up creates an already-confirmed user with the
 * service key (no email is sent, so the email-sending limit never blocks it) and signs in at once.
 *
 * Abuse protection (kept in the database, so it holds across serverless instances):
 *   - wrong passwords: at most 10 per 10 minutes for one IP + e-mail, and 30 per 10 minutes for one IP;
 *   - new accounts: at most SIGNUP_PER_IP_PER_DAY (default 3) per IP per day; throwaway-mail domains are refused;
 *   - sign-up needs the privacy notice to be accepted (body.accept === true).
 * Sign-up does not send a confirmation e-mail yet; that needs an e-mail service (see README).
 */
"use strict";
const sb = require("./_lib/sb");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const hits = new Map(); // quick per-instance throttle in front of the database one
const DISPOSABLE = new Set(["mailinator.com", "guerrillamail.com", "guerrillamail.net", "10minutemail.com", "tempmail.com", "temp-mail.org", "yopmail.com", "trashmail.com", "sharklasers.com", "getnada.com", "dispostable.com", "maildrop.cc", "throwawaymail.com", "fakeinbox.com", "mailnesia.com", "mintemail.com", "emailondeck.com", "tempail.com", "mohmal.com", "grr.la"]);
const TEN_MIN = 600000;

module.exports = async (req, res) => {
  require("./_lib/respond").localize(req, res);
  if (req.method !== "POST") { return sb.send(res, 405, { error: "Method not allowed" }); }
  const l = sb.lang(req), tr = l === "tr";
  if (!sb.configured()) {
    return sb.send(res, 503, { error: tr ? "Giriş sistemi henüz yapılandırılmadı." : "Sign-in is not configured yet." });
  }
  const b = req.body || {};
  const action = b.action === "signup" ? "signup" : "signin";
  const email = String(b.email || "").trim().toLowerCase();
  const password = typeof b.password === "string" ? b.password : "";
  if (!EMAIL_RE.test(email) || email.length > 200) {
    return sb.send(res, 400, { error: tr ? "Geçerli bir e-posta adresi girin." : "Please enter a valid email address." });
  }
  if (action === "signup" && (password.length < 8 || password.length > 72)) {
    return sb.send(res, 400, { error: tr ? "Şifre en az 8, en fazla 72 karakter olmalı." : "The password must be 8 to 72 characters." });
  }
  if (!password || password.length > 72) {
    return sb.send(res, 400, { error: tr ? "Şifrenizi yazın." : "Enter your password." });
  }

  const tooMany = () => sb.send(res, 429, { error: tr ? "Çok fazla deneme. Birkaç dakika sonra tekrar deneyin." : "Too many attempts. Please try again in a few minutes." });
  const ip = String((req.headers["x-forwarded-for"] || "")).split(",")[0].trim() || "unknown";
  const key = ip + "|" + email, now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < TEN_MIN);
  if (recent.length >= 10) { return tooMany(); }
  recent.push(now); hits.set(key, recent);
  if (hits.size > 5000) { hits.clear(); }

  // database throttles (best effort: if counting fails, the per-instance throttle above still applies)
  const failKey = "_loginfail@" + sb.clientKey(req, email), failIpKey = "_loginfail@" + sb.clientKey(req);
  const since = new Date(now - TEN_MIN).toISOString();
  const [failsUser, failsIp] = await Promise.all([sb.countTool("page", failKey, since).catch(() => null), sb.countTool("page", failIpKey, since).catch(() => null)]);
  if ((failsUser !== null && failsUser >= 10) || (failsIp !== null && failsIp >= 30)) { return tooMany(); }
  const recordFail = () => Promise.all([sb.logEvent(null, "page", failKey), sb.logEvent(null, "page", failIpKey)]).catch(() => null);

  const c = sb.cfg();
  if (action === "signup") {
    if (b.accept !== true) {
      return sb.send(res, 400, { error: tr ? "Hesap açmak için Gizlilik ve KVKK Aydınlatma Metni'ni kabul etmeniz gerekiyor." : "Please accept the Privacy Notice to create an account.", code: "consent" });
    }
    if (DISPOSABLE.has(email.split("@")[1])) {
      return sb.send(res, 400, { error: tr ? "Geçici e-posta adresleriyle hesap açılamıyor. Lütfen kalıcı bir e-posta kullanın." : "Temporary e-mail addresses cannot be used. Please use a permanent address.", code: "disposable" });
    }
    const perDay = parseInt(process.env.SIGNUP_PER_IP_PER_DAY || "3", 10);
    const signupKey = "_signup@" + sb.clientKey(req);
    const made = await sb.countTool("page", signupKey, sb.istanbulDayStart()).catch(() => null);
    if (made !== null && made >= perDay) {
      return sb.send(res, 429, { error: tr ? "Bu bağlantıdan bugün çok fazla hesap açıldı. Lütfen yarın tekrar deneyin." : "Too many accounts were created from this connection today. Please try again tomorrow.", code: "signup_limit" });
    }
    const created = await sb.call(c.url + "/auth/v1/admin/users", {
      method: "POST",
      headers: Object.assign({ "Content-Type": "application/json" }, sb.keyHeaders(c.service)),
      body: JSON.stringify({ email, password, email_confirm: true })
    });
    if (!created.ok) {
      const exists = created.status === 422 || /already|registered|exists/i.test(JSON.stringify(created.data || {}));
      if (exists) { return sb.send(res, 409, { error: tr ? "Bu e-posta ile zaten bir hesap var. Giriş yapın." : "An account with this email already exists. Sign in instead.", code: "exists" }); }
      return sb.send(res, 502, { error: tr ? "Hesap oluşturulamadı." : "Could not create the account." });
    }
    await sb.logEvent(null, "page", signupKey).catch(() => null);
  }

  const r = await sb.call(c.url + "/auth/v1/token?grant_type=password", {
    method: "POST",
    headers: Object.assign({ "Content-Type": "application/json" }, sb.keyHeaders(c.anon)),
    body: JSON.stringify({ email, password })
  });
  if (!r.ok || !r.data || !r.data.access_token) {
    if (r.status === 429) { return sb.send(res, 429, { error: tr ? "Çok fazla deneme. Biraz sonra tekrar deneyin." : "Too many attempts. Please try again later." }); }
    await recordFail();
    return sb.send(res, 401, { error: tr ? "E-posta veya şifre hatalı." : "Wrong email or password.", code: "bad_credentials" });
  }
  const d = r.data;
  return sb.send(res, 200, { ok: true, session: { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: d.expires_at || Math.floor(Date.now() / 1000) + (d.expires_in || 3600) } });
};
