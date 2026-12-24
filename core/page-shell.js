/*
 * Page shell shared by every BA and tool screen.
 * Gives all screens the same order:  hero -> "how to use" box -> (ad slot) -> the tool -> (ad slot) -> suggested screens.
 *  - An existing help box (details.rules / details.help / .info-box) is MOVED under the hero; pages without one get a generated box.
 *  - Ad slots stay invisible (zero height) until ads are switched on: set  window.BA_ADS = true  (or <html data-ads="on">).
 *  - Suggestions point to the next workflow step and to related screens.
 */
(function () {
  "use strict";

  var L = function () { try { return localStorage.getItem("baforge-language") === "tr" ? "tr" : "en"; } catch (e) { return "en"; } };

  var M = {
    "requirement-analyzer": ["🔍", "Requirement Analyzer", "Gereksinim Analizi", "Find gaps and risks in a requirement before development.", "Geliştirmeden önce gereksinimdeki eksik ve riskleri bulun."],
    "requirement": ["📋", "Requirement Workspace", "Gereksinim Tanımı", "Refine one requirement into a clean, testable statement.", "Bir gereksinimi net ve test edilebilir hale getirin."],
    "user-story": ["📝", "User Story", "Kullanıcı Hikâyesi", "Turn a requirement into an Agile user story.", "Gereksinimi çevik bir kullanıcı hikâyesine dönüştürün."],
    "acceptance-criteria": ["✓", "Acceptance Criteria", "Kabul Kriterleri", "Write Given/When/Then criteria for a story.", "Hikâye için Given/When/Then kriterleri üretin."],
    "uat": ["🧪", "UAT Test Cases", "UAT Test Senaryoları", "Generate UAT test cases in seconds.", "Saniyeler içinde UAT test senaryoları üretin."],
    "test-data": ["🗂️", "Test Data", "Test Verisi", "Create realistic positive, negative and boundary data.", "Gerçekçi pozitif, negatif ve sınır test verisi üretin."],
    "process-flow": ["🔀", "Process Flow", "Süreç Akışı", "Describe a business process with decisions and exceptions.", "Karar ve istisnalarla iş sürecini tanımlayın."],
    "traceability": ["🔗", "Traceability", "İzlenebilirlik", "See how requirements connect to tests and flows.", "Gereksinimlerin test ve akışlarla bağını görün."],
    "document": ["📄", "BA Document", "BA Dokümanı", "Compile everything into one Business Analysis document.", "Her şeyi tek bir Business Analysis dokümanında birleştirin."],
    "json-xml": ["🔄", "JSON ↔ XML", "JSON ↔ XML", "Convert between JSON and XML instantly.", "JSON ile XML arasında anında dönüştürün."],
    "sql-beautifier": ["🧹", "SQL Beautifier", "SQL Güzelleştirici", "Format messy SQL into readable code.", "Dağınık SQL'i okunur hale getirin."],
    "regex-builder": ["🔎", "Regex Builder", "Regex Oluşturucu", "Build and test regular expressions.", "Düzenli ifadeleri oluşturun ve deneyin."],
    "json-schema": ["📐", "JSON Schema", "JSON Şema", "Generate a JSON Schema from sample JSON.", "Örnek JSON'dan şema üretin."],
    "mock-data": ["🎲", "Mock Data", "Sahte Veri", "Generate realistic sample records.", "Gerçekçi örnek kayıtlar üretin."],
    "api-designer": ["🔌", "API Designer", "API Tasarımcısı", "Design an API and export OpenAPI.", "API tasarlayın ve OpenAPI olarak dışa aktarın."],
    "docx-jasper": ["📑", "Word → JasperReports", "Word → JasperReports", "Convert a Word document into a .jrxml report template.", "Word belgesini .jrxml rapor şablonuna dönüştürün."],
    "flowchart": ["🔀", "Flowchart", "Akış Şeması", "Draw a flowchart from simple text.", "Basit metinden akış şeması çizin."],
    "er-diagram": ["🗃️", "ER Diagram", "ER Diyagramı", "Model tables and relations.", "Tabloları ve ilişkileri modelleyin."],
    "uml-designer": ["🧩", "UML Designer", "UML Tasarımcısı", "Draw UML diagrams from text.", "Metinden UML diyagramları çizin."],
    "bpmn-designer": ["⚙️", "BPMN Designer", "BPMN Tasarımcısı", "Draw BPMN-style process diagrams.", "BPMN tarzı süreç diyagramları çizin."],
    "ui-designer": ["🖼️", "UI Designer", "Arayüz Tasarımcısı", "Sketch screens and export them.", "Ekran taslağı çizin ve dışa aktarın."]
  };

  var NEXT = { /* page -> suggested screens, first one is the natural next step */
    "requirement-analyzer": ["requirement", "user-story", "uat"],
    "requirement": ["user-story", "acceptance-criteria", "requirement-analyzer"],
    "user-story": ["acceptance-criteria", "uat", "requirement"],
    "acceptance-criteria": ["uat", "test-data", "user-story"],
    "uat": ["test-data", "traceability", "acceptance-criteria"],
    "test-data": ["process-flow", "mock-data", "uat"],
    "process-flow": ["traceability", "flowchart", "bpmn-designer"],
    "traceability": ["document", "process-flow", "uat"],
    "document": ["requirement-analyzer", "uat", "traceability"],
    "json-xml": ["json-schema", "mock-data", "api-designer"],
    "sql-beautifier": ["mock-data", "er-diagram", "docx-jasper"],
    "regex-builder": ["json-xml", "sql-beautifier", "test-data"],
    "json-schema": ["mock-data", "api-designer", "json-xml"],
    "mock-data": ["json-schema", "test-data", "api-designer"],
    "api-designer": ["json-schema", "mock-data", "flowchart"],
    "docx-jasper": ["sql-beautifier", "json-xml", "mock-data"],
    "flowchart": ["bpmn-designer", "uml-designer", "process-flow"],
    "er-diagram": ["uml-designer", "sql-beautifier", "mock-data"],
    "uml-designer": ["flowchart", "er-diagram", "bpmn-designer"],
    "bpmn-designer": ["flowchart", "process-flow", "uml-designer"],
    "ui-designer": ["flowchart", "user-story", "uat"]
  };

  /* Used only when a page has no help box of its own. */
  var HOWTO = {
    "user-story": {
      en: ["Paste a requirement or use the output of Requirement Workspace.", "Choose language, detail level and priority, then generate.", "Edit the story and continue to Acceptance Criteria."],
      tr: ["Bir gereksinim yapıştırın veya Gereksinim Tanımı çıktısını kullanın.", "Dil, detay seviyesi ve önceliği seçip üretin.", "Hikâyeyi düzenleyin ve Kabul Kriterleri adımına geçin."]
    },
    "acceptance-criteria": {
      en: ["Paste a user story or use the one from the previous step.", "Pick language, detail level, priority and source type, then generate.", "Review the Given/When/Then criteria and continue to UAT."],
      tr: ["Bir kullanıcı hikâyesi yapıştırın veya önceki adımdakini kullanın.", "Dil, detay, öncelik ve kaynak türünü seçip üretin.", "Given/When/Then kriterlerini gözden geçirip UAT'a geçin."]
    },
    "uat": {
      en: ["Enter the requirement or acceptance criteria to test.", "Choose test type, number of cases and detail level, then generate.", "Review the cases, export them and continue to Test Data."],
      tr: ["Test edilecek gereksinimi veya kabul kriterlerini girin.", "Test tipi, senaryo sayısı ve detayı seçip üretin.", "Senaryoları inceleyin, dışa aktarın ve Test Verisi adımına geçin."]
    },
    "test-data": {
      en: ["Describe the requirement or use the previous step's context.", "Choose scenario type, data domain and number of records.", "Generate, copy or export the data and continue to Process Flow."],
      tr: ["Gereksinimi yazın veya önceki adımın bağlamını kullanın.", "Senaryo tipi, veri alanı ve kayıt sayısını seçin.", "Veriyi üretip kopyalayın veya dışa aktarın, Süreç Akışı'na geçin."]
    },
    "process-flow": {
      en: ["Name the process and describe the business context.", "Pick the output language and detail level, then generate.", "Review actors, decisions and exceptions, then continue to Traceability."],
      tr: ["Sürecin adını ve iş bağlamını yazın.", "Çıktı dilini ve detay seviyesini seçip üretin.", "Aktör, karar ve istisnaları gözden geçirip İzlenebilirlik'e geçin."]
    },
    "traceability": {
      en: ["Artifacts you created in earlier steps are detected automatically.", "Check the coverage numbers and the chain to spot gaps.", "Fill the gaps in the earlier screens, then continue to the BA Document."],
      tr: ["Önceki adımlarda ürettiğiniz çıktılar otomatik algılanır.", "Kapsama sayılarına ve zincire bakarak eksikleri görün.", "Eksikleri ilgili ekranda tamamlayıp BA Dokümanı'na geçin."]
    },
    "document": {
      en: ["Set the document title, language and detail level.", "Add an optional objective, then generate the document.", "Download the result as a Word document."],
      tr: ["Doküman başlığı, dil ve detay seviyesini belirleyin.", "İsterseniz amacı yazın, ardından dokümanı üretin.", "Sonucu Word dokümanı olarak indirin."]
    }
  };

  var T = {
    en: { how: "How to use this screen", next: "Next step", more: "Try these too", open: "Open →", ad: "Advertisement",
          about: "About & contact", privacy: "Privacy Notice", terms: "Terms of Use", feedback: "Send feedback", rights: "BAForge AI" },
    tr: { how: "Bu ekran nasıl kullanılır?", next: "Sıradaki adım", more: "Bunları da deneyin", open: "Aç →", ad: "Reklam",
          about: "Hakkında ve iletişim", privacy: "Gizlilik ve KVKK", terms: "Kullanım Koşulları", feedback: "Geri bildirim gönder", rights: "BAForge AI" }
  };

  var page = (/\/([a-z0-9-]+)\.html$/i.exec(location.pathname) || [])[1] || "index";
  /* screens without a tool entry (home, sign-in, admin, legal pages) only get the site footer */
  var footerOnly = !M[page];

  var css = document.createElement("style");
  css.textContent =
    ".ba-howto{margin:0 0 18px}" +
    ".ba-howto details,.ba-howto details.help,.ba-howto details.rules{background:#fff;border:1px solid #e4e7ec;border-radius:14px;padding:0;box-shadow:0 6px 20px rgba(16,24,40,.05)}" +
    ".ba-howto summary{cursor:pointer;font-weight:700;font-size:15px;padding:13px 18px;color:#101828;list-style:none;display:flex;align-items:center;gap:8px}" +
    ".ba-howto summary::-webkit-details-marker{display:none}" +
    ".ba-howto summary::before{content:'ⓘ';color:#2563eb;font-size:17px}" +
    ".ba-howto summary::after{content:'▾';margin-left:auto;color:#667085;transition:transform .2s}" +
    ".ba-howto details[open] summary::after{transform:rotate(180deg)}" +
    ".ba-howto ol,.ba-howto ul{margin:0;padding:0 18px 16px 38px;color:#475467;font-size:14px;line-height:1.7}" +
    ".ba-howto .info-box{margin:0}" +
    ".ba-ad{display:none;margin:18px auto;max-width:970px;min-height:90px;text-align:center;font-size:11px;color:#98a2b3}" +
    "html[data-ads=on] .ba-ad{display:block}" +
    ".ba-next{max-width:1240px;margin:34px auto 0;padding:0 25px 10px}.ba-ad[data-slot=bottom]{padding:0 25px}" +
    ".ba-next h2{font-size:18px;margin:0 0 12px;color:#101828}" +
    ".ba-next-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}" +
    ".ba-next-card{display:flex;gap:12px;align-items:flex-start;background:#fff;border:1px solid #e4e7ec;border-radius:14px;padding:14px 16px;text-decoration:none;color:#172033;box-shadow:0 6px 20px rgba(16,24,40,.05);transition:transform .15s,border-color .15s}" +
    ".ba-next-card:hover{transform:translateY(-2px);border-color:#2563eb}" +
    ".ba-next-card.primary{border-color:#2563eb;background:linear-gradient(180deg,#eff6ff,#fff)}" +
    ".ba-next-ico{font-size:24px;line-height:1}.ba-next-card b{display:block;font-size:15px;margin-bottom:2px}" +
    ".ba-next-card span.d{display:block;font-size:13px;color:#667085;line-height:1.45}" +
    ".ba-next-card em{display:inline-block;margin-top:6px;font-style:normal;font-size:12px;font-weight:700;color:#2563eb}" +
    ".ba-next-tag{font-size:11px;font-weight:700;color:#2563eb;text-transform:uppercase;letter-spacing:.4px;margin-bottom:2px;display:block}" +
    "@media (max-width:720px){.ba-next{padding:0 16px 10px}}@media (max-width:820px){.ba-next-grid{grid-template-columns:1fr}}" +
    ".ba-foot{max-width:1240px;margin:30px auto 0;padding:18px 25px 28px;border-top:1px solid #e4e7ec;display:flex;flex-wrap:wrap;gap:8px 22px;font-size:13px;color:#667085}" +
    ".ba-foot a{color:#475467;text-decoration:none}.ba-foot a:hover{color:#2563eb;text-decoration:underline}.ba-foot span{margin-left:auto}" +
    "@media print{.ba-ad,.ba-next,.ba-foot{display:none !important}}";
  document.head.appendChild(css);

  var slotTop, slotBottom, nextEl, howEl, genHow, howBox = null, footEl = null;

  function adEl(pos) {
    var a = document.createElement("aside");
    a.className = "ba-ad"; a.setAttribute("data-slot", pos); a.setAttribute("aria-label", T[L()].ad);
    return a;
  }

  function buildFooterOnly() {
    if (document.querySelector(".ba-foot")) { return true; }
    if (!document.body) { return false; }
    footEl = document.createElement("footer");
    footEl.className = "ba-foot";
    document.body.appendChild(footEl);
    render();
    return true;
  }

  function build() {
    if (footerOnly) { return buildFooterOnly(); }
    var main = document.querySelector("main") || document.querySelector(".container");
    var hero = main && main.querySelector(".hero");
    if (!main || !hero) { return false; }
    if (main.querySelector(".ba-howto")) { return true; }

    var wrap = document.createElement("div");
    wrap.className = "ba-howto";
    hero.parentNode.insertBefore(wrap, hero.nextSibling);

    var existing = main.querySelector("details.rules, details.help, section.info-box");
    if (existing && existing.tagName !== "DETAILS") {
      /* an always-open help card becomes the same collapsible box as on every other screen */
      var box = document.createElement("details");
      box.className = "help";
      var sum = document.createElement("summary");
      box.appendChild(sum);
      var body = document.createElement("div");
      body.className = "ba-howto-body";
      while (existing.firstChild) { body.appendChild(existing.firstChild); }
      box.appendChild(body);
      existing.parentNode.replaceChild(box, existing);
      existing = box;
    }
    if (existing) {
      existing.removeAttribute("open");
      wrap.appendChild(existing);
      howBox = existing;
      genHow = null;
    } else if (HOWTO[page]) {
      genHow = document.createElement("details");
      wrap.appendChild(genHow);
    }
    slotTop = adEl("top");
    wrap.parentNode.insertBefore(slotTop, wrap.nextSibling);

    slotBottom = adEl("bottom");
    nextEl = document.createElement("section");
    nextEl.className = "ba-next";
    document.body.appendChild(slotBottom);
    document.body.appendChild(nextEl);
    footEl = document.createElement("footer");
    footEl.className = "ba-foot";
    document.body.appendChild(footEl);
    render();
    return true;
  }

  var TITLES = {
    index: ["BAForge AI - Business Analysis and QA tools", "BAForge AI - İş Analizi ve QA araçları"],
    login: ["BAForge AI - Sign in", "BAForge AI - Giriş yap"],
    admin: ["BAForge AI - Admin panel", "BAForge AI - Yönetim paneli"],
    privacy: ["BAForge AI - Privacy Notice", "BAForge AI - Gizlilik ve KVKK Aydınlatma Metni"],
    terms: ["BAForge AI - Terms of Use", "BAForge AI - Kullanım Koşulları"],
    about: ["BAForge AI - About & contact", "BAForge AI - Hakkında ve iletişim"]
  };

  function render() {
    var l = L(), t = T[l], idx = l === "tr" ? 2 : 1, di = l === "tr" ? 4 : 3;
    /* the browser tab title follows the screen language */
    if (M[page]) { document.title = "BAForge AI - " + M[page][idx]; }
    else if (TITLES[page]) { document.title = TITLES[page][l === "tr" ? 1 : 0]; }
    if (howBox) {
      var s0 = howBox.querySelector("summary");
      if (s0) { s0.textContent = t.how; }
    }
    if (footEl) {
      footEl.innerHTML =
        "<a href='/about.html'>" + t.about + "</a>" +
        "<a href='/privacy.html'>" + t.privacy + "</a>" +
        "<a href='/terms.html'>" + t.terms + "</a>" +
        "<span>© " + new Date().getFullYear() + " " + t.rights + "</span>";
    }
    if (genHow) {
      var steps = HOWTO[page][l].map(function (s) { return "<li>" + s + "</li>"; }).join("");
      genHow.innerHTML = "<summary>" + t.how + "</summary><ol>" + steps + "</ol>";
    }
    if (!nextEl) { return; }
    var list = NEXT[page] || [], isBA = !!HOWTO[page] || page === "requirement" || page === "requirement-analyzer";
    nextEl.innerHTML =
      "<h2>" + t.more + "</h2><div class='ba-next-grid'>" +
      list.map(function (k, i) {
        var m = M[k];
        return "<a class='ba-next-card" + (i === 0 && isBA ? " primary" : "") + "' href='/" + k + ".html'>" +
          "<span class='ba-next-ico'>" + m[0] + "</span><div>" +
          (i === 0 && isBA ? "<span class='ba-next-tag'>" + t.next + "</span>" : "") +
          "<b>" + m[idx] + "</b><span class='d'>" + m[di] + "</span><em>" + t.open + "</em></div></a>";
      }).join("") + "</div>";
  }

  /* history / prev-next blocks added by other scripts must not end up below the suggestions */
  function keepLast() {
    if (footerOnly) { if (footEl && document.body.lastElementChild !== footEl) { document.body.appendChild(footEl); } return; }
    if (!nextEl) { return; }
    var b = document.body, last = b.lastElementChild;
    if (last !== footEl) { b.appendChild(slotBottom); b.appendChild(nextEl); if (footEl) { b.appendChild(footEl); } }
  }


  /* Screen-reader names for form fields that have no label (including rows added later):
     taken from the column header, a nearby heading, the placeholder or the field's id. */
  function hasName(el) {
    if (el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.title) { return true; }
    if (el.closest("label")) { return true; }
    return !!(el.id && document.querySelector('label[for="' + (window.CSS && CSS.escape ? CSS.escape(el.id) : el.id) + '"]'));
  }
  function guessName(el) {
    var td = el.closest("td");
    if (td) {
      var table = td.closest("table"), i = Array.prototype.indexOf.call(td.parentNode.children, td);
      var th = table && table.querySelector("thead tr") ? table.querySelector("thead tr").children[i] : null;
      if (th && th.textContent.trim()) { return th.textContent.trim(); }
    }
    var row = el.closest(".field-row, .row, tr, li, .grid-row");
    if (row && el.dataset && el.dataset.k) { return el.dataset.k; }
    var box = el.closest(".analysis-card, .card-section, .box, .panel, section, .field, div");
    for (var depth = 0; box && depth < 3; depth++, box = box.parentElement) {
      var h = box.querySelector("h1,h2,h3,h4,h5,.label,.title,strong");
      if (h && h.textContent.trim() && h.textContent.trim().length < 60) { return h.textContent.trim(); }
    }
    if (el.placeholder && el.placeholder.trim()) { return el.placeholder.trim().slice(0, 60); }
    return (el.name || el.id || el.className || el.type || "").replace(/[-_]+/g, " ").trim();
  }
  function labelFields(rootEl) {
    var list = (rootEl || document).querySelectorAll("input:not([type=hidden]):not([type=button]):not([type=submit]), select, textarea");
    Array.prototype.forEach.call(list, function (el) { if (!hasName(el)) { var n = guessName(el); if (n) { el.setAttribute("aria-label", n); } } });
  }
  var labelSoon = (function () { var t; return function () { clearTimeout(t); t = setTimeout(function () { labelFields(); }, 300); }; })();
  function watchFields() {
    labelFields();
    if (typeof MutationObserver !== "undefined" && document.body) {
      new MutationObserver(labelSoon).observe(document.body, { childList: true, subtree: true });
    }
  }

  function start() {
    watchFields();
    setTimeout(keepLast, 600); setTimeout(keepLast, 1800);
    window.addEventListener("load", function () { setTimeout(keepLast, 100); });
    var tries = 0;
    (function tick() {
      if (build() || ++tries > 40) { return; }
      setTimeout(tick, 100);
    })();
  }

  window.addEventListener("baforge:language-changed", function () { if (nextEl || footEl) { setTimeout(render, 0); } });
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", start); } else { start(); }
})();
