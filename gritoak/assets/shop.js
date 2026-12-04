
(function () {
  'use strict';
  var el = document.getElementById('mm-daten');
  var MM = {};
  try { MM = JSON.parse(el ? el.textContent : '{}') || {}; } catch (e) { MM = {}; }
  var el2 = document.getElementById('mm-produkt');
  if (el2) { try { var z = JSON.parse(el2.textContent); for (var k in z) MM[k] = z[k]; } catch (e) {  } }
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var GF = (function () {
    var m = String(MM.geld_muster || '$1,234.56'), z = m.match(/\d[\d.,\s ']*\d/), f = { vor: '$', nach: '', dez: '.', taus: ',' };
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
  function fremd() { return !!(MM.waehrung && MM.basis_waehrung && MM.waehrung !== MM.basis_waehrung); }
  function umrechnung() { var k = window.Shopify && window.Shopify.currency && parseFloat(window.Shopify.currency.rate); return k > 0 ? k : 1; }
  function stufenPreis(p, n, r) {
    if (fremd() && r > 0 && MM.fest && MM.fest[String(n)] > 0) return p * n - Math.round(MM.fest[String(n)] * umrechnung());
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
  function modellInfo(name) {
    var x = null;
    (MM.modelle || []).forEach(function (m) { if (!x && String(m.name) === String(name)) x = m; });
    return x || {};
  }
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
  function galerieModell(name, springen) {
    var info = modellInfo(name);
    var li = $('.galerie__band li[data-modell-bild]') || $('.galerie__band li:first-child');
    var img = li && $('img', li);
    if (img && info.gross) {
      if (img.getAttribute('srcset')) img.removeAttribute('srcset');
      if (img.getAttribute('src') !== info.gross) img.setAttribute('src', info.gross);
      img.setAttribute('alt', (info.alt || name));
    }
    var band = li && li.parentNode;
    if (springen && band) {
      var ziel = Array.prototype.indexOf.call(band.children, li) * band.clientWidth;
      if (Math.abs(band.scrollLeft - ziel) > 1) band.scrollTo({ left: ziel, behavior: 'smooth' });
    }
  }
  var kauf = document.getElementById('kauf');
  function gewaehlteStufe() {
    var r = kauf && $('input[name="stufe"]:checked', kauf);
    return r ? parseInt(r.value, 10) : 1;
  }
  function gewaehltesModell() {
    var r = kauf && $('input[name="modell"]:checked', kauf);
    if (r) return r.value;
    return ((MM.varianten || [])[0] || {}).modell || '';
  }
  function variante(modell) {
    var v = null;
    (MM.varianten || []).forEach(function (x) { if (!v && String(x.modell) === String(modell)) v = x; });
    return v;
  }
  function gewaehlteId() {
    var v = variante(gewaehltesModell());
    return v ? String(v.id) : '';
  }
  function aktualisieren() {
    if (!kauf) return;
    var n = gewaehlteStufe();
    kauf.classList.toggle('mehrere', n > 1);
    var basis = preisVon(gewaehlteId() || ((MM.varianten || [])[0] || {}).id);
    $$('.stufe', kauf).forEach(function (s) {
      var m = parseInt(s.getAttribute('data-n'), 10);
      s.classList.toggle('an', m === n);
      var t = stufenPreis(basis, m, stufe(m));
      var b = $('[data-stufe-preis]', s); if (b) b.textContent = geld(t);
      var st = $('[data-stufe-streich]', s); if (st) st.textContent = geld(basis * m);
      var je = $('[data-stufe-je]', s); if (je) je.textContent = geld(Math.round(t / m)) + ' / kit';
      var sp = $('[data-stufe-spar]', s); if (sp) sp.textContent = 'Save ' + geld(basis * m - t).replace(/[.,]00(?=\D*$)/, '');
    });
    var t = stufenPreis(basis, n, stufe(n));
    $$('[data-knopf-preis]').forEach(function (k) { k.textContent = geld(t); });
    var e = $('[data-preis-eins]'); if (e) e.textContent = geld(basis);
    var es = $('[data-streich-eins]'); if (es) es.textContent = geld(streichPreis(basis));
    var sn = $('[data-sticky-name]');
    if (sn) sn.textContent = n + (n > 1 ? ' Kits' : ' Kit');
  }
  function fehler(zeigen, text) {
    var f = kauf && $('.modelle__fehler', kauf);
    if (!f) return;
    f.hidden = !zeigen; if (text) f.textContent = text;
  }
  function autoBild(sel) {
    var b = sel.parentNode && $('img', sel.parentNode), info = modellInfo(sel.value);
    if (b && info.kachel) b.setAttribute('src', info.kachel);
  }
  function posten() {
    var n = gewaehlteStufe();
    var ids = [];
    if (n <= 1) {
      var v1 = variante(gewaehltesModell());
      if (!v1 || v1.verfuegbar === false) return null;
      ids.push(String(v1.id));
    } else {
      var s = kauf && $('.stufe[data-n="' + n + '"]', kauf), ok = true;
      var v1b = variante(gewaehltesModell());  
      if (!v1b || v1b.verfuegbar === false) ok = false; else for (var k = 0; k < n; k++) ids.push(String(v1b.id));
      if (!ok || !ids.length) return null;
    }
    var menge = {};
    ids.forEach(function (id) { menge[id] = (menge[id] || 0) + 1; });
    return Object.keys(menge).map(function (id) { return { id: parseInt(id, 10), quantity: menge[id] }; });
  }
  function modellWaehlen(name, springen) {
    var r = kauf && $$('input[name="modell"]', kauf).filter(function (x) { return x.value === name; })[0];
    if (r && !r.checked) r.checked = true;
    var nm = kauf && $('[data-modell-name]', kauf); if (nm) nm.textContent = name;
    $$('select[data-auto-modell]', kauf).forEach(function (s) {
      if (s.getAttribute('data-hand') === '1') return;
      s.value = name; autoBild(s);
    });
    galerieModell(name, springen);
    fehler(false); aktualisieren(); idSetzen();
  }
  function kaufkasten() {
    if (!kauf) return;
    $$('input[name="stufe"]', kauf).forEach(function (r) { r.addEventListener('change', function () { aktualisieren(); fehler(false); idSetzen(); }); });
    $$('input[name="modell"]', kauf).forEach(function (r) {
      r.addEventListener('change', function () { modellWaehlen(r.value, true); });
    });
    $$('select[data-auto-modell]', kauf).forEach(function (s) {
      s.addEventListener('change', function () { s.setAttribute('data-hand', '1'); autoBild(s); galerieModell(s.value, false); fehler(false); });
      s.addEventListener('click', function (ev) { ev.stopPropagation(); });
    });
    var form = $('form', kauf);
    if (form) form.addEventListener('submit', function (ev) { ev.preventDefault(); kaufen(); });
    var m = /[?&]model=([^&#]+)/.exec(window.location.search);
    if (m) {
      var slug = decodeURIComponent(m[1]);
      (MM.modelle || []).forEach(function (x) { if (x.slug === slug) modellWaehlen(x.name, true); });  
    }
    aktualisieren();
  }
  function idSetzen() {
    var f = kauf && $('input[name="id"]', kauf); if (f) f.value = gewaehlteId();
    var q = kauf && $('input[name="quantity"]', kauf); if (q) q.value = 1;
  }
  function kaufen() {
    var p = posten();
    if (!p) { fehler(true, 'This kit is sold out right now.'); return; }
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
  function speicherLesen(k) { try { return JSON.parse(window.sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function speicherSchreiben(k, v) { try { window.sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {  } }
  function expressAbgewaehlt() { return speicherLesen('gl-schutz-aus') === true; }
  function istExpress(i) { return MM.express && (String(i.product_id) === String(MM.express.produkt) || String(i.variant_id) === String(MM.express.id)); }
  var lokal = {
    liste: speicherLesen('gl-korb') || [],
    get: function () {
      var p = MM.preis || 0, autos = 0, items = [], summe = 0;
      this.liste.forEach(function (x) {
        var ex = MM.express && String(x.variant_id) === String(MM.express.id);
        var preis = ex ? MM.express.preis : preisVon(x.variant_id);
        if (!ex) autos += x.quantity;
        items.push({ key: String(x.variant_id), variant_id: x.variant_id, product_id: ex ? MM.express.produkt : 0, quantity: x.quantity,
          product_title: ex ? MM.express.titel : MM.titel, variant_title: ex ? '' : nameVon(x.variant_id), original_line_price: preis * x.quantity,
          final_line_price: preis * x.quantity, image: (!ex && modellInfo(nameVon(x.variant_id)).kachel) || MM.bild });
        summe += preis * x.quantity;
      });
      var rabatt = autos >= 3 ? 3 * p - stufenPreis(p, 3, stufe(3)) : (autos === 2 ? 2 * p - stufenPreis(p, 2, stufe(2)) : 0);
      if (rabatt > 0) {
        var ware = summe - items.filter(function (i) { return String(i.variant_id) === String((MM.express || {}).id); }).reduce(function (a, i) { return a + i.original_line_price; }, 0);
        var rest = rabatt, zeilen = items.filter(function (i) { return String(i.variant_id) !== String((MM.express || {}).id); });
        zeilen.forEach(function (i, k) { var a = k === zeilen.length - 1 ? rest : Math.round(rabatt * i.original_line_price / ware); rest -= a; i.final_line_price = i.original_line_price - a; });
      }
      return Promise.resolve({ items: items, total_discount: rabatt, total_price: summe - rabatt, rabatt_titel: 'Bundle & Save' });
    },
    add: function (posten) {
      var l = this.liste;
      posten.forEach(function (p) {
        var x = l.filter(function (y) { return String(y.variant_id) === String(p.id); })[0];
        var ex = MM.express && String(p.id) === String(MM.express.id);
        if (x) { if (!ex) x.quantity += p.quantity; } else l.push({ variant_id: p.id, quantity: ex ? 1 : p.quantity });
      });
      speicherSchreiben('gl-korb', l);
      return Promise.resolve();
    },
    change: function (key, menge) {
      this.liste = this.liste.filter(function (y) { if (String(y.variant_id) === String(key)) y.quantity = menge; return y.quantity > 0; });
      speicherSchreiben('gl-korb', this.liste);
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
      var autos = 0, ex = null;
      c.items.forEach(function (i) { if (istExpress(i)) ex = i; else autos += i.quantity; });
      if (ex && autos === 0) return Korb.change(ex.key, 0).then(function () { return zeichnen(auf); });
      $$('[data-korb-zahl]').forEach(function (z) { z.textContent = autos; z.hidden = autos < 1; });
      if (!schublade) return;
      var liste = $('[data-korb-liste]', schublade), html = '';
      c.items.forEach(function (i) {
        if (istExpress(i)) return;
        var bild = i.image ? '<img src="' + esc(i.image) + '" alt="" width="72" height="72" loading="lazy">' : '';
        var alt = i.original_line_price;
        html += '<div class="posten">' + bild + '<div class="posten__text"><b>' + esc(i.product_title) + '</b>' +
          (i.variant_title && i.variant_title !== 'Default Title' ? '<small>' + esc(i.variant_title) + '</small>' : '') +
          '<div class="menge"><button type="button" data-aendern="' + esc(i.key) + '" data-menge="' + (i.quantity - 1) + '" aria-label="One less">−</button><span>' + i.quantity +
          '</span><button type="button" data-aendern="' + esc(i.key) + '" data-menge="' + (i.quantity + 1) + '" aria-label="One more">+</button></div></div>' +
          '<div class="posten__preis">' + (i.final_line_price < alt ? '<s>' + geld(alt) + '</s><b>' + geld(i.final_line_price) + '</b>' : geld(alt)) + '</div></div>';
      });
      liste.innerHTML = autos ? html : '<p class="korb__leer">Your cart is empty.</p>';
      var balken = $('[data-korb-balken]', schublade);
      if (balken) {
        balken.hidden = autos < 1;
        $('span', balken).textContent = autos >= 2 ? 'You get free shipping.' : 'Add 1 more kit for free shipping.';
        $('i b', balken).style.width = (autos >= 2 ? 100 : 50) + '%';
      }
      var exZeile = $('[data-express-zeile]', schublade);
      if (exZeile) { exZeile.hidden = !MM.express || autos < 1; var cb = $('input', exZeile); if (cb) cb.checked = !!ex; }
      var unten = $('[data-korb-unten]', schublade); if (unten) unten.hidden = autos < 1;
      var l6 = $('[data-korb-l6]', schublade); if (l6) l6.hidden = autos < 1;
      var zw = 0, exPreis = 0; c.items.forEach(function (i) { if (istExpress(i)) exPreis += i.original_line_price; else zw += i.original_line_price; });
      var exs = $('[data-korb-express-summe]', schublade);
      if (exs) { exs.hidden = !exPreis; $('span:last-child', exs).textContent = '+' + geld(exPreis); }
      var rab = c.total_discount || 0;
      var titel = c.rabatt_titel || '';
      if (!titel) c.items.forEach(function (i) { (i.line_level_discount_allocations || []).forEach(function (a) { if (a.discount_application && a.discount_application.title) titel = a.discount_application.title; }); });
      var z = $('[data-korb-zwischen]', schublade); if (z) z.textContent = geld(zw);
      var rz = $('[data-korb-rabatt-zeile]', schublade);
      if (rz) { rz.hidden = rab <= 0; $('span', rz).textContent = titel || 'Bundle & Save'; $('b', rz).textContent = '−' + geld(rab); }
      var sp = $('[data-korb-spar]', schublade);
      if (sp) { sp.hidden = rab <= 0; $('b', sp).textContent = geld(rab); }
      var s = $('[data-korb-summe]', schublade); if (s) s.innerHTML = (rab > 0 ? '<s>' + geld(c.total_price + rab) + '</s>' : '') + geld(c.total_price);
      var zwz = $('[data-korb-zwischen]', schublade); if (zwz && zwz.parentNode) zwz.parentNode.hidden = rab > 0;
      var rzz = $('[data-korb-rabatt-zeile]', schublade); if (rzz && rab > 0) rzz.hidden = true;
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
        if (cb.checked) { speicherSchreiben('gl-schutz-aus', false); return ex ? null : Korb.add([{ id: MM.express.id, quantity: 1 }]); }
        speicherSchreiben('gl-schutz-aus', true);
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
  function sticky() {
    var s = document.getElementById('sticky'), k = kauf && $('.knopf[type="submit"]', kauf);
    if (!s || !k) return;
    var anker = $('.held .knopf') || $('.produkt .preis'), wurzel = document.documentElement, hoehe = 0;
    var zone = kauf.closest('.info') || kauf, zoneEnde = $('form', kauf) || k;
    var ziele = $$('main a, main button, main select, main input, main label, main summary').filter(function (x) { return !s.contains(x) && !x.closest('[data-musik-knopf]'); });
    function frei(oben, unten) {
      for (var i = 0; i < ziele.length; i++) {
        var q = ziele[i].getBoundingClientRect();
        if (q.width && q.height && q.top < unten && q.bottom > oben && q.left < 62 && q.right > 4) return false;
      }
      return true;
    }
    function pruefen() {
      var r = k.getBoundingClientRect(), a = anker && anker.getBoundingClientRect();
      var an = (!a || a.bottom < 0) && (r.bottom < 0 || r.top > window.innerHeight);
      s.classList.toggle('zeigen', an);
      var h = s.offsetHeight, kUnten = window.innerHeight - h - 4, kOben = kUnten - 42 - 16;
      var schwebt = an && h > 0 && (zoneEnde.getBoundingClientRect().bottom < kOben || zone.getBoundingClientRect().top > kUnten) && frei(kOben, kUnten);
      wurzel.classList.toggle('musik-schwebt', schwebt);
      if (schwebt && h !== hoehe) { hoehe = h; wurzel.style.setProperty('--sticky-h', h + 'px'); }
    }
    window.addEventListener('scroll', pruefen, { passive: true }); window.addEventListener('resize', pruefen); pruefen();
    var b = $('.knopf', s);
    if (b) b.addEventListener('click', function () {
      if (posten()) kaufen();
      else kauf.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  function rest() {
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
  function spaeter() {
    var el = $$('img[data-src], video[data-poster]'); if (!el.length) return;
    function los(x) {
      var s = x.getAttribute('data-src'), p = x.getAttribute('data-poster');
      if (s) { x.setAttribute('src', s); x.removeAttribute('data-src'); }
      if (p) { x.setAttribute('poster', p); x.removeAttribute('data-poster'); }
    }
    if (!('IntersectionObserver' in window)) { el.forEach(los); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { los(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '300px 460px' });
    el.forEach(function (x) { io.observe(x); });
  }
  function videos() {
    var vs = $$('.aktion video, .galerie__band video, .so-gehts__video video'); if (!vs.length) return;
    vs.forEach(function (v) { v.muted = true; v.controls = false; v.removeAttribute('controls'); v.disableRemotePlayback = true; v.setAttribute('x-webkit-airplay', 'deny'); });
    var sicht = [], wartet = false, ARTEN = ['touchstart', 'touchend', 'click', 'keydown'];
    function spiel(v) {
      if (v.webkitSupportsPresentationMode && !v.webkitSupportsPresentationMode('inline')) return;
      var p; try { p = v.play(); } catch (e) { p = null; }
      if (p && p.catch) p.catch(function (err) { if (err && err.name === 'NotAllowedError') nachTipp(); });
    }
    function nachTipp() {
      if (wartet) return; wartet = true;
      ARTEN.forEach(function (t) { document.addEventListener(t, los, { capture: true, passive: true }); });
    }
    function los() {
      wartet = false;
      ARTEN.forEach(function (t) { document.removeEventListener(t, los, { capture: true, passive: true }); });
      sicht.forEach(function (v) { if (v.paused) spiel(v); });
    }
    if (!('IntersectionObserver' in window)) { sicht = vs.slice(); vs.forEach(function (v) { spiel(v); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target, i = sicht.indexOf(v);
        if (e.isIntersecting) { if (i < 0) sicht.push(v); spiel(v); } else { if (i > -1) sicht.splice(i, 1); v.pause(); }
      });
    }, { threshold: 0.35 });
    vs.forEach(function (v) { io.observe(v); });
  }
  function lieferung() {
    $$('[data-lieferung]').forEach(function (el) {
      var mn = parseInt(el.getAttribute('data-min'), 10) || 0, mx = parseInt(el.getAttribute('data-max'), 10) || 0;
      if (mx < 1) return;
      function plus(n) { var d = new Date(); while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n--; } return d; }
      function f(d) { return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); }
      var z = $('[data-liefer-text]', el); if (z) z.textContent = f(plus(Math.max(1, mn))) + ' to ' + f(plus(mx));
      el.hidden = false;
    });
  }
  function musik() {
    var el = document.getElementById('musik'), ton = document.getElementById('musik-ton'), knoepfe = $$('[data-musik-knopf]');
    if (!el || !ton) return;
    var w = el.getAttribute('data-wechsel') || '';
    var src = (w && new Date() >= new Date(w + 'T00:00:00')) ? el.getAttribute('data-b') : el.getAttribute('data-a');
    if (!src) return;
    var anteil = parseInt(el.getAttribute('data-anteil'), 10) || 0, gruppe = null, stumm = false;
    try {
      var q = (location.search.match(/[?&]musik=(an|aus)/) || [])[1];
      if (q) localStorage.setItem('tr_musik', q);
      gruppe = localStorage.getItem('tr_musik');
      if (anteil >= 100 && !q) gruppe = 'an';
      if (gruppe !== 'an' && gruppe !== 'aus') gruppe = Math.random() * 100 < anteil ? 'an' : 'aus';
      localStorage.setItem('tr_musik', gruppe);
      stumm = localStorage.getItem('tr_musik_stumm') === '1';
    } catch (e) { gruppe = gruppe || (anteil >= 100 ? 'an' : 'aus'); }
    var liste = src.split('|').map(function (s) { return s.trim(); }).filter(Boolean), nr = 0, lied = '';
    function name(u) { return (u.split('/').pop().split('?')[0] || '').replace(/^tunnelrev-/, '').replace(/\.mp3$/, '').replace(/-leise$/, ''); }
    if (gruppe === 'an' && liste.length) {
      var schluessel = 'tr_musik_start_' + liste.length;
      try { nr = parseInt(localStorage.getItem(schluessel), 10); } catch (e) {}
      if (!(nr >= 0 && nr < liste.length)) { nr = Math.floor(Math.random() * liste.length); try { localStorage.setItem(schluessel, String(nr)); } catch (e) {} }
      lied = name(liste[nr]);
    }
    try {
      if (!MM.vorschau && !sessionStorage.getItem('tr_musik_merk')) {
        sessionStorage.setItem('tr_musik_merk', '1');
        var att = { Musik: gruppe }; if (lied) att.Lied = lied;
        fetch('/cart/update.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ attributes: att }) }).catch(function () {});
      }
    } catch (e) {}
    if (gruppe !== 'an' || !liste.length) return;
    var kopf = $('.kopf__knoepfe');
    if (kopf && knoepfe.length) {
      var kk = document.createElement('button');
      kk.type = 'button'; kk.className = 'ikon musik-kopf musik-knopf--aus'; kk.hidden = true;
      kk.setAttribute('data-musik-knopf', ''); kk.setAttribute('aria-label', 'Music on or off'); kk.setAttribute('aria-pressed', 'false');
      var zeichen = $('svg', knoepfe[0]); if (zeichen) kk.appendChild(zeichen.cloneNode(true));
      kopf.insertBefore(kk, kopf.firstChild);
      knoepfe.push(kk);
    }
    var STAND = 'tr_musik_stand', zuletzt = 0, sprung = 0, frisch = false, gespielt = false;
    function lesen() {
      try { var s = JSON.parse(sessionStorage.getItem(STAND) || 'null'); return (s && s.l === src && s.i >= 0 && s.i < liste.length && s.t >= 0) ? s : null; }
      catch (e) { return null; }
    }
    function merken(sofort) {
      var jetzt = Date.now();
      if (!sofort && jetzt - zuletzt < 1000) return;
      zuletzt = jetzt;
      try { sessionStorage.setItem(STAND, JSON.stringify({ l: src, i: nr, t: Math.round((ton.currentTime || 0) * 10) / 10 })); } catch (e) {}
    }
    function setzen(i, t) { nr = i; sprung = t > 0.5 ? t : 0; ton.src = liste[nr] + (sprung ? '#t=' + sprung : ''); }
    ton.addEventListener('loadedmetadata', function () {
      if (sprung && Math.abs((ton.currentTime || 0) - sprung) > 1 && sprung < (ton.duration || 1e9) - 1) { try { ton.currentTime = sprung; } catch (e) {} }
      sprung = 0;
    });
    var s0 = lesen();
    if (s0) setzen(s0.i, s0.t); else setzen(nr, 0);
    ton.loop = liste.length === 1;
    var ziel = Math.min(1, Math.max(0.05, (parseInt(el.getAttribute('data-laut'), 10) || 100) / 100)), regelbar = false, blende = 0;
    try { ton.volume = 0.5; regelbar = Math.abs(ton.volume - 0.5) < 0.01; ton.volume = regelbar ? 0 : 1; } catch (e) {}
    function einblenden() {
      if (!regelbar) return;
      var t0 = 0;
      cancelAnimationFrame(blende);
      function schritt(t) {
        if (!t0) t0 = t;
        var x = Math.min(1, (t - t0) / 2500);
        ton.volume = ziel * x * x;
        if (x < 1 && !ton.paused) blende = requestAnimationFrame(schritt);
      }
      blende = requestAnimationFrame(schritt);
    }
    ton.addEventListener('playing', function () { gespielt = true; if (frisch) { frisch = false; einblenden(); } });
    ton.addEventListener('ended', function () { setzen((nr + 1) % liste.length, 0); merken(true); spielen(); });
    ton.addEventListener('timeupdate', function () { merken(false); });
    ton.addEventListener('pause', function () { merken(true); });
    window.addEventListener('pagehide', function () { merken(true); });
    var arten = ['pointerdown', 'mousedown', 'touchstart', 'pointerup', 'touchend', 'click', 'keydown'];
    function zeigen() {
      var aus = ton.paused;
      knoepfe.forEach(function (k) { k.classList.toggle('musik-knopf--aus', aus); k.setAttribute('aria-pressed', aus ? 'false' : 'true'); });
    }
    function aufKnopf(ev) { return !!(ev && knoepfe.some(function (k) { return k.contains(ev.target); })); }
    function fertig() { arten.forEach(function (t) { document.removeEventListener(t, starten, true); }); }
    function lauschen() { arten.forEach(function (t) { document.addEventListener(t, starten, true); }); }
    function spielen(dann) {
      if (ton.paused) { frisch = true; if (regelbar) ton.volume = 0; }
      var p = ton.play(); if (p && p.then) p.then(dann || function () {}).catch(function () {}); else if (dann) dann();
    }
    function starten(ev) { if (stumm || aufKnopf(ev)) return; spielen(fertig); }
    function abgleichen() {
      var s = lesen();
      if (!s) return;
      if (s.i !== nr) setzen(s.i, s.t);
      else if (Math.abs((ton.currentTime || 0) - s.t) > 1.5) { try { ton.currentTime = s.t; } catch (e) { setzen(s.i, s.t); } }
    }
    lauschen();
    if (!stumm) spielen(fertig);  
    ton.addEventListener('play', zeigen); ton.addEventListener('pause', zeigen);
    knoepfe.forEach(function (k) {
      k.hidden = false;
      k.addEventListener('click', function (ev) {
        ev.preventDefault();
        stumm = !ton.paused;
        try { localStorage.setItem('tr_musik_stumm', stumm ? '1' : '0'); } catch (e) {}
        if (stumm) ton.pause(); else spielen(fertig);
      });
    });
    zeigen();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { ton.pause(); return; }
      abgleichen();
      if (!stumm && gespielt) spielen();
    });
    window.addEventListener('pageshow', function (ev) {
      if (!ev.persisted) return;
      abgleichen();
      if (!stumm) { lauschen(); spielen(fertig); }
    });
  }
  function l6Fenster() {
    var f = document.getElementById('l6-fenster');
    if (!f || typeof f.showModal !== 'function') return;
    var ZIEL = /\/pages\/lucky-6(?:\/(?:index\.html)?)?$/, ausloeser = null, eintrag = 0, weg = 0, nachholen = false, grund = false,
      y = null, letzter = null, offenSeit = 0;
    function istL6(a) {
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return false;
      try { var u = new URL(a.href, location.href); return u.origin === location.origin && ZIEL.test(u.pathname); } catch (e) { return false; }
    }
    function aussen(ev) { var r = f.getBoundingClientRect(); return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom; }
    function eigenesZurueck() { return weg && Date.now() - weg < 1500; }
    function zurueckHalten() {
      if (y === null) return;
      var yy = y, a = letzter; y = null; letzter = null;
      var hin = function () {
        try { window.scrollTo({ top: yy, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, yy); }
        if (a && !f.open && document.contains(a) && document.activeElement !== a && a.getClientRects().length) { try { a.focus({ preventScroll: true }); } catch (e) {} }
      };
      hin(); requestAnimationFrame(hin); setTimeout(hin, 0);
    }
    function eintragen() {
      if (eigenesZurueck()) { nachholen = true; return; }  
      try { eintrag = Date.now(); history.pushState({ l6: eintrag }, ''); } catch (e) { eintrag = 0; }
    }
    function auf(a) {
      ausloeser = a; letzter = a; y = window.scrollY; offenSeit = Date.now();
      var sb = window.innerWidth - document.documentElement.clientWidth;  
      document.body.style.setProperty('--l6-rand', (sb > 0 ? sb : 0) + 'px');
      document.body.classList.add('l6-auf');
      f.showModal();
      f.scrollTop = 0;
    }
    document.addEventListener('pointerdown', function (ev) { grund = !!(f.open && ev.target === f && aussen(ev)); }, true);
    document.addEventListener('click', function (ev) {
      if (f.open) {
        if (ev.target.closest && ev.target.closest('[data-l6-zu]')) f.close();
        else if (ev.target === f && grund && aussen(ev) && Date.now() - offenSeit > 500) f.close();  
        grund = false;
        return;
      }
      if (ev.defaultPrevented || ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
      var a = ev.target.closest && ev.target.closest('a[href]');
      if (!istL6(a)) return;
      ev.preventDefault();
      auf(a);
      eintragen();
    });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && f.open) ev.stopPropagation(); }, true);
    f.addEventListener('close', function () {
      if (f.open) return;  
      document.body.classList.remove('l6-auf');
      nachholen = false;
      var s = history.state;
      if (eintrag && s && s.l6 === eintrag) { weg = Date.now(); history.back(); }  
      else if (eintrag) { y = null; letzter = null; }  
      eintrag = 0;
      var a = ausloeser; ausloeser = null;
      if (a && document.contains(a) && a.getClientRects().length) { try { a.focus({ preventScroll: true }); } catch (e) {} }
    });
    window.addEventListener('popstate', function () {
      var eigen = eigenesZurueck(); weg = 0;
      if (eigen) { zurueckHalten(); if (nachholen) { nachholen = false; if (f.open) eintragen(); } return; }
      if (f.open) { eintrag = 0; f.close(); zurueckHalten(); return; }  
      var s = history.state;
      if (s && s.l6) { auf(null); eintrag = s.l6; }  
    });
    if (history.state && history.state.l6) { try { history.replaceState(null, ''); } catch (e) {} }  
  }
  if (MM.timer) timer();
  lieferung(); galerie(); kaufkasten(); korbKnoepfe(); sticky(); rest(); videos(); spaeter(); aktualisieren(); idSetzen(); musik(); l6Fenster();
})();
