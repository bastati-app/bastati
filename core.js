/* Dokkani core: pure logic shared between browser (app.js) and tests (node). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DokkaniCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CURRENCIES = {
    EGP: { symbol: 'ج.م', label: 'جنيه مصري', symbolEn: 'EGP', labelEn: 'Egyptian pound' },
    SAR: { symbol: 'ر.س', label: 'ريال سعودي', symbolEn: 'SAR', labelEn: 'Saudi riyal' },
    AED: { symbol: 'د.إ', label: 'درهم إماراتي', symbolEn: 'AED', labelEn: 'UAE dirham' },
    KWD: { symbol: 'د.ك', label: 'دينار كويتي', symbolEn: 'KWD', labelEn: 'Kuwaiti dinar' },
    QAR: { symbol: 'ر.ق', label: 'ريال قطري', symbolEn: 'QAR', labelEn: 'Qatari riyal' },
    USD: { symbol: '$', label: 'دولار أمريكي', symbolEn: 'USD', labelEn: 'US dollar' }
  };

  var LIMITS = {
    SHOP_NAME: 60,
    PRODUCT_NAME: 80,
    PRODUCT_DESC: 200,
    MAX_PRODUCTS: 30,
    MAX_URL_LENGTH: 7000
  };

  var DATA_VERSION = 1;

  function normalizePhone(input) {
    if (typeof input !== 'string') return '';
    var digits = input.replace(/[^\d]/g, '');
    if (digits.indexOf('00') === 0) digits = digits.slice(2);
    // Egyptian local mobile: 01XXXXXXXXX -> 201XXXXXXXXX
    if (/^01\d{9}$/.test(digits)) digits = '2' + digits;
    return digits;
  }

  function isValidPhone(digits) {
    return /^\d{8,15}$/.test(digits);
  }

  function validateCatalog(data, lang) {
    var en = lang === 'en';
    var errors = [];
    if (!data || typeof data !== 'object') {
      return [en ? 'Invalid data' : 'بيانات غير صالحة'];
    }
    if (!data.shopName || !String(data.shopName).trim()) errors.push(en ? 'Shop name is required' : 'اسم المحل مطلوب');
    else if (String(data.shopName).trim().length > LIMITS.SHOP_NAME) errors.push(en ? 'Shop name is too long' : 'اسم المحل طويل جداً');
    var phone = normalizePhone(data.whatsapp || '');
    if (!isValidPhone(phone)) errors.push(en ? 'Invalid WhatsApp number' : 'رقم الواتساب غير صالح');
    if (!CURRENCIES[data.currency]) errors.push(en ? 'Unsupported currency' : 'عملة غير مدعومة');
    var products = Array.isArray(data.products) ? data.products : [];
    if (products.length === 0) errors.push(en ? 'Add at least one product' : 'أضف منتجاً واحداً على الأقل');
    if (products.length > LIMITS.MAX_PRODUCTS) errors.push(en ? 'Maximum ' + LIMITS.MAX_PRODUCTS + ' products' : 'الحد الأقصى ' + LIMITS.MAX_PRODUCTS + ' منتجاً');
    products.forEach(function (p, i) {
      var n = i + 1;
      var pre = (en ? 'Product ' : 'المنتج ') + n;
      if (!p || !String(p.name || '').trim()) errors.push(pre + ': ' + (en ? 'name is required' : 'الاسم مطلوب'));
      else if (String(p.name).trim().length > LIMITS.PRODUCT_NAME) errors.push(pre + ': ' + (en ? 'name is too long' : 'الاسم طويل جداً'));
      var price = Number(p.price);
      if (!(isFinite(price) && price >= 0)) errors.push(pre + ': ' + (en ? 'invalid price' : 'سعر غير صالح'));
      if (p.desc && String(p.desc).length > LIMITS.PRODUCT_DESC) errors.push(pre + ': ' + (en ? 'description is too long' : 'الوصف طويل جداً'));
    });
    return errors;
  }

  function sanitizeCatalog(data) {
    var products = (Array.isArray(data.products) ? data.products : [])
      .slice(0, LIMITS.MAX_PRODUCTS)
      .map(function (p) {
        return {
          name: String(p.name || '').trim().slice(0, LIMITS.PRODUCT_NAME),
          price: Math.max(0, Number(p.price) || 0),
          desc: String(p.desc || '').trim().slice(0, LIMITS.PRODUCT_DESC),
          emoji: String(p.emoji || '').trim().slice(0, 8)
        };
      });
    return {
      v: DATA_VERSION,
      shopName: String(data.shopName || '').trim().slice(0, LIMITS.SHOP_NAME),
      whatsapp: normalizePhone(data.whatsapp || ''),
      currency: CURRENCIES[data.currency] ? data.currency : 'EGP',
      theme: /^#[0-9a-fA-F]{6}$/.test(data.theme || '') ? data.theme : '#0e7a5f',
      products: products
    };
  }

  function bytesToB64Url(bytes) {
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function b64UrlToBytes(str) {
    var b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function encodeCatalog(data) {
    var clean = sanitizeCatalog(data);
    var json = JSON.stringify(clean);
    return bytesToB64Url(new TextEncoder().encode(json));
  }

  function decodeCatalog(encoded) {
    if (typeof encoded !== 'string' || !/^[A-Za-z0-9\-_]+$/.test(encoded)) {
      throw new Error('رابط غير صالح');
    }
    var json = new TextDecoder().decode(b64UrlToBytes(encoded));
    var data = JSON.parse(json);
    if (data.v !== DATA_VERSION) throw new Error('إصدار رابط غير مدعوم');
    var clean = sanitizeCatalog(data);
    var errors = validateCatalog(clean);
    if (errors.length) throw new Error(errors[0]);
    return clean;
  }

  function buildCatalogUrl(baseUrl, data) {
    var base = String(baseUrl).split('#')[0];
    var url = base + '#c=' + encodeCatalog(data);
    if (url.length > LIMITS.MAX_URL_LENGTH) {
      throw new Error('tooLongUrl');
    }
    return url;
  }

  function formatPrice(amount, currencyCode, lang) {
    var c = CURRENCIES[currencyCode] || CURRENCIES.EGP;
    var n = Number(amount) || 0;
    var rounded = Math.round(n * 100) / 100;
    var str = (rounded % 1 === 0) ? String(rounded) : rounded.toFixed(2);
    // Western digits with thousands separators stay readable inside RTL text
    var parts = str.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.') + ' ' + (lang === 'en' ? c.symbolEn : c.symbol);
  }

  function cartTotal(cart, products) {
    var total = 0;
    Object.keys(cart || {}).forEach(function (idx) {
      var p = products[Number(idx)];
      var qty = Number(cart[idx]);
      if (p && qty > 0) total += p.price * qty;
    });
    return Math.round(total * 100) / 100;
  }

  function buildOrderMessage(shopName, cart, products, currencyCode, lang) {
    var en = lang === 'en';
    var lines = [(en ? 'New order from ' : 'طلب جديد من ') + shopName, ''];
    Object.keys(cart || {}).forEach(function (idx) {
      var p = products[Number(idx)];
      var qty = Number(cart[idx]);
      if (p && qty > 0) {
        lines.push('- ' + p.name + ' × ' + qty + ' = ' + formatPrice(p.price * qty, currencyCode, lang));
      }
    });
    lines.push('', (en ? 'Total: ' : 'الإجمالي: ') + formatPrice(cartTotal(cart, products), currencyCode, lang));
    return lines.join('\n');
  }

  function buildWhatsAppUrl(phoneDigits, message) {
    var phone = normalizePhone(phoneDigits || '');
    if (!isValidPhone(phone)) throw new Error('رقم الواتساب غير صالح');
    return 'https://wa.me/' + phone + '?text=' + encodeURIComponent(message);
  }

  return {
    CURRENCIES: CURRENCIES,
    LIMITS: LIMITS,
    normalizePhone: normalizePhone,
    isValidPhone: isValidPhone,
    validateCatalog: validateCatalog,
    sanitizeCatalog: sanitizeCatalog,
    encodeCatalog: encodeCatalog,
    decodeCatalog: decodeCatalog,
    buildCatalogUrl: buildCatalogUrl,
    formatPrice: formatPrice,
    cartTotal: cartTotal,
    buildOrderMessage: buildOrderMessage,
    buildWhatsAppUrl: buildWhatsAppUrl
  };
});
