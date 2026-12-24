/*
 * respond.localize(req, res) — call first in every API handler.
 * Picks the user's language (X-BAForge-Lang header from core/auth.js, then body/query "language")
 * and makes sure error messages reach the user in that language, even where an endpoint
 * still writes them in English. Unknown messages pass through unchanged.
 */
"use strict";

function lang(req) {
  const h = (req.headers && (req.headers["x-baforge-lang"] || req.headers["X-BAForge-Lang"])) || "";
  const b = (req.body && typeof req.body === "object" && req.body.language) || (req.query && req.query.language) || "";
  const v = String(b || h || "tr").toLowerCase();
  return v === "en" ? "en" : "tr";
}

/* [English pattern, Turkish text]. Patterns are matched against the whole message. */
const TR = [
  [/^Method not allowed\.?$/, "Bu istek türü desteklenmiyor."],
  [/^Request is too large\.?$/, "İstek çok büyük."],
  [/^Server error\.?$/, "Sunucuda bir hata oluştu. Lütfen biraz sonra tekrar deneyin."],
  [/^Invalid language\.?$/, "Geçersiz dil seçimi."],
  [/^Invalid priority\.?$/, "Geçersiz öncelik."],
  [/^Invalid detail level\.?$/, "Geçersiz detay seviyesi."],
  [/^Invalid test focus\.?$/, "Geçersiz test odağı."],
  [/^Invalid test type\.?$/, "Geçersiz test türü."],
  [/^Invalid file data\.?$/, "Dosya okunamadı."],
  [/^Please provide a clear .*15 characters and 3 words\.?$/, "Lütfen en az 15 karakter ve 3 kelimeden oluşan açık bir metin yazın."],
  [/^Please provide text or attach a PDF\/image\.?$/, "Lütfen bir metin yazın veya PDF/görsel ekleyin."],
  [/^The file is too large\..*$/, "Dosya çok büyük. Lütfen daha küçük bir PDF veya görsel kullanın."],
  [/^No output received from OpenAI\.?$/, "Yapay zekâdan yanıt gelmedi. Lütfen tekrar deneyin."],
  [/^Invalid response received from OpenAI\.?$/, "Yapay zekâdan geçersiz bir yanıt geldi. Lütfen tekrar deneyin."],
  [/^OpenAI request failed\.?$/, "Yapay zekâ isteği başarısız oldu. Lütfen tekrar deneyin."],
  [/^Could not reach the OpenAI service\.?$/, "Yapay zekâ servisine ulaşılamadı. Lütfen biraz sonra tekrar deneyin."],
  [/^AI service request failed \(status (\d+)\)\.?$/, "Yapay zekâ servisi isteği reddetti (durum $1). Lütfen tekrar deneyin."],
  [/^AI returned invalid JSON\.?$/, "Yapay zekâ yanıtı okunamadı. Lütfen tekrar deneyin."],
  [/^AI response is not an array\.?$/, "Yapay zekâ yanıtı beklenen biçimde değil. Lütfen tekrar deneyin."],
  [/^AI did not generate a valid User Story\.?$/, "Yapay zekâ geçerli bir User Story üretemedi. Lütfen tekrar deneyin."],
  [/^AI did not generate valid Acceptance Criteria\.?$/, "Yapay zekâ geçerli kabul kriterleri üretemedi. Lütfen tekrar deneyin."],
  [/^OpenAI returned an empty Process Flow response\.?$/, "Yapay zekâ boş bir süreç akışı döndürdü. Lütfen tekrar deneyin."],
  [/^The AI returned an invalid Process Flow structure\.?$/, "Yapay zekâ geçersiz bir süreç akışı döndürdü. Lütfen tekrar deneyin."],
  [/^The AI returned an invalid analysis format\.?$/, "Yapay zekâ analizi beklenen biçimde döndürmedi. Lütfen tekrar deneyin."],
  [/^The AI returned no analysis result\.?$/, "Yapay zekâ analiz sonucu döndürmedi. Lütfen tekrar deneyin."],
  [/^The AI returned an incomplete analysis\.?.*$/, "Yapay zekâ eksik bir analiz döndürdü. Lütfen tekrar deneyin."],
  [/^The analysis timed out\..*$/, "Analiz zaman aşımına uğradı. Lütfen tekrar deneyin."],
  [/^The AI request timed out\..*$/, "Yapay zekâ yanıtı zaman aşımına uğradı. Lütfen tekrar deneyin."],
  [/^Admins only\.?$/, "Bu işlem yalnızca yöneticiler içindir."],
  [/^Not signed in\.?$/, "Giriş yapmanız gerekiyor."],
  [/^No profile\.?$/, "Hesap bulunamadı."],
  [/^Not configured\.?$/, "Hesap sistemi henüz yapılandırılmamış."],
  [/^Not found\.?$/, "Bulunamadı."],
  [/^Unknown action\.?$/, "Bilinmeyen işlem."],
  [/^Missing refresh token\.?$/, "Oturum yenilenemedi. Lütfen tekrar giriş yapın."],
  [/^Please enter a valid email address\.?$/, "Geçerli bir e-posta adresi girin."],
  [/^The password must be 8 to 72 characters\.?$/, "Şifre 8 ile 72 karakter arasında olmalı."],
  [/^Could not create the account\.?$/, "Hesap oluşturulamadı."],
  [/^Sign-in is not configured yet\.?$/, "Giriş sistemi henüz yapılandırılmamış."],
  [/^Too many attempts\..*$/, "Çok fazla deneme yapıldı. Lütfen birkaç dakika sonra tekrar deneyin."],
  [/^Too many messages\..*$/, "Çok fazla mesaj gönderildi. Lütfen daha sonra tekrar deneyin."],
  [/^Could not save your message\.?$/, "Mesajınız kaydedilemedi."],
  [/^Please write a few words\.?$/, "Lütfen birkaç kelime yazın."]
];

