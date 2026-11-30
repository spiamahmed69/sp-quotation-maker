/* SP Quotation Maker — app logic. All data stays in localStorage; nothing is uploaded. */
(function () {
  'use strict';

  var LS_KEY = 'spqm-quotations-v1';
  var LS_CURRENT = 'spqm-current-v1';
  var CURRENCIES = { BDT: '৳', USD: '$', EUR: '€', GBP: '£', INR: '₹' };

  var DEFAULT_TERMS = [
    '1. This quotation is valid until the date shown above.',
    '2. Prices are as quoted; any change in scope may change the total.',
    '3. Payment terms are agreed before work begins.',
    '4. Taxes, if any, are charged at the rate shown on the quotation.'
  ].join('\n');

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n, currency) {
    var sym = CURRENCIES[currency] || '৳';
    var v = Number(n) || 0;
    return sym + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function loadQuotes() {
    try {
      var arr = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
      return Array.isArray(arr) ? arr.filter(function (q) { return QuoteCalc.validateQuote(q); }) : [];
    } catch (e) { return []; }
  }
  function saveQuotes(list) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(list)); } catch (e) { /* storage full/blocked */ }
  }
  function blankQuote(number) {
    return {
      id: 'q' + Date.now().toString(36) + Math.floor(Math.random() * 1000),
      number: number,
      date: QuoteCalc.todayISO(),
      validUntil: QuoteCalc.addDays(QuoteCalc.todayISO(), 30),
      business: { name: '', address: '', phone: '', email: '' },
      client: { name: '', address: '', phone: '', email: '' },
      currency: 'BDT',
      items: [{ description: '', qty: 1, price: 0 }],
      discount: { type: 'percent', value: 0 },
      taxRate: 0,
      status: 'Draft',
      template: 'classic',
      terms: DEFAULT_TERMS,
      updatedAt: Date.now()
    };
  }
  function sampleQuote() {
    var q = blankQuote(QuoteCalc.nextQuoteNumber([], QuoteCalc.todayISO()));
    q.business = { name: 'Nlith Agency', address: 'Katiadi, Kishoreganj, Bangladesh', phone: '', email: 'hello@nlith.agency' };
    q.client = { name: 'Example Client', address: 'Dhaka, Bangladesh', phone: '', email: '' };
    q.items = [
      { description: 'Website design (5 pages)', qty: 1, price: 15000 },
      { description: 'Logo design', qty: 1, price: 5000 }
    ];
    q.discount = { type: 'percent', value: 5 };
    q.taxRate = 0;
    q.status = 'Draft';
    q.sample = true;
    return q;
  }

  var quotes = loadQuotes();
  if (quotes.length === 0) { quotes = [sampleQuote()]; saveQuotes(quotes); }
  var currentId = localStorage.getItem(LS_CURRENT) || quotes[0].id;
  var current = quotes.find(function (q) { return q.id === currentId; }) || quotes[0];
  currentId = current.id;

  var notice = $('notice');

  function showNotice(msg, warn) {
    notice.textContent = msg;
    notice.classList.toggle('warn', !!warn);
    notice.hidden = false;
    clearTimeout(showNotice._t);
    showNotice._t = setTimeout(function () { notice.hidden = true; }, 6000);
  }

  function readForm() {
    current.business = { name: $('bizName').value, address: $('bizAddress').value, phone: $('bizPhone').value, email: $('bizEmail').value };
    current.client = { name: $('clientName').value, address: $('clientAddress').value, phone: $('clientPhone').value, email: $('clientEmail').value };
    current.number = $('qNumber').value.trim() || current.number;
    current.date = $('qDate').value || current.date;
    current.validUntil = $('qValidUntil').value || current.validUntil;
    current.currency = $('currency').value;
    current.discount = { type: $('discountType').value, value: parseFloat($('discountValue').value) || 0 };
    current.taxRate = parseFloat($('taxRate').value) || 0;
    current.status = $('statusSelect').value;
    current.terms = $('terms').value;
    var tpl = document.querySelector('input[name="template"]:checked');
    current.template = tpl ? tpl.value : 'classic';
    var rows = document.querySelectorAll('#itemsBody tr');
    current.items = [];
    rows.forEach(function (row) {
      current.items.push({
        description: row.querySelector('.it-desc').value,
        qty: parseFloat(row.querySelector('.it-qty').value) || 0,
        price: parseFloat(row.querySelector('.it-price').value) || 0
      });
    });
    if (current.items.length === 0) current.items = [{ description: '', qty: 1, price: 0 }];
    current.updatedAt = Date.now();
  }

  function persist() {
    readForm();
    saveQuotes(quotes);
    try { localStorage.setItem(LS_CURRENT, currentId); } catch (e) { /* ignore */ }
  }

  function fillForm() {
    $('bizName').value = current.business.name || '';
    $('bizAddress').value = current.business.address || '';
    $('bizPhone').value = current.business.phone || '';
    $('bizEmail').value = current.business.email || '';
    $('clientName').value = current.client.name || '';
    $('clientAddress').value = current.client.address || '';
    $('clientPhone').value = current.client.phone || '';
    $('clientEmail').value = current.client.email || '';
    $('qNumber').value = current.number;
    $('qDate').value = current.date;
    $('qValidUntil').value = current.validUntil;
    $('currency').value = current.currency || 'BDT';
    $('discountType').value = current.discount.type || 'percent';
    $('discountValue').value = current.discount.value;
    $('taxRate').value = current.taxRate;
    $('statusSelect').value = current.status || 'Draft';
    $('terms').value = current.terms || '';
    var tpl = document.querySelector('input[name="template"][value="' + (current.template || 'classic') + '"]');
    if (tpl) tpl.checked = true;
    renderItems();
  }

  function renderItems() {
    var body = $('itemsBody');
    body.innerHTML = '';
    current.items.forEach(function (it, i) {
      var tr = document.createElement('tr');
      var amount = QuoteCalc.round2((Number(it.qty) || 0) * (Number(it.price) || 0));
      tr.innerHTML =
        '<td><input type="text" class="it-desc" value="' + esc(it.description) + '" placeholder="e.g. Website design" aria-label="Item description"></td>' +
        '<td><input type="number" class="it-qty" min="0" step="any" value="' + it.qty + '" aria-label="Quantity" style="width:80px"></td>' +
        '<td><input type="number" class="it-price" min="0" step="any" value="' + it.price + '" aria-label="Unit price" style="width:110px"></td>' +
        '<td class="amt" data-amt>' + money(amount, current.currency) + '</td>' +
        '<td><button type="button" class="btn ghost small remove-item" data-i="' + i + '" aria-label="Remove item">Remove</button></td>';
      body.appendChild(tr);
    });
  }

  function renderTotals() {
    var t = QuoteCalc.calcTotals(current.items, current.discount, current.taxRate);
    var cur = current.currency || 'BDT';
    $('tSubtotal').textContent = money(t.subtotal, cur);
    $('tDiscount').textContent = '− ' + money(t.discount, cur);
    $('tTaxable').textContent = money(t.taxable, cur);
    $('tTax').textContent = money(t.tax, cur);
    $('tTaxLabel').textContent = 'Tax / VAT (' + (Number(current.taxRate) || 0) + '%)';
    $('tGrand').textContent = money(t.grand, cur);
    var eff = QuoteCalc.effectiveStatus(current.status, current.validUntil);
    var pill = $('statusPill');
    pill.textContent = eff;
    pill.className = 'status-pill status-' + eff;
    var pill2 = $('statusPill2');
    if (pill2) { pill2.textContent = eff; pill2.className = 'status-pill status-' + eff; }
    $('expiredNote').hidden = eff !== 'Expired';
    document.querySelectorAll('#itemsBody tr').forEach(function (row, i) {
      var it = current.items[i];
      if (!it) return;
      var amt = QuoteCalc.round2((Number(it.qty) || 0) * (Number(it.price) || 0));
      var cell = row.querySelector('[data-amt]');
      if (cell) cell.textContent = money(amt, cur);
    });
  }

  function previewHTML(q, totals) {
    var cur = q.currency || 'BDT';
    var eff = QuoteCalc.effectiveStatus(q.status, q.validUntil);
    var rows = q.items.map(function (it, i) {
      var amt = QuoteCalc.round2((Number(it.qty) || 0) * (Number(it.price) || 0));
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(it.description || '—') + '</td>' +
        '<td class="num">' + (Number(it.qty) || 0) + '</td>' +
        '<td class="num">' + money(it.price, cur) + '</td>' +
        '<td class="num">' + money(amt, cur) + '</td></tr>';
    }).join('');
    function lines(v) { return esc(v || '').replace(/\n/g, '<br>'); }
    return '<div class="doc-head"><div class="doc-biz"><h2>' + esc(q.business.name || 'Your Business') + '</h2>' +
      '<p>' + lines(q.business.address) + '</p>' +
      (q.business.phone ? '<p>Phone: ' + esc(q.business.phone) + '</p>' : '') +
      (q.business.email ? '<p>Email: ' + esc(q.business.email) + '</p>' : '') + '</div>' +
      '<div class="doc-title"><div class="big">QUOTATION</div>' +
      '<p><strong>' + esc(q.number) + '</strong></p>' +
      '<p>Date: ' + esc(q.date) + '</p>' +
      '<p>Valid until: ' + esc(q.validUntil) + '</p>' +
      '<p><span class="status-pill status-' + eff + '">' + eff + '</span></p></div></div>' +
      '<div class="doc-cols"><div><h4>Quoted to</h4><p><strong>' + esc(q.client.name || '—') + '</strong><br>' +
      lines(q.client.address) + (q.client.phone ? '<br>Phone: ' + esc(q.client.phone) : '') +
      (q.client.email ? '<br>Email: ' + esc(q.client.email) : '') + '</p></div>' +
      '<div><h4>Currency</h4><p>' + esc(cur) + ' — amounts shown in ' + esc(cur) + '. No live exchange rates are used; the currency setting only changes the symbol shown.</p></div></div>' +
      '<table class="doc-items"><thead><tr><th>#</th><th>Description</th><th class="num">Qty</th><th class="num">Unit price</th><th class="num">Amount</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="doc-totals">' +
      '<div class="row"><span>Subtotal</span><strong>' + money(totals.subtotal, cur) + '</strong></div>' +
      '<div class="row"><span>Discount</span><strong>− ' + money(totals.discount, cur) + '</strong></div>' +
      '<div class="row"><span>Tax / VAT (' + (Number(q.taxRate) || 0) + '%)</span><strong>' + money(totals.tax, cur) + '</strong></div>' +
      '<div class="row grand"><span>Grand total</span><strong>' + money(totals.grand, cur) + '</strong></div></div>' +
      '<div class="doc-terms"><h4>Terms &amp; conditions</h4>' + esc(q.terms || '') + '</div>' +
      '<div class="doc-foot">Quotation ' + esc(q.number) + ' · Prepared with SP Quotation Maker — an SP Siam Ahmed project</div>';
  }

  function renderPreview() {
    var totals = QuoteCalc.calcTotals(current.items, current.discount, current.taxRate);
    var doc = $('quoteDoc');
    doc.className = 'quote-doc tpl-' + (current.template || 'classic');
    doc.innerHTML = previewHTML(current, totals);
    renderTotals();
  }

  function renderList() {
    var q = ($('searchInput').value || '').toLowerCase();
    var list = $('quoteList');
    list.innerHTML = '';
    var shown = quotes.filter(function (item) {
      return !q || (item.client.name || '').toLowerCase().includes(q) || item.number.toLowerCase().includes(q);
    });
    if (shown.length === 0) {
      list.innerHTML = '<p class="empty-note">No quotations match your search.</p>';
      return;
    }
    shown.forEach(function (item) {
      var totals = QuoteCalc.calcTotals(item.items, item.discount, item.taxRate);
      var eff = QuoteCalc.effectiveStatus(item.status, item.validUntil);
      var card = document.createElement('div');
      card.className = 'quote-card' + (item.id === currentId ? ' active' : '');
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.innerHTML = '<p class="qc-no">' + esc(item.number) + '</p>' +
        '<p class="qc-client">' + esc(item.client.name || 'Untitled client') + '</p>' +
        '<p>' + money(totals.grand, item.currency || 'BDT') + ' · <span class="status-pill status-' + eff + '">' + eff + '</span></p>' +
        '<p>' + esc(item.date) + ' · valid until ' + esc(item.validUntil) + (item.sample ? ' · Sample' : '') + '</p>';
      card.addEventListener('click', function () { switchQuote(item.id); });
      card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); switchQuote(item.id); } });
      list.appendChild(card);
    });
  }

  function normalizeQuote(q) {
    q.business = q.business || {};
    q.client = q.client || {};
    q.items = Array.isArray(q.items) && q.items.length ? q.items : [{ description: '', qty: 1, price: 0 }];
    q.discount = q.discount || { type: 'percent', value: 0 };
    q.taxRate = Number(q.taxRate) || 0;
    q.status = q.status || 'Draft';
    q.currency = q.currency || 'BDT';
    q.template = q.template || 'classic';
    q.terms = typeof q.terms === 'string' ? q.terms : DEFAULT_TERMS;
    q.date = q.date || QuoteCalc.todayISO();
    q.validUntil = q.validUntil || QuoteCalc.addDays(q.date, 30);
    return q;
  }

  function renderAll() { normalizeQuote(current); fillForm(); renderPreview(); renderList(); }

  function switchQuote(id) {
    persist();
    var q = quotes.find(function (item) { return item.id === id; });
    if (!q) return;
    current = q; currentId = id;
    try { localStorage.setItem(LS_CURRENT, currentId); } catch (e) { /* ignore */ }
    renderAll();
  }

  function download(filename, content, type) {
    var blob = new Blob([content], { type: type || 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function standaloneHTML(q) {
    var totals = QuoteCalc.calcTotals(q.items, q.discount, q.taxRate);
    var inner = previewHTML(q, totals);
    return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Quotation ' + esc(q.number) + '</title>' +
      '<style>body{font-family:Georgia,serif;color:#2b2622;margin:0;padding:32px}table{width:100%;border-collapse:collapse}th,td{padding:8px;border-bottom:1px solid #ddd;text-align:left}.num{text-align:right}.doc-head{display:flex;justify-content:space-between;border-bottom:2px solid #7a1f2b;padding-bottom:12px}.doc-totals{margin-left:auto;width:280px}.row{display:flex;justify-content:space-between;padding:4px 0}.grand{font-size:1.25rem;color:#5c1620}.doc-terms{white-space:pre-wrap;font-size:.9rem;color:#555}.doc-foot{margin-top:20px;border-top:1px solid #ddd;padding-top:8px;font-size:.85rem;color:#888;text-align:center}</style></head><body>' +
      inner + '</body></html>';
  }

  /* Events */
  document.querySelectorAll('#quoteForm input, #quoteForm select, #quoteForm textarea').forEach(function (el) {
    el.addEventListener('input', function () { persist(); renderPreview(); });
    el.addEventListener('change', function () { persist(); renderPreview(); });
  });
  document.querySelectorAll('input[name="template"]').forEach(function (el) {
    el.addEventListener('change', function () { persist(); renderPreview(); });
  });
  $('itemsBody').addEventListener('input', function () { persist(); renderPreview(); });
  $('itemsBody').addEventListener('click', function (e) {
    var btn = e.target.closest('.remove-item');
    if (!btn) return;
    persist();
    if (current.items.length <= 1) { showNotice('A quotation needs at least one line item.', true); return; }
    current.items.splice(Number(btn.dataset.i), 1);
    saveQuotes(quotes);
    fillForm(); renderPreview();
  });
  $('addItem').addEventListener('click', function () {
    persist();
    current.items.push({ description: '', qty: 1, price: 0 });
    saveQuotes(quotes);
    fillForm(); renderPreview();
    var last = document.querySelector('#itemsBody tr:last-child .it-desc');
    if (last) last.focus();
  });
  $('qDate').addEventListener('change', function () {
    if ($('qDate').value) {
      $('qValidUntil').value = QuoteCalc.addDays($('qDate').value, 30);
      persist(); renderPreview();
    }
  });
  $('searchInput').addEventListener('input', renderList);

  $('newQuote').addEventListener('click', function () {
    persist();
    var q = blankQuote(QuoteCalc.nextQuoteNumber(quotes, QuoteCalc.todayISO()));
    quotes.unshift(q);
    current = q; currentId = q.id;
    saveQuotes(quotes);
    renderAll();
    showNotice('New quotation ' + q.number + ' created. It is saved on this device.');
    $('bizName').focus();
  });
  $('duplicateQuote').addEventListener('click', function () {
    persist();
    var copy = JSON.parse(JSON.stringify(current));
    copy.id = 'q' + Date.now().toString(36) + Math.floor(Math.random() * 1000);
    copy.number = QuoteCalc.nextQuoteNumber(quotes, QuoteCalc.todayISO());
    copy.status = 'Draft';
    delete copy.sample;
    quotes.unshift(copy);
    current = copy; currentId = copy.id;
    saveQuotes(quotes);
    renderAll();
    showNotice('Duplicated as ' + copy.number + '.');
  });
  $('deleteQuote').addEventListener('click', function () {
    if (!confirm('Delete quotation ' + current.number + '? This cannot be undone.')) return;
    quotes = quotes.filter(function (q) { return q.id !== currentId; });
    if (quotes.length === 0) quotes = [sampleQuote()];
    current = quotes[0]; currentId = current.id;
    saveQuotes(quotes);
    renderAll();
    showNotice('Quotation deleted.');
  });
  $('exportOne').addEventListener('click', function () {
    persist();
    download(current.number + '.json', JSON.stringify(current, null, 2));
    showNotice('Quotation exported as JSON.');
  });
  $('exportAll').addEventListener('click', function () {
    persist();
    download('sp-quotation-maker-all.json', JSON.stringify(quotes, null, 2));
    showNotice('All quotations exported as JSON.');
  });
  $('importFile').addEventListener('change', function () {
    var file = $('importFile').files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        var incoming = Array.isArray(data) ? data : [data];
        var valid = incoming.filter(function (q) { return QuoteCalc.validateQuote(q); });
        if (valid.length === 0) throw new Error('No valid quotations found in this file.');
        valid.forEach(function (q) {
          if (!q.id) q.id = 'q' + Date.now().toString(36) + Math.floor(Math.random() * 1000);
          if (quotes.some(function (x) { return x.number === q.number; })) {
            q.number = QuoteCalc.nextQuoteNumber(quotes, QuoteCalc.todayISO());
          }
          quotes.push(q);
        });
        saveQuotes(quotes);
        current = valid[valid.length - 1]; currentId = current.id;
        renderAll();
        showNotice('Imported ' + valid.length + ' quotation(s).');
      } catch (e) {
        showNotice('Import failed: ' + e.message, true);
      }
      $('importFile').value = '';
    };
    reader.readAsText(file);
  });
  $('downloadHtml').addEventListener('click', function () {
    persist();
    download(current.number + '.html', standaloneHTML(current), 'text/html');
    showNotice('Quotation downloaded as a standalone HTML file.');
  });
  $('printBtn').addEventListener('click', function () { persist(); window.print(); });

  renderAll();
})();
