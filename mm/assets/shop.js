/* Maison Merano, ein Skript fuer Vorschau und Theme (bau/bauen.py und theme_bauen.py kopieren diese Datei).
   Daten kommen aus <script id="mm-daten" type="application/json"> (Vorschau: fest gebaut; Theme: aus Liquid).
   Staffel 1 / 2 / 3 Paare, je Paar eigene Groesse; alle Paare gehen als eigene Zeilen mit ihrer Variante in den Korb
   (/cart/add.js mit items). Express (Curlmoon-Standard): angehakt, ein Klick abwaehlbar, nie in Paarzahl und Rabatt.
   Countdown: Ende = volle Stunde + 3 h, startet neu (KURS D7). Vorschau: Korb im Speicher des Besuchers, keine Kasse. */
(function () {
  'use strict';
  var el = document.getElementById('mm-daten');
  var MM = {};
  try { MM = JSON.parse(el ? el.textContent : '{}') || {}; } catch (e) { MM = {}; }
  var el2 = document.getElementById('mm-produkt');
  if (el2) { try { var z = JSON.parse(el2.textContent); for (var k in z) MM[k] = z[k]; } catch (e) { /* ohne Produktdaten */ } }
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Geldformat der Kundenwaehrung (02.12.): Muster aus Shopify ({{ 123456 | money }}), ohne Muster wie bisher $
  var GF = (function () {
    var m = String(MM.geld_muster || '$1,234.56'), z = m.match(/\d[\d.,\s\u00a0']*\d/), f = { vor: '$', nach: '', dez: '.', taus: ',' };
    if (z) {
      var zz = z[0]; f.vor = m.slice(0, z.index); f.nach = m.slice(z.index + zz.length);
      f.dez = /[.,]\d{2}$/.test(zz) ? zz.charAt(zz.length - 3) : '.';
      var ts = zz.replace(/[.,]\d{2}$/, '').match(/\D/); f.taus = ts ? ts[0] : '';
    }
    return f;
  })();
  function geld(c) {
    c = Math.round(c);
    var s = (Math.abs(c) / 100).toFixed(2).split('.');
    return (c < 0 ? '-' : '') + GF.vor + s[0].replace(/\B(?=(\d{3})+(?!\d))/g, GF.taus) + GF.dez + s[1] + GF.nach;
  }
  function auf95(x) { var b = Math.floor(x / 100) * 100 + 95; return b < x ? b + 100 : b; }
  // Fremdwaehrung: Shopify rechnet n x Stueckpreis minus festen Dollar-Rabatt zum Tageskurs, genau so zeigen
  function fremd() { return !!(MM.waehrung && MM.basis_waehrung && MM.waehrung !== MM.basis_waehrung); }
  function kurs() { var k = window.Shopify && window.Shopify.currency && parseFloat(window.Shopify.currency.rate); return k > 0 ? k : 1; }
  function stufenPreis(p, n, r) {
    if (fremd() && r > 0 && MM.fest && MM.fest[String(n)] > 0) return p * n - Math.round(MM.fest[String(n)] * kurs());
    var t = Math.round(p * n * (100 - r) / 100);
    return (MM.runden95 && r > 0) ? auf95(t) : t;
  }
  function streichPreis(t) {
    var rp = MM.rabatt_prozent || 30;
    var s = Math.floor(t * 100 / (100 - rp));
    return MM.runden95 ? auf95(s) : s;
  }
  function stufe(n) {
    var r = 0;
    (MM.stufen || []).forEach(function (s) { if (s.n === n) r = s.rabatt; });
    return r;
  }
  function preisVon(id) {
    var p = MM.preis || 0;
    (MM.varianten || []).forEach(function (v) { if (String(v.id) === String(id)) p = v.preis; });
    return p;
  }
  function nameVon(id) {
    var n = '';
    (MM.varianten || []).forEach(function (v) { if (String(v.id) === String(id)) n = v.name; });
    return n;
  }

  /* ---------- Countdown ---------- */
  function timer() {
    var felder = $$('[data-timer]');
    if (!felder.length) return;
    felder.forEach(function (f) { f.hidden = false; });
    function tick() {
      var jetzt = new Date();
      var ende = new Date(jetzt); ende.setMinutes(0, 0, 0); ende.setHours(ende.getHours() + 3);
      var rest = Math.max(0, Math.floor((ende - jetzt) / 1000));
      var h = Math.floor(rest / 3600), m = Math.floor(rest % 3600 / 60), s = rest % 60;
      var txt = h + ':' + (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
      $$('.timer__zeit').forEach(function (z) { z.textContent = txt; });
    }
    tick(); setInterval(tick, 1000);
  }

  /* ---------- Galerie ---------- */
  function galerie() {
    $$('.galerie').forEach(function (g) {
      var band = $('.galerie__band', g); if (!band) return;
      var pk = $('.galerie__punkte', g), n = $$('.galerie__band li', g).length;
      if (pk && !pk.children.length && n > 1) for (var i = 0; i < n; i++) { var d = document.createElement('i'); if (!i) d.className = 'an'; pk.appendChild(d); }
      var punkte = $$('.galerie__punkte i', g);
      var zNr = $('[data-bildnr]', g), zAlle = $('[data-bildzahl]', g);
      if (zAlle) zAlle.textContent = n;
      if (zNr && zNr.parentNode && n < 2) zNr.parentNode.hidden = true;
      function nr() { return Math.round(band.scrollLeft / Math.max(1, band.clientWidth)); }
      band.addEventListener('scroll', function () {
        var i = nr(); punkte.forEach(function (p, k) { p.classList.toggle('an', k === i); });
        if (zNr) zNr.textContent = Math.min(n, i + 1);
      }, { passive: true });
      $$('.galerie__pfeil', g).forEach(function (b) {
        b.addEventListener('click', function () {
          band.scrollTo({ left: (nr() + (b.classList.contains('galerie__pfeil--l') ? -1 : 1)) * band.clientWidth, behavior: 'smooth' });
        });
      });
    });
  }
  function galerieZu(i) {
    var band = $('.galerie__band'); if (!band || i == null || i < 0) return;
    band.scrollTo({ left: i * band.clientWidth, behavior: 'smooth' });
  }

  /* ---------- Kaufkasten ---------- */
  var kauf = document.getElementById('kauf');
  function gewaehlteStufe() {
    var r = kauf && $('input[name="stufe"]:checked', kauf);
    return r ? parseInt(r.value, 10) : 1;
  }
  function wert(name) {
    var r = kauf && $('input[name="' + name + '"]:checked', kauf);
    return r ? r.value : '';
  }
  var mehrFarben = (MM.farben || []).length > 1;
  function variante(farbe, groesse) {
    var v = null;
    (MM.varianten || []).forEach(function (x) {
      if (!v && String(x.groesse) === String(groesse) && (!mehrFarben || String(x.farbe) === String(farbe))) v = x;
    });
    return v;
  }
  function gewaehlteGroesse() {
    var v = variante(wert('farbe') || ((MM.farben || [])[0] || {}).name, wert('groesse'));
    return v ? String(v.id) : '';
  }
  function aktualisieren() {
    if (!kauf) return;
    var n = gewaehlteStufe();
    kauf.classList.toggle('mehrere', n > 1);
    var basis = preisVon(gewaehlteGroesse() || ((MM.varianten || [])[0] || {}).id);
    $$('.stufe', kauf).forEach(function (s) {
      var m = parseInt(s.getAttribute('data-n'), 10);
      s.classList.toggle('an', m === n);
      var t = stufenPreis(basis, m, stufe(m));
      var b = $('[data-stufe-preis]', s); if (b) b.textContent = geld(t);
      var st = $('[data-stufe-streich]', s); if (st) st.textContent = geld(basis * m);
      var je = $('[data-stufe-je]', s); if (je) je.textContent = geld(Math.round(t / m)) + ' / pair';
      var sp = $('[data-stufe-spar]', s); if (sp) sp.textContent = 'Save ' + geld(basis * m - t).replace('.00', '');
    });
    var t = stufenPreis(basis, n, stufe(n));
    $$('[data-knopf-preis]').forEach(function (k) { k.textContent = geld(t); });
    var e = $('[data-preis-eins]'); if (e) e.textContent = geld(basis);
    var es = $('[data-streich-eins]'); if (es) es.textContent = geld(streichPreis(basis));
    var sn = $('[data-sticky-name]');
    if (sn) sn.textContent = n + (n > 1 ? ' Pairs' : ' Pair') + (mehrFarben && wert('farbe') ? ' · ' + wert('farbe') : '');
  }
  function fehler(zeigen, text) {
    var f = kauf && $('.groessen__fehler', kauf);
    if (!f) return;
    f.hidden = !zeigen; if (text) f.textContent = text;
    if (zeigen) {
      var g = $('.groessen', kauf);
      if (g) { g.classList.remove('wackeln'); void g.offsetWidth; g.classList.add('wackeln'); }
    }
  }
  function posten() {
    var n = gewaehlteStufe();
    var ids = [];
    if (n <= 1) {
      var g = gewaehlteGroesse();
      if (!g) return null;
      ids.push(g);
    } else {
      var s = kauf && $('.stufe[data-n="' + n + '"]', kauf), ok = true;
      $$('.paar', s).forEach(function (paar) {
        var fs = $('select[data-paar-farbe]', paar), gs = $('select[data-paar-groesse]', paar);
        var v = gs && gs.value ? variante(fs ? fs.value : '', gs.value) : null;
        if (gs) gs.classList.toggle('fehlt', !v);
        if (!v) ok = false; else ids.push(String(v.id));
      });
      if (!ok) return null;
    }
    var menge = {};
    ids.forEach(function (id) { menge[id] = (menge[id] || 0) + 1; });
    return Object.keys(menge).map(function (id) { return { id: parseInt(id, 10), quantity: menge[id] }; });
  }
  function kaufkasten() {
    if (!kauf) return;
    $$('input[name="stufe"]', kauf).forEach(function (r) { r.addEventListener('change', function () { aktualisieren(); fehler(false); idSetzen(); }); });
    $$('input[name="groesse"]', kauf).forEach(function (r) {
      r.addEventListener('change', function () {
        $$('select[data-paar-groesse]', kauf).forEach(function (s) { s.value = r.value; s.classList.remove('fehlt'); });
        fehler(false); aktualisieren(); idSetzen();
      });
    });
    $$('input[name="farbe"]', kauf).forEach(function (r) {
      r.addEventListener('change', function () {
        $$('select[data-paar-farbe]', kauf).forEach(function (s) { s.value = r.value; });
        var n = $('[data-farbe-name]', kauf); if (n) n.textContent = r.value;
        var b = r.getAttribute('data-bild'); if (b) galerieZu(parseInt(b, 10));
        aktualisieren(); idSetzen();
      });
    });
    $$('select[data-paar-groesse], select[data-paar-farbe]', kauf).forEach(function (s) {
      s.addEventListener('change', function () { s.classList.remove('fehlt'); if (posten()) fehler(false); });
    });
    $$('select[data-paar-farbe]', kauf).forEach(function (s) {
      s.addEventListener('change', function () {
        (MM.farben || []).forEach(function (f) { if (f.name === s.value && f.bild != null) galerieZu(f.bild); });
      });
    });
    var form = $('form', kauf);
    if (form) form.addEventListener('submit', function (ev) { ev.preventDefault(); kaufen(); });
    aktualisieren();
  }
  function idSetzen() {
    var f = kauf && $('input[name="id"]', kauf); if (f) f.value = gewaehlteGroesse();
    var q = kauf && $('input[name="quantity"]', kauf); if (q) q.value = gewaehlteStufe();
  }
  function kaufen() {
    var p = posten();
    if (!p) {
      fehler(true, gewaehlteStufe() > 1 ? 'Please choose a size for each pair.' : 'Please choose your size.');
      var g = kauf && $('.groessen', kauf);
      if (g && g.getBoundingClientRect().top < 0) g.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    fehler(false);
    var knopf = $('.knopf[type="submit"]', kauf); if (knopf) knopf.disabled = true;
    Korb.get().then(function (c) {
      var exDa = c.items.some(function (i) { return istExpress(i); });
      if (MM.express && !exDa && !expressAbgewaehlt()) p.push({ id: MM.express.id, quantity: 1 });
      return Korb.add(p);
    }).then(function () { return zeichnen(true); }).catch(function () {
      if (!MM.vorschau) form_fallback(p);
    }).then(function () { if (knopf) knopf.disabled = false; });
  }
  function form_fallback(p) {
    var f = kauf && $('form', kauf); if (!f || !p || !p.length) return;
    idSetzen(); f.submit();
  }

  /* ---------- Korb: Shopify oder Vorschau ---------- */
  function speicherLesen(k) { try { return JSON.parse(window.sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function speicherSchreiben(k, v) { try { window.sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ohne Speicher geht es auch */ } }
  function expressAbgewaehlt() { return speicherLesen('mm-express-aus') === true; }
  function istExpress(i) { return MM.express && (String(i.product_id) === String(MM.express.produkt) || String(i.variant_id) === String(MM.express.id)); }

  var lokal = {
    liste: speicherLesen('mm-korb') || [],
    get: function () {
      var p = MM.preis || 0, paare = 0, items = [], summe = 0;
      this.liste.forEach(function (x) {
        var ex = MM.express && String(x.variant_id) === String(MM.express.id);
        var preis = ex ? MM.express.preis : preisVon(x.variant_id);
        if (!ex) paare += x.quantity;
        items.push({ key: String(x.variant_id), variant_id: x.variant_id, product_id: ex ? MM.express.produkt : 0, quantity: x.quantity,
          product_title: ex ? MM.express.titel : MM.titel, variant_title: ex ? '' : nameVon(x.variant_id), original_line_price: preis * x.quantity,
          final_line_price: preis * x.quantity, image: (!ex && MM.farbbilder && MM.farbbilder[String(nameVon(x.variant_id)).split(' · ')[0]]) || MM.bild });
        summe += preis * x.quantity;
      });
      var rabatt = paare >= 3 ? 3 * p - stufenPreis(p, 3, stufe(3)) : (paare === 2 ? 2 * p - stufenPreis(p, 2, stufe(2)) : 0);
      return Promise.resolve({ items: items, total_discount: rabatt, total_price: summe - rabatt, rabatt_titel: 'Bundle & Save' });
    },
    add: function (posten) {
      var l = this.liste;
      posten.forEach(function (p) {
        var x = l.filter(function (y) { return String(y.variant_id) === String(p.id); })[0];
        var ex = MM.express && String(p.id) === String(MM.express.id);
        if (x) { if (!ex) x.quantity += p.quantity; } else l.push({ variant_id: p.id, quantity: ex ? 1 : p.quantity });
      });
      speicherSchreiben('mm-korb', l);
      return Promise.resolve();
    },
    change: function (key, menge) {
      this.liste = this.liste.filter(function (y) { if (String(y.variant_id) === String(key)) y.quantity = menge; return y.quantity > 0; });
      speicherSchreiben('mm-korb', this.liste);
      return Promise.resolve();
    }
  };
  function anfrage(url, daten) {
    return fetch(url, { method: daten ? 'POST' : 'GET', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: daten ? JSON.stringify(daten) : undefined })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  var wurzel = (MM.wurzel || '/').replace(/\/?$/, '/');
  var shopify = {
    get: function () { return anfrage(wurzel + 'cart.js'); },
    add: function (posten) { return anfrage(wurzel + 'cart/add.js', { items: posten }); },
    change: function (key, menge) { return anfrage(wurzel + 'cart/change.js', { id: key, quantity: menge }); }
  };
  var Korb = MM.vorschau ? lokal : shopify;

  var schublade = document.getElementById('korb');
  function oeffnen() {
    if (!schublade) { window.location.href = MM.korb_url || '/cart'; return; }
    schublade.classList.add('offen'); schublade.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
  }
  function schliessen() {
    if (!schublade) return;
    schublade.classList.remove('offen'); schublade.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
  }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function zeichnen(auf) {
    return Korb.get().then(function (c) {
      var paare = 0, ex = null;
      c.items.forEach(function (i) { if (istExpress(i)) ex = i; else paare += i.quantity; });
      // Express nie ohne Stiefel
      if (ex && paare === 0) return Korb.change(ex.key, 0).then(function () { return zeichnen(auf); });
      $$('[data-korb-zahl]').forEach(function (z) { z.textContent = paare; z.hidden = paare < 1; });
      if (!schublade) return;
      var liste = $('[data-korb-liste]', schublade), html = '';
      c.items.forEach(function (i) {
        if (istExpress(i)) return;
        var bild = i.image ? '<img src="' + esc(i.image) + '" alt="" width="72" height="72" loading="lazy">' : '';
        // Staffelrabatt je Zeile zeigen (Kursrichter 01.12. 23:53, Ecom Lab 2025 [05:58] [13:08]): alter Preis durchgestrichen, echter darunter, Ersparnis in Dollar
        var alt = i.original_line_price, neu = typeof i.final_line_price === 'number' ? i.final_line_price : alt, spar = alt - neu;
        html += '<div class="posten">' + bild + '<div class="posten__text"><b>' + esc(i.product_title) + '</b>' +
          (i.variant_title ? '<small>' + esc(i.variant_title) + '</small>' : '') +
          (spar > 0 ? '<small class="posten__spar">You save ' + geld(spar) + ' (' + Math.round(spar * 100 / alt) + '%)</small>' : '') +
          '<div class="menge"><button type="button" data-aendern="' + esc(i.key) + '" data-menge="' + (i.quantity - 1) + '" aria-label="One less">−</button><span>' + i.quantity +
          '</span><button type="button" data-aendern="' + esc(i.key) + '" data-menge="' + (i.quantity + 1) + '" aria-label="One more">+</button></div></div>' +
          '<div class="posten__preis">' + (spar > 0 ? '<s>' + geld(alt) + '</s><b>' + geld(neu) + '</b>' : geld(alt)) + '</div></div>';
      });
      liste.innerHTML = paare ? html : '<p class="korb__leer">Your cart is empty.</p>';
      var balken = $('[data-korb-balken]', schublade);
      if (balken) {
        balken.hidden = paare < 1;
        $('span', balken).textContent = paare >= 2 ? 'You get free shipping.' : 'Add 1 more pair for free shipping.';
        $('i b', balken).style.width = (paare >= 2 ? 100 : 50) + '%';
      }
      var exZeile = $('[data-express-zeile]', schublade);
      if (exZeile) { exZeile.hidden = !MM.express || paare < 1; var cb = $('input', exZeile); if (cb) cb.checked = !!ex; }
      var unten = $('[data-korb-unten]', schublade); if (unten) unten.hidden = paare < 1;
      var l6 = $('[data-korb-l6]', schublade); if (l6) l6.hidden = paare < 1;
      var zw = 0, exPreis = 0; c.items.forEach(function (i) { if (istExpress(i)) exPreis += i.original_line_price; else zw += i.original_line_price; });
      var exs = $('[data-korb-express-summe]', schublade);
      if (exs) { exs.hidden = !exPreis; $('span:last-child', exs).textContent = '+' + geld(exPreis); }
      var rab = c.total_discount || 0;
      var titel = c.rabatt_titel || '';
      if (!titel) c.items.forEach(function (i) { (i.line_level_discount_allocations || []).forEach(function (a) { if (a.discount_application && a.discount_application.title) titel = a.discount_application.title; }); });
      var z = $('[data-korb-zwischen]', schublade); if (z) z.textContent = geld(zw);
      var rz = $('[data-korb-rabatt-zeile]', schublade);
      if (rz) { rz.hidden = rab <= 0; $('span', rz).textContent = titel || 'Bundle & Save'; $('b', rz).textContent = '−' + geld(rab); }
      var s = $('[data-korb-summe]', schublade); if (s) s.textContent = geld(c.total_price);
      if (auf) oeffnen();
    });
  }
  function korbKnoepfe() {
    document.addEventListener('click', function (ev) {
      var a = ev.target.closest('[data-aendern]');
      if (a) { Korb.change(a.getAttribute('data-aendern'), Math.max(0, parseInt(a.getAttribute('data-menge'), 10))).then(function () { zeichnen(false); }); return; }
      if (ev.target.closest('[data-korb-auf]')) { ev.preventDefault(); zeichnen(true); return; }
      if (ev.target.closest('[data-korb-zu]')) { schliessen(); return; }
      if (ev.target.closest('[data-nur-live]') && MM.vorschau) { ev.preventDefault(); toast('Preview: this opens in the live store.'); return; }
      if (ev.target.closest('[data-kasse]') && MM.vorschau) { ev.preventDefault(); toast('Checkout only opens once it’s live, Shopify turns it off in previews.'); }
    });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') schliessen(); });
    var cb = schublade && $('[data-express-zeile] input', schublade);
    if (cb) cb.addEventListener('change', function () {
      cb.disabled = true;
      Korb.get().then(function (c) {
        var ex = c.items.filter(istExpress)[0];
        if (cb.checked) { speicherSchreiben('mm-express-aus', false); return ex ? null : Korb.add([{ id: MM.express.id, quantity: 1 }]); }
        speicherSchreiben('mm-express-aus', true);
        return ex ? Korb.change(ex.key, 0) : null;
      }).then(function () { return zeichnen(false); }).then(function () { cb.disabled = false; }, function () { cb.disabled = false; });
    });
    zeichnen(false);
  }
  function toast(t) {
    var x = document.getElementById('toast'); if (!x) return;
    x.textContent = t; x.classList.add('zeigen');
    clearTimeout(toast.z); toast.z = setTimeout(function () { x.classList.remove('zeigen'); }, 3200);
  }

  /* ---------- Sticky-Kaufleiste ---------- */
  function sticky() {
    var s = document.getElementById('sticky'), k = kauf && $('.knopf[type="submit"]', kauf);
    if (!s || !k) return;
    function pruefen() {
      var r = k.getBoundingClientRect();
      s.classList.toggle('zeigen', r.bottom < 0 || r.top > window.innerHeight);
    }
    window.addEventListener('scroll', pruefen, { passive: true }); window.addEventListener('resize', pruefen); pruefen();
    var b = $('.knopf', s);
    if (b) b.addEventListener('click', function () {
      if (posten()) kaufen();
      else { kauf.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(function () { fehler(true, gewaehlteStufe() > 1 ? 'Please choose a size for each pair.' : 'Please choose your size.'); }, 450); }
    });
  }

  /* ---------- Fenster, Menue, Bewertungen ---------- */
  function rest() {
    $$('[data-fenster-auf]').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = document.getElementById(b.getAttribute('data-fenster-auf'));
        if (d && d.showModal) d.showModal(); else if (d) d.setAttribute('open', '');
      });
    });
    $$('dialog.fenster').forEach(function (d) {
      d.addEventListener('click', function (ev) { if (ev.target === d || ev.target.closest('[data-fenster-zu]')) d.close(); });
    });
    $$('[data-menue]').forEach(function (b) {
      b.addEventListener('click', function () { var m = document.getElementById('menue'); if (m) m.classList.toggle('offen'); });
    });
    $$('[data-mehr]').forEach(function (b) {
      b.addEventListener('click', function () {
        var ziel = document.getElementById(b.getAttribute('data-mehr'));
        if (ziel) $$('.bew[hidden]', ziel).slice(0, 8).forEach(function (x) { x.hidden = false; });
        if (!ziel || !$('.bew[hidden]', ziel)) b.hidden = true;
      });
    });
    $$('[data-zum-angebot]').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        if (!kauf) return; ev.preventDefault(); kauf.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  function videos() {
    var vs = $$('.aktion video'); if (!vs.length) return;
    vs.forEach(function (v) { v.muted = true; v.controls = false; });
    if (!('IntersectionObserver' in window)) { vs.forEach(function (v) { v.controls = true; }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () { v.controls = true; }); } else v.pause();
      });
    }, { threshold: 0.35 });
    vs.forEach(function (v) { io.observe(v); });
  }

  if (MM.timer) timer();
  galerie(); kaufkasten(); korbKnoepfe(); sticky(); rest(); videos(); aktualisieren();
})();
