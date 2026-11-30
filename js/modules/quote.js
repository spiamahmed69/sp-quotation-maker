/* SP Quotation Maker — pure quotation maths and date helpers.
   No DOM access here, so this file can be tested in Node. */
(function (global) {
  'use strict';

  function round2(n) {
    var v = Number(n);
    if (!isFinite(v)) return 0;
    return Math.round((v + Number.EPSILON) * 100) / 100;
  }

  function toISODate(d) {
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function todayISO() { return toISODate(new Date()); }

  function addDays(dateStr, days) {
    var d = new Date(dateStr + 'T00:00:00');
    if (isNaN(d.getTime())) return '';
    d.setDate(d.getDate() + days);
    return toISODate(d);
  }

  /* items: [{qty, price}], discount: {type:'amount'|'percent', value},
     taxRate: number (percent). Returns rounded money values. */
  function calcTotals(items, discount, taxRate) {
    var subtotal = 0;
    (items || []).forEach(function (it) {
      var q = Number(it.qty) || 0;
      var p = Number(it.price) || 0;
      subtotal += q * p;
    });
    subtotal = round2(subtotal);
    var disc = 0;
    if (discount) {
      if (discount.type === 'percent') {
        disc = round2(subtotal * ((Number(discount.value) || 0) / 100));
      } else {
        disc = round2(Number(discount.value) || 0);
      }
    }
    if (disc < 0) disc = 0;
    if (disc > subtotal) disc = subtotal;
    var taxable = round2(subtotal - disc);
    var rate = Number(taxRate) || 0;
    if (rate < 0) rate = 0;
    var tax = round2(taxable * (rate / 100));
    var grand = round2(taxable + tax);
    return { subtotal: subtotal, discount: disc, taxable: taxable, tax: tax, grand: grand };
  }

  function isExpired(validUntil, todayStr) {
    if (!validUntil) return false;
    var today = todayStr || todayISO();
    return validUntil < today;
  }

  /* Effective status shown on the quotation: an expired quotation is shown
     as Expired unless it was already Accepted or Rejected. */
  function effectiveStatus(status, validUntil, todayStr) {
    if ((status === 'Accepted' || status === 'Rejected') || !isExpired(validUntil, todayStr)) {
      return status || 'Draft';
    }
    return 'Expired';
  }

  function nextQuoteNumber(existing, dateStr) {
    var day = (dateStr || todayISO()).replace(/-/g, '');
    var prefix = 'QT-' + day + '-';
    var max = 0;
    (existing || []).forEach(function (q) {
      if (q && typeof q.number === 'string' && q.number.indexOf(prefix) === 0) {
        var n = parseInt(q.number.slice(prefix.length), 10);
        if (!isNaN(n) && n > max) max = n;
      }
    });
    return prefix + String(max + 1).padStart(3, '0');
  }

  function validateQuote(q) {
    if (!q || typeof q !== 'object') return false;
    if (typeof q.number !== 'string' || !q.number.trim()) return false;
    if (!Array.isArray(q.items)) return false;
    for (var i = 0; i < q.items.length; i++) {
      var it = q.items[i];
      if (!it || typeof it !== 'object') return false;
      if (typeof it.description !== 'string') return false;
      if (isNaN(Number(it.qty)) || isNaN(Number(it.price))) return false;
    }
    return true;
  }

  var api = {
    round2: round2,
    toISODate: toISODate,
    todayISO: todayISO,
    addDays: addDays,
    calcTotals: calcTotals,
    isExpired: isExpired,
    effectiveStatus: effectiveStatus,
    nextQuoteNumber: nextQuoteNumber,
    validateQuote: validateQuote
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.QuoteCalc = api;
})(typeof window !== 'undefined' ? window : globalThis);
