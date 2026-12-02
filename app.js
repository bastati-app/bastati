/* Dokkani app: builder mode and catalog (view) mode. Depends on core.js (DokkaniCore). */
(function () {
  'use strict';
  var Core = window.DokkaniCore;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function getHashData() {
    var m = /[#&]c=([A-Za-z0-9\-_]+)/.exec(location.hash || '');
    return m ? m[1] : null;
  }


  /* ---------------- Language ---------------- */

  var STR = {
    ar: {
      title: 'بسطتي — كتالوج واتساب في دقيقة', toggle: 'English',
      brand: 'بسطتي',
      tagline: 'اعمل كتالوج منتجاتك وخد رابط واحد تشاركه على واتساب — مجاناً، من غير تسجيل ولا موقع.',
      shopInfo: 'بيانات المحل', shopName: 'اسم المحل', shopNamePh: 'مثال: حلويات أم كريم',
      wa: 'رقم الواتساب اللي هيوصلك عليه الطلب (بالكود الدولي)', currency: 'العملة', color: 'لون الكتالوج',
      products: 'المنتجات', pName: 'اسم المنتج', pNamePh: 'مثال: كنافة بالمانجو', pPrice: 'السعر',
      pDesc: 'وصف (اختياري)', pDescPh: 'كيلو، طازة يومياً', pEmoji: 'إيموجي (اختياري)',
      addProduct: '+ ضيف المنتج', generate: 'اطلع رابط الكتالوج',
      linkLabel: 'الرابط بتاعك — ابعته لأي حد على واتساب أو حطه في البايو',
      copy: 'انسخ الرابط', copied: 'اتنسخ ✓', copyManual: 'انسخ يدوياً', preview: 'معاينة',
      linkHint: 'الرابط فيه كل بيانات الكتالوج — مش محتاج سيرفر ولا حساب. لو ضفت منتج جديد، اعمل رابط جديد وشاركه تاني.',
      del: 'حذف', maxReached: 'وصلت للحد الأقصى', linkLen: 'طول الرابط: ', chars: ' حرف',
      viewerSub: 'كتالوج المنتجات — اطلب عبر واتساب', items: ' منتج — ', send: 'أرسل الطلب واتساب',
      madeWith: 'اتعمل بـ بسطتي', less: 'أقل', more: 'أكثر', badLink: 'الرابط ده مش شغال: ',
      tooLong: 'الرابط طويل جداً، قلّل عدد المنتجات أو طول الأوصاف'
    },
    en: {
      title: 'Bastati — a WhatsApp catalog in one minute', toggle: 'العربية',
      brand: 'Bastati',
      tagline: 'Build a catalog of your products and get one link to share on WhatsApp. Free, no sign-up, no website.',
      shopInfo: 'Shop details', shopName: 'Shop name', shopNamePh: 'e.g. Om Karim Sweets',
      wa: 'WhatsApp number that will receive orders (with country code)', currency: 'Currency', color: 'Catalog color',
      products: 'Products', pName: 'Product name', pNamePh: 'e.g. Mango kunafa', pPrice: 'Price',
      pDesc: 'Description (optional)', pDescPh: '1 kg, fresh daily', pEmoji: 'Emoji (optional)',
      addProduct: '+ Add product', generate: 'Get catalog link',
      linkLabel: 'Your link. Send it to anyone on WhatsApp or put it in your bio',
      copy: 'Copy link', copied: 'Copied ✓', copyManual: 'Copy manually', preview: 'Preview',
      linkHint: 'The link holds all your catalog data. No server, no account. If you add a product, make a new link and share it again.',
      del: 'Delete', maxReached: 'Maximum reached', linkLen: 'Link length: ', chars: ' characters',
      viewerSub: 'Product catalog. Order on WhatsApp', items: ' items — ', send: 'Send order on WhatsApp',
      madeWith: 'Made with Bastati', less: 'Less', more: 'More', badLink: 'This link does not work: ',
      tooLong: 'Link is too long. Use fewer products or shorter descriptions.'
    }
  };

  function detectLang() {
    var m = /[#&]l=(ar|en)\b/.exec(location.hash || '');
    if (m) return m[1];
    try { var s = localStorage.getItem('bastati-lang'); if (s === 'ar' || s === 'en') return s; } catch (e) { /* ignore */ }
    var langs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || 'ar'];
    for (var i = 0; i < langs.length; i++) if (/^ar/i.test(langs[i])) return 'ar';
    return 'en';
  }

  var lang = detectLang();
  function T(k) { return STR[lang][k]; }

  function applyStatic() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.getElementById('lang-toggle').textContent = T('toggle');
    if (!getHashData()) document.title = T('title');
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = T(nodes[i].getAttribute('data-i18n'));
    var phs = document.querySelectorAll('[data-i18n-ph]');
    for (var j = 0; j < phs.length; j++) phs[j].placeholder = T(phs[j].getAttribute('data-i18n-ph'));
    var logo = document.querySelector('.logo');
    if (logo) logo.alt = T('brand');
  }

  var onLangChange = function () {};
  function setLang(l) {
    lang = l;
    try { localStorage.setItem('bastati-lang', l); } catch (e) { /* ignore */ }
    applyStatic();
    onLangChange();
  }

  /* ---------------- Viewer mode ---------------- */

  var viewerCart = {};

  function renderViewer(data) {
    document.title = data.shopName;
    var root = document.getElementById('app');
    root.innerHTML = '';
    document.documentElement.style.setProperty('--brand', data.theme);

    var header = el('header', 'viewer-header');
    var awning = el('div', 'mini-awning');
    for (var i = 0; i < 5; i++) awning.appendChild(el('span'));
    header.appendChild(awning);
    header.appendChild(el('h1', null, data.shopName));
    header.appendChild(el('p', 'viewer-sub', T('viewerSub')));
    root.appendChild(header);

    var grid = el('div', 'grid');
    var cart = viewerCart;

    function updateCartBar() {
      var count = 0;
      Object.keys(cart).forEach(function (k) { count += cart[k]; });
      var total = Core.cartTotal(cart, data.products);
      var bar = document.getElementById('cart-bar');
      if (count === 0) { bar.hidden = true; return; }
      bar.hidden = false;
      document.getElementById('cart-summary').textContent =
        count + T('items') + Core.formatPrice(total, data.currency, lang);
    }

    data.products.forEach(function (p, idx) {
      var card = el('div', 'card');
      var emoji = el('div', 'card-emoji', p.emoji || '📦');
      card.appendChild(emoji);
      var body = el('div', 'card-body');
      var h2 = el('h2', null, p.name); h2.setAttribute('dir', 'auto'); body.appendChild(h2);
      if (p.desc) { var dd = el('p', 'desc', p.desc); dd.setAttribute('dir', 'auto'); body.appendChild(dd); }
      body.appendChild(el('div', 'price', Core.formatPrice(p.price, data.currency, lang)));
      card.appendChild(body);

      var controls = el('div', 'qty');
      var minus = el('button', 'qty-btn', '−');
      var qtyEl = el('span', 'qty-num', String(cart[idx] || 0));
      var plus = el('button', 'qty-btn', '+');
      minus.setAttribute('aria-label', T('less'));
      plus.setAttribute('aria-label', T('more'));
      plus.addEventListener('click', function () {
        cart[idx] = (cart[idx] || 0) + 1;
        qtyEl.textContent = String(cart[idx]);
        updateCartBar();
      });
      minus.addEventListener('click', function () {
        if (cart[idx] > 0) {
          cart[idx]--;
          qtyEl.textContent = String(cart[idx]);
          updateCartBar();
        }
      });
      controls.appendChild(minus);
      controls.appendChild(qtyEl);
      controls.appendChild(plus);
      card.appendChild(controls);
      grid.appendChild(card);
    });
    root.appendChild(grid);

    var bar = el('div', 'cart-bar');
    bar.id = 'cart-bar';
    bar.hidden = true;
    var summary = el('span', 'cart-summary', '');
    summary.id = 'cart-summary';
    bar.appendChild(summary);
    var sendBtn = el('button', 'order-btn', T('send'));
    sendBtn.addEventListener('click', function () {
      var msg = Core.buildOrderMessage(data.shopName, cart, data.products, data.currency, lang);
      window.open(Core.buildWhatsAppUrl(data.whatsapp, msg), '_blank');
    });
    bar.appendChild(sendBtn);
    root.appendChild(bar);

    var footer = el('footer', 'viewer-footer', T('madeWith'));
    root.appendChild(footer);
    updateCartBar();
  }

  /* ---------------- Builder mode ---------------- */

  var state = { products: [] };

  function loadDraft() {
    try {
      var raw = localStorage.getItem('dokkani-draft');
      if (raw) {
        var d = JSON.parse(raw);
        document.getElementById('shop-name').value = d.shopName || '';
        document.getElementById('whatsapp').value = d.whatsapp || '';
        document.getElementById('currency').value = d.currency || 'EGP';
        document.getElementById('theme').value = d.theme || '#0e7a5f';
        if (Array.isArray(d.products)) state.products = d.products;
      }
    } catch (e) { /* ignore corrupt draft */ }
  }

  function saveDraft() {
    var d = collect();
    try { localStorage.setItem('dokkani-draft', JSON.stringify(d)); } catch (e) { /* full */ }
  }

  function collect() {
    return {
      shopName: document.getElementById('shop-name').value,
      whatsapp: document.getElementById('whatsapp').value,
      currency: document.getElementById('currency').value,
      theme: document.getElementById('theme').value,
      products: state.products
    };
  }

  function renderProductRows() {
    var list = document.getElementById('products');
    list.innerHTML = '';
    document.getElementById('prod-count').textContent = state.products.length + ' / ' + Core.LIMITS.MAX_PRODUCTS;
    state.products.forEach(function (p, i) {
      var row = el('div', 'prod-row');
      row.appendChild(el('span', 'prod-label', (p.emoji || '📦') + ' ' + p.name + ' — ' + Core.formatPrice(p.price, document.getElementById('currency').value, lang)));
      var del = el('button', 'del-btn', T('del'));
      del.addEventListener('click', function () {
        state.products.splice(i, 1);
        renderProductRows();
        saveDraft();
      });
      row.appendChild(del);
      list.appendChild(row);
    });
  }

  function showErrors(errors) {
    var box = document.getElementById('errors');
    box.innerHTML = '';
    if (!errors.length) { box.hidden = true; return; }
    errors.forEach(function (e) { box.appendChild(el('div', 'err', e)); });
    box.hidden = false;
  }

  function generate() {
    var data = collect();
    var errors = Core.validateCatalog(Core.sanitizeCatalog(data), lang);
    showErrors(errors);
    if (errors.length) return;
    var url;
    try {
      url = Core.buildCatalogUrl(location.href, data);
    } catch (e) {
      showErrors([e.message === 'tooLongUrl' ? T('tooLong') : e.message]);
      return;
    }
    var out = document.getElementById('result');
    out.hidden = false;
    document.getElementById('link').value = url;
    document.getElementById('link-len').textContent = T('linkLen') + url.length + T('chars');
  }

  function renderBuilder() {
    var root = document.getElementById('builder');
    root.hidden = false;

    var currencySel = document.getElementById('currency');
    function fillCurrencies() {
      var prev = currencySel.value;
      currencySel.innerHTML = '';
    Object.keys(Core.CURRENCIES).forEach(function (code) {
      var opt = el('option', null, (lang === 'en' ? Core.CURRENCIES[code].labelEn + ' (' + Core.CURRENCIES[code].symbolEn + ')' : Core.CURRENCIES[code].label + ' (' + Core.CURRENCIES[code].symbol + ')'));
      opt.value = code;
      currencySel.appendChild(opt);
    });
      if (prev) currencySel.value = prev;
    }
    fillCurrencies();

    loadDraft();
    renderProductRows();

    document.getElementById('add-product').addEventListener('click', function () {
      var p = {
        name: document.getElementById('p-name').value,
        price: Number(document.getElementById('p-price').value),
        desc: document.getElementById('p-desc').value,
        emoji: document.getElementById('p-emoji').value
      };
      var errors = Core.validateCatalog(Core.sanitizeCatalog({
        shopName: 'x', whatsapp: '201000000000', currency: 'EGP',
        products: [p]
      }), lang).filter(function (e) { return e.indexOf(lang === 'en' ? 'Product 1' : 'المنتج 1') === 0; });
      if (state.products.length >= Core.LIMITS.MAX_PRODUCTS) errors.push(T('maxReached'));
      showErrors(errors);
      if (errors.length) return;
      state.products.push(Core.sanitizeCatalog({ shopName: 'x', whatsapp: '201000000000', currency: 'EGP', products: [p] }).products[0]);
      ['p-name', 'p-price', 'p-desc', 'p-emoji'].forEach(function (id) { document.getElementById(id).value = ''; });
      renderProductRows();
      saveDraft();
    });

    ['shop-name', 'whatsapp', 'currency', 'theme'].forEach(function (id) {
      document.getElementById(id).addEventListener('input', saveDraft);
    });

    document.getElementById('generate').addEventListener('click', generate);

    document.getElementById('copy').addEventListener('click', function () {
      var link = document.getElementById('link');
      link.select();
      var done = function (ok) {
        document.getElementById('copy').textContent = ok ? T('copied') : T('copyManual');
        setTimeout(function () { document.getElementById('copy').textContent = T('copy'); }, 1500);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link.value).then(function () { done(true); }, function () { document.execCommand('copy'); done(true); });
      } else {
        document.execCommand('copy');
        done(true);
      }
    });

    document.getElementById('preview').addEventListener('click', function () {
      generate();
      var link = document.getElementById('link').value;
      if (link) window.open(link, '_blank');
    });
  }

  /* ---------------- Boot ---------------- */

  var encoded = getHashData();
  document.getElementById('lang-toggle').addEventListener('click', function () {
    setLang(lang === 'ar' ? 'en' : 'ar');
  });
  applyStatic();
  if (encoded) {
    var decoded = null;
    try {
      decoded = Core.decodeCatalog(encoded);
    } catch (e) {
      var root = document.getElementById('app');
      root.innerHTML = '';
      root.appendChild(el('div', 'err fatal', T('badLink') + e.message));
    }
    if (decoded) {
      renderViewer(decoded);
      onLangChange = function () { renderViewer(decoded); };
    }
  } else {
    renderBuilder();
    onLangChange = function () {
      var cur = document.getElementById('currency');
      cur.innerHTML = '';
      Object.keys(Core.CURRENCIES).forEach(function (code) {
        var o = el('option', null, lang === 'en' ? Core.CURRENCIES[code].labelEn + ' (' + Core.CURRENCIES[code].symbolEn + ')' : Core.CURRENCIES[code].label + ' (' + Core.CURRENCIES[code].symbol + ')');
        o.value = code; cur.appendChild(o);
      });
      loadDraft();
      renderProductRows();
      showErrors([]);
      var l = document.getElementById('link-len');
      if (document.getElementById('link').value) l.textContent = T('linkLen') + document.getElementById('link').value.length + T('chars');
    };
  }
})();
