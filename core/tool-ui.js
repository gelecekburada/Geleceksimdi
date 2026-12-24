/*
 * BATool — small helpers shared by the standalone tool pages.
 * Language comes from localStorage `baforge-language` (same as nav.js).
 */
(function (root) {
  "use strict";

  function lang() {
    try {
      return localStorage.getItem("baforge-language") === "tr" ? "tr" : "en";
    } catch (e) {
      return "en";
    }
  }

  function $(id) {
    return document.getElementById(id);
  }

  /*
   * Apply a { en: {key: text}, tr: {...} } dictionary:
   *   [data-t]              -> textContent
   *   [data-t-html]         -> innerHTML (trusted, static strings only)
   *   [data-t-placeholder]  -> placeholder
   *   [data-t-title]        -> title attribute
   * Returns the dictionary for the active language.
   */
  function applyI18n(dict) {
    var L = lang();
    var d = dict[L] || dict.en;
    document.documentElement.lang = L;
    if (d.pageTitle) { document.title = d.pageTitle; }
    function each(attr, fn) {
      Array.prototype.forEach.call(document.querySelectorAll("[" + attr + "]"), function (el) {
        var v = d[el.getAttribute(attr)];
        if (v !== undefined) { fn(el, v); }
      });
    }
    each("data-t", function (el, v) { el.textContent = v; });
    each("data-t-html", function (el, v) { el.innerHTML = v; });
    each("data-t-placeholder", function (el, v) { el.setAttribute("placeholder", v); });
    each("data-t-title", function (el, v) { el.setAttribute("title", v); });
    return d;
  }

  function status(kind, msg, id) {
    var el = $(id || "status");
    if (!el) { return; }
    el.className = "status" + (kind ? " " + kind : "");
    el.setAttribute("role", kind === "error" ? "alert" : "status");
    el.textContent = localMsg(msg || "");
  }

  function warnings(list, id) {
    var ul = $(id || "warnings");
    if (!ul) { return; }
    ul.innerHTML = "";
    (list || []).forEach(function (w) {
      var li = document.createElement("li");
      li.textContent = localMsg(w);
      ul.appendChild(li);
    });
  }


  /* Turkish wording for the English messages that the tool engines (JSON/XML, API, diagrams) produce. */
  var MSG_TR = [
    [/^Input is empty$/, "Giriş boş"],
    [/^Invalid JSON: (.*)$/, function (m) { return "Geçersiz JSON: " + jsonReason(m[1]); }],
    [/^Line (\d+), column (\d+): (.*)$/, function (m) { return "Satır " + m[1] + ", sütun " + m[2] + ": " + localMsg(m[3]); }],
    [/^Line (\d+): cannot read node '(.*)'$/, "Satır $1: '$2' düğümü okunamadı"],
    [/^Line (\d+): arrow without a target$/, "Satır $1: okun hedefi yok"],
    [/^Line (\d+): attribute without an entity above it$/, "Satır $1: üstünde bir tablo olmayan alan"],
    [/^Line (\d+): cannot read '(.*?)'\. Use (.*)$/, function (m) { return "Satır " + m[1] + ": '" + m[2] + "' okunamadı. Şöyle yazın: " + m[3].replace(/' or '/g, "' veya '").replace(/, indented members, or /g, ", girintili üyeler veya "); }],
    [/^Line (\d+): member without a class above it$/, "Satır $1: üstünde bir sınıf olmayan üye"],
    [/^Line (\d+): duplicate id '(.*)'$/, "Satır $1: '$2' kimliği iki kez kullanılmış"],
    [/^Line (\d+): flow uses an id that is not defined \((.*)\)$/, "Satır $1: akış tanımlanmamış bir kimlik kullanıyor ($2)"],
    [/^Start event '(.*)' has an incoming flow$/, "'$1' başlangıç olayına gelen bir akış var"],
    [/^End event '(.*)' has an outgoing flow$/, "'$1' bitiş olayından çıkan bir akış var"],
    [/^'(.*)' has no incoming flow$/, "'$1' adımına gelen akış yok"],
    [/^'(.*)' has no outgoing flow$/, "'$1' adımından çıkan akış yok"],
    [/^Gateway '(.*)' has only one outgoing path$/, "'$1' karar noktasının yalnızca bir çıkışı var"],
    [/^No start event$/, "Başlangıç olayı yok"],
    [/^No end event$/, "Bitiş olayı yok"],
    [/^(.*): unknown method$/, "$1: bilinmeyen yöntem"],
    [/^(.*): path must start with \/$/, "$1: yol / ile başlamalı"],
    [/^(.*): duplicate operationId (.*)$/, "$1: operationId iki kez kullanılmış ($2)"],
    [/^(.*): (\w+) should not have a request body$/, "$1: $2 isteğinin gövdesi olmamalı"],
    [/^(.*): request body is not valid JSON$/, "$1: istek gövdesi geçerli JSON değil"],
    [/^(.*): invalid status code (.*)$/, "$1: geçersiz durum kodu $2"],
    [/^(.*): response (\d+) body is not valid JSON$/, "$1: $2 yanıtının örneği geçerli JSON değil"],
    [/^(.*): duplicate endpoint$/, "$1: bu uç nokta iki kez tanımlanmış"],
    [/^No valid endpoints yet$/, "Henüz geçerli bir uç nokta yok"],
    [/^"(.*)" is not a valid XML name; written as "(.*)"$/, "\"$1\" geçerli bir XML adı değil; \"$2\" olarak yazıldı"],
    [/^Attribute "(.*)" must be a simple value; skipped$/, "\"$1\" özniteliği basit bir değer olmalı; atlandı"],
    [/^Empty list "(.*)" has no XML form and was left out$/, "\"$1\" boş bir liste; XML'de karşılığı olmadığı için yazılmadı"],
    [/^Invalid character reference (.*)$/, "Geçersiz karakter başvurusu $1"],
    [/^Unknown entity (.*)$/, "Bilinmeyen varlık $1"],
    [/^Unterminated (.*)$/, "Kapanmamış $1"],
    [/^Invalid or missing name$/, "Ad eksik veya geçersiz"],
    [/^Element <(.*)> is not closed$/, "<$1> öğesi kapatılmamış"],
    [/^Attribute (.*) needs a value$/, "$1 özniteliğinin değeri yok"],
    [/^Attribute value must be quoted$/, "Öznitelik değeri tırnak içinde olmalı"],
    [/^Duplicate attribute (.*)$/, "$1 özniteliği iki kez yazılmış"],
    [/^Malformed closing tag$/, "Kapanış etiketi hatalı"],
    [/^Mismatched closing tag <\/(.*)>, expected <\/(.*)>$/, "Kapanış etiketi </$1> yanlış, </$2> bekleniyordu"],
    [/^No XML element found$/, "XML öğesi bulunamadı"],
    [/^Expected an XML element$/, "XML öğesi bekleniyordu"],
    [/^Unexpected content after the root element$/, "Kök öğeden sonra beklenmeyen içerik var"],
    [/^(.*) \(line (\d+), column (\d+)\)$/, function (m) { return localMsg(m[1]) + " (satır " + m[2] + ", sütun " + m[3] + ")"; }]
  ];
  function jsonReason(r) {
    var pos = /at position (\d+)(?: \(line (\d+) column (\d+)\))?/.exec(r);
    var where = pos ? (pos[2] ? " (satır " + pos[2] + ", sütun " + pos[3] + ")" : " (konum " + pos[1] + ")") : "";
    if (/double-quoted property name/.test(r)) { return "özellik adı çift tırnak içinde olmalı" + where; }
    if (/Unexpected end of JSON input/.test(r)) { return "metin yarıda bitiyor" + where; }
    if (/Unexpected token|Unexpected non-whitespace/.test(r)) { return "beklenmeyen karakter" + where; }
    if (/Expected ',' or/.test(r)) { return "virgül veya kapanış parantezi bekleniyordu" + where; }
    if (/Bad control character/.test(r)) { return "metin içinde izin verilmeyen karakter" + where; }
    return r;
  }
  function localMsg(msg) {
    if (typeof msg !== "string" || lang() !== "tr") { return msg; }
    for (var i = 0; i < MSG_TR.length; i++) {
      var m = MSG_TR[i][0].exec(msg);
      if (m) { var r = MSG_TR[i][1]; return typeof r === "function" ? r(m) : msg.replace(MSG_TR[i][0], r); }
    }
    return msg;
  }

  function copy(text, onOk, onFail) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      (ok ? onOk : onFail)();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onOk, fallback);
    } else {
      fallback();
    }
  }

  function download(filename, text, mime) {
    var blob = new Blob([text], { type: mime || "text/plain" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 500);
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function debounce(fn, ms) {
    var t;
    return function () {
      var args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms);
    };
  }

  root.BATool = { lang: lang, $: $, applyI18n: applyI18n, status: status, warnings: warnings, localMsg: localMsg, copy: copy, download: download, esc: esc, debounce: debounce };
})(window);
