/*
 * guard(req, res, tool) — call at the top of every AI endpoint.
 * Returns true if the request may continue. Otherwise it has already answered.
 *
 *   - Supabase not configured  -> old behaviour (allowed).
 *   - Signed-in user           -> must be active and under the daily AI limit.
 *   - Anonymous                -> a small daily allowance per visitor (AI_ANON_DAILY_LIMIT, default 3);
 *                                 AI_REQUIRE_LOGIN=1 or AI_ANON_DAILY_LIMIT=0 means sign-in is required (401).
 *
 * Every allowed call is logged before the AI runs (so parallel calls cannot slip past the limit).
 * If the endpoint then answers with an error (status 400 or more), the logged call is removed again,
 * so a failed request never uses up the user's daily allowance.
 */
"use strict";
const sb = require("./sb");
const respond = require("./respond");

const MSG = {
  login_required: {
    tr: "Bu özelliği kullanmak için giriş yapmanız gerekiyor.",
    en: "Please sign in to use this feature."
  },
  anon_limit: {
    tr: "Giriş yapmadan kullanılabilecek bugünkü yapay zekâ hakkınız doldu. Ücretsiz hesap açarak devam edebilirsiniz.",
    en: "You have used today's AI allowance for visitors. Create a free account to continue."
  },
  account_disabled: {
    tr: "Hesabınız devre dışı. Lütfen yönetici ile iletişime geçin.",
    en: "Your account is disabled. Please contact the administrator."
  },
  limit_reached: {
    tr: "Bugünkü yapay zekâ kullanım limitinize ulaştınız. Yarın yeniden deneyin.",
    en: "You have reached today's AI usage limit. Please try again tomorrow."
  },
  service_error: {
    tr: "Kullanım kontrolü şu an yapılamıyor. Lütfen biraz sonra tekrar deneyin.",
    en: "Usage check is unavailable right now. Please try again shortly."
  }
};

function deny(req, res, status, code) {
  const l = respond.lang(req);
  sb.send(res, status, { error: MSG[code][l], code });
  return false;
}

function anonLimit() {
  if (process.env.AI_REQUIRE_LOGIN === "1") { return 0; }
  const v = parseInt(process.env.AI_ANON_DAILY_LIMIT === undefined ? "3" : process.env.AI_ANON_DAILY_LIMIT, 10);
  return isFinite(v) && v >= 0 ? v : 3;
}

/* Take the logged call back when the endpoint answers with an error. */
function refundOnError(res, eventId) {
  if (!eventId || typeof res.json !== "function") { return; }
  const orig = res.json.bind(res);
  res.json = function (body) {
    const code = res.statusCode || 200;
    if (code >= 400) {
      // answer only after the refund is stored, so the serverless function is not frozen half way
      sb.deleteEvent(eventId).catch(function () {}).then(function () { orig(body); });
      return res;
    }
    return orig(body);
  };
}

async function guard(req, res, tool) {
  respond.localize(req, res);
  if (!sb.configured()) { return true; }
  const token = sb.bearer(req);
  try {
    const user = token ? await sb.authUser(token) : null;

    if (!user) {
      const limit = anonLimit();
      if (limit === 0) { return deny(req, res, 401, "login_required"); }
      const key = sb.clientKey(req);
      const used = await sb.anonAiCountToday(key);
      if (used !== null && used >= limit) { return deny(req, res, 429, "anon_limit"); }
      refundOnError(res, await sb.logEventId(null, "ai", String(tool).slice(0, 40) + "@" + key));
      return true;
    }

    const profile = await sb.getProfile(user.id);
    if (!profile) { return deny(req, res, 403, "account_disabled"); }
    if (!profile.is_active) { return deny(req, res, 403, "account_disabled"); }

    if (profile.role !== "admin") {
      const used = await sb.aiCountToday(user.id);
      if (used === null) { return deny(req, res, 503, "service_error"); }
      if (used >= profile.daily_ai_limit) { return deny(req, res, 429, "limit_reached"); }
    }
    refundOnError(res, await sb.logEventId(user.id, "ai", tool));
    return true;
  } catch (e) {
    /* A broken usage store must not take the whole product down for anonymous users;
       signed-in users and the login-required mode fail closed. */
    if (anonLimit() === 0 || token) { return deny(req, res, 503, "service_error"); }
    return true;
  }
}

module.exports = guard;
module.exports._anonLimit = anonLimit;