const EN = [
  [/^OpenAI API anahtarı sunucuda tanımlı değil\.?$/, "The AI service is not configured on the server."],
  [/^OpenAI servisinden geçerli yanıt alınamadı\.?$/, "No valid answer came from the AI service."],
  [/^OpenAI servisine ulaşılamadı\.?$/, "Could not reach the AI service."]
];

function translate(msg, l) {
  if (typeof msg !== "string") { return msg; }
  const table = l === "tr" ? TR : EN;
  for (const [re, text] of table) {
    if (re.test(msg)) { return msg.replace(re, text); }
  }
  return msg;
}

function localize(req, res) {
  if (!res || res.__baLocalized || typeof res.json !== "function") { return lang(req); }
  const l = lang(req);
  const orig = res.json.bind(res);
  res.json = function (body) {
    if (body && typeof body === "object" && !Array.isArray(body)) {
      if (typeof body.error === "string") { body.error = translate(body.error, l); }
      if (typeof body.message === "string" && body.error !== undefined) { body.message = translate(body.message, l); }
    }
    return orig(body);
  };
  res.__baLocalized = true;
  return l;
}

/* Shared OpenAI settings for every AI endpoint. */
function aiModel() { return process.env.OPENAI_MODEL || "gpt-5.6-luna"; }
function aiMaxTokens(n) { const v = parseInt(process.env.OPENAI_MAX_OUTPUT_TOKENS || "", 10); return v > 0 ? v : n; }
const AI_TIMEOUT_MS = 90000;

/* fetch with a hard time limit. On timeout it answers like a failed HTTP call (status 504),
   so every endpoint's normal "AI request failed" path handles it. */
async function aiFetch(url, opts, ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms || AI_TIMEOUT_MS);
  try { return await fetch(url, Object.assign({}, opts, { signal: controller.signal })); }
  catch (e) {
    if (e && e.name === "AbortError") {
      const body = { error: { message: "timeout" } };
      return { ok: false, status: 504, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body) };
    }
    throw e;
  }
  finally { clearTimeout(timer); }
}

module.exports = { lang, translate, localize, aiModel, aiMaxTokens, aiFetch, AI_TIMEOUT_MS };
