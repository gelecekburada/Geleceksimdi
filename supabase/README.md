# Supabase kurulumu (BAForge AI)

1. **Tablolar:** Supabase → SQL Editor → New query → `schema.sql` içeriğini yapıştır → Run.
2. **Giriş adresleri:** Authentication → URL Configuration
   - Site URL: `https://geleceksimdi.vercel.app`
   - Redirect URLs: `https://geleceksimdi.vercel.app/**` ve `https://*-baforge-labs.vercel.app/**`
3. **Ortam değişkenleri (Vercel):** `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
4. **İsteğe bağlı ayarlar (Vercel → Settings → Environment Variables):**
   - `AI_ANON_DAILY_LIMIT` → giriş yapmayan bir ziyaretçinin günlük yapay zekâ hakkı (varsayılan `3`; `0` = yalnızca giriş yapanlar).
   - `AI_REQUIRE_LOGIN=1` → yapay zekâ ekranları yalnızca giriş yapanlara açılır (`AI_ANON_DAILY_LIMIT=0` ile aynı).
   - `SIGNUP_PER_IP_PER_DAY` → bir bağlantıdan günde açılabilecek hesap sayısı (varsayılan `3`).
   - `OPENAI_MODEL` → tüm yapay zekâ ekranlarının kullandığı model (varsayılan `gpt-5.6-luna`).
   - `OPENAI_MAX_OUTPUT_TOKENS` → bir yapay zekâ yanıtının en fazla uzunluğu (varsayılan ekrana göre 16.000–24.000).
5. **Bilinen eksik:** Kayıtta e-posta doğrulaması yok; bunun için bir e-posta servisi (ör. Resend) bağlanmalı. O zamana kadar onay kutusu, geçici e-posta engeli ve günlük kayıt sınırı kullanılıyor.
6. **Reklam (AdSense) eklenirken:** `vercel.json` içindeki güvenlik politikası (Content-Security-Policy) yalnızca sitenin kendi dosyalarına izin veriyor. Reklam kodu eklenince Google'ın adresleri bu politikaya eklenmeli; ayrıca `ads.txt` dosyasına AdSense yayıncı kimliği yazılmalı.

Admin: `schema.sql` içindeki e-posta adresi ilk girişte otomatik admin olur.
