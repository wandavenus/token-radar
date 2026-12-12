// Token Radar v2: pins, compare, CSV export, command palette, and the Model sandbox.
// Loaded before app.js; app.js calls window.__radarV2(app, api) after every render, so
// this file enhances the board instead of replacing it. No network: everything it shows
// comes from window.RADAR, the same data board.json carries.
(function () {
  'use strict';
  var DATA = window.RADAR;
  if (!DATA) { window.__radarV2 = function () {}; return; }

  var S = { view: 'board', pins: [], model: null, booted: false, paletteOpen: false };
  S.model = {
    base_multiple: DATA.model.base_multiple,
    tvl_exponent: DATA.model.tvl_exponent,
    tvl_pivot_usd: DATA.model.tvl_pivot_usd,
    growth_weight: DATA.model.growth_weight,
    negative_growth_weight: DATA.model.negative_growth_weight,
    growth_floor: DATA.model.growth_floor,
    growth_cap: DATA.model.growth_cap,
    maturity_floor: DATA.model.maturity_floor,
    maturity_range: DATA.model.maturity_range,
    maturity_days: DATA.model.maturity_days,
    unknown_age_days: DATA.model.unknown_age_days,
    chain_step: DATA.model.chain_step,
    chain_max: DATA.model.chain_max
  };

  function usd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return '$' + Math.round(n);
  }
  function pct(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  }
  function age(days) {
    if (days === null || days === undefined) return 'unknown';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return Math.max(0, Math.round(days)) + 'd';
  }
  // The same arithmetic as the model and the page's own impliedOf, run under any constants:
  // base times growth times maturity times chains, rounded, never below one dollar.
  function impliedOf(row, m) {
    var g = Math.min(m.growth_cap, Math.max(m.growth_floor, row.change_7d === null || row.change_7d === undefined ? 0 : row.change_7d));
    var w = g < 0 ? m.negative_growth_weight : m.growth_weight;
    var gm = 1 + (g / 100) * w;
    var a = row.age_days === null || row.age_days === undefined ? m.unknown_age_days : row.age_days;
    var mm = m.maturity_floor + (Math.min(Math.max(a, 0), m.maturity_days) / m.maturity_days) * m.maturity_range;
    var chains = row.chains && row.chains.length ? row.chains.length : 1;
    var cm = 1 + Math.min(Math.max(chains - 1, 0), m.chain_max) * m.chain_step;
    var base = m.base_multiple * m.tvl_pivot_usd * Math.pow(Math.max(row.tvl_usd, 0) / m.tvl_pivot_usd, m.tvl_exponent);
    return Math.max(1, Math.round(base * gm * mm * cm));
  }
  function rowBySlug(slug) {
    for (var i = 0; i < DATA.rows.length; i++) if (DATA.rows[i].slug === slug) return DATA.rows[i];
    return null;
  }
  function rowByName(name) {
    for (var i = 0; i < DATA.rows.length; i++) if (DATA.rows[i].name === name) return DATA.rows[i];
    return null;
  }
  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') node.className = attrs[k];
      else if (k === 'text') node.textContent = attrs[k];
      else if (k === 'html') node.innerHTML = attrs[k];
      else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
    });
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child === null || child === undefined) continue;
      if (Array.isArray(child)) child.forEach(function (c) { if (c) node.appendChild(c); });
      else if (typeof child === 'string') node.appendChild(document.createTextNode(child));
      else node.appendChild(child);
    }
    return node;
  }
  function readHashV2() {
    var params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    if (params.get('view') === 'model' || params.get('view') === 'compare') S.view = params.get('view');
    var pins = params.get('pins');
    if (pins) S.pins = pins.split(',').filter(function (s) { return rowBySlug(s); }).slice(0, 3);
  }
  function writeHashV2() {
    var params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    if (S.view === 'board') params.delete('view'); else params.set('view', S.view);
    if (S.pins.length) params.set('pins', S.pins.join(',')); else params.delete('pins');
    var next = params.toString();
    if (next) window.history.replaceState(null, '', '#' + next);
    else window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  function download(name, text) {
    var blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 100);
  }
  function csvCell(v) {
    var s = String(v === null || v === undefined ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  // The command palette lives outside #board so renders never wipe it. Ctrl+K opens it;
  // typing filters the board by name or slug, Enter opens the first match's detail.
  var palette = el('div', { class: 'palette', hidden: '' });
  var paletteInput = el('input', { type: 'search', placeholder: 'Jump to a protocol: name or slug', 'aria-label': 'Jump to a protocol' });
  var paletteList = el('div', { class: 'palette-list' });
  palette.appendChild(el('div', { class: 'palette-box' }, paletteInput, paletteList));
  var paletteApi = null;
  function paletteMatches(q) {
    q = q.trim().toLowerCase();
    if (!q) return [];
    return DATA.rows.filter(function (r) {
      return r.name.toLowerCase().indexOf(q) >= 0 || r.slug.toLowerCase().indexOf(q) >= 0;
    }).slice(0, 8);
  }
  function renderPalette() {
    var list = paletteMatches(paletteInput.value);
    paletteList.textContent = '';
    if (!list.length) { paletteList.appendChild(el('p', { class: 'sub', text: 'No protocol matches that name.' })); return; }
    list.forEach(function (r) {
      paletteList.appendChild(el('button', { type: 'button', class: 'palette-item', text: '#' + r.rank + '  ' + r.name + '  ·  ' + usd(r.implied_value_usd),
        onclick: function () { closePalette(); if (paletteApi) paletteApi.openDetail(r.slug); } }));
    });
  }
  function openPalette() {
    S.paletteOpen = true;
    palette.removeAttribute('hidden');
    paletteInput.value = '';
    renderPalette();
    paletteInput.focus();
  }
  function closePalette() {
    S.paletteOpen = false;
    palette.setAttribute('hidden', '');
  }
  paletteInput.addEventListener('input', renderPalette);
  paletteInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      var first = paletteMatches(paletteInput.value)[0];
      if (first) { closePalette(); if (paletteApi) paletteApi.openDetail(first.slug); }
    }
    if (e.key === 'Escape') closePalette();
  });
  palette.addEventListener('click', function (e) { if (e.target === palette) closePalette(); });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (S.paletteOpen) closePalette(); else openPalette(); }
    if (e.key === 'Escape' && S.paletteOpen) closePalette();
  });
  if (!document.querySelector('.palette')) document.body.appendChild(palette);

  // --- the sandbox -----------------------------------------------------------
  function sandboxTop10() {
    var scored = DATA.rows.map(function (r) { return { row: r, value: impliedOf(r, S.model) }; });
    scored.sort(function (a, b) { return b.value - a.value || (a.row.slug < b.row.slug ? -1 : 1); });
    return scored.slice(0, 10);
  }
  function moveText(now, was) {
    if (now === was) return '–';
    var d = was - now;
    return (d > 0 ? '▲' : '▼') + Math.abs(d);
  }
  function sliderRow(label, key, min, max, step, fmt) {
    var value = el('b', { class: 'num', text: fmt(S.model[key]) });
    var input = el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(S.model[key]), 'aria-label': label });
    input.addEventListener('input', function () {
      S.model[key] = parseFloat(input.value);
      value.textContent = fmt(S.model[key]);
      if (S.refreshSandbox) S.refreshSandbox();
    });
    return el('label', { class: 'slider' }, el('span', { text: label }), input, value);
  }
  function sandboxSection() {
    var m = DATA.model;
    var formula = el('div', { class: 'formula' });
    var body = el('tbody');
    var table = el('div', { class: 'panel' }, el('div', { class: 'table-wrap' },
      el('table', null,
        el('caption', { class: 'sub', text: 'Top 10 under the tweaked constants, against the board the radar-4 constants produce.' }),
        el('thead', null, el('tr', null,
          el('th', { scope: 'col', text: 'New rank' }),
          el('th', { scope: 'col', text: 'Protocol' }),
          el('th', { scope: 'col', text: 'Implied value' }),
          el('th', { scope: 'col', text: 'Board rank' }),
          el('th', { scope: 'col', text: 'Move' }))),
        body)));
    function refresh() {
      var sm = S.model;
      formula.textContent = 'implied = round( ' + sm.base_multiple + ' x ' + sm.tvl_pivot_usd.toLocaleString('en-US') + ' x (tvl_usd / ' + sm.tvl_pivot_usd.toLocaleString('en-US') + ') ^ ' + sm.tvl_exponent + ' x (1 + clamp(change_7d, ' + sm.growth_floor + ', ' + sm.growth_cap + ') / 100 x ' + sm.growth_weight + ' up, ' + sm.negative_growth_weight + ' down) x (' + sm.maturity_floor + ' + min(age_days, ' + sm.maturity_days + ') / ' + sm.maturity_days + ' x ' + sm.maturity_range + ') x (1 + min(chains - 1, ' + sm.chain_max + ') x ' + sm.chain_step + ') )';
      body.textContent = '';
      sandboxTop10().forEach(function (s, i) {
        body.appendChild(el('tr', null,
          el('td', { class: 'num', text: String(i + 1) }),
          el('td', null, el('b', { text: s.row.name })),
          el('td', { class: 'num', text: usd(s.value) }),
          el('td', { class: 'num', text: '#' + s.row.rank }),
          el('td', { class: 'num', text: moveText(i + 1, s.row.rank) })));
      });
    }
    S.refreshSandbox = refresh;
    var section = el('section', { class: 'panel sandbox' },
      el('h2', { text: 'Model sandbox' }),
      el('p', { class: 'sub', text: 'What if the constants were different? Move a slider and the top 10 recomputes live from the snapshot figures. The board itself always uses the radar-4 constants; this is a what-if, not a second board.' }),
      formula,
      el('div', { class: 'sliders' },
        sliderRow('Base multiple (TVL x)', 'base_multiple', 0.1, 0.5, 0.05, function (v) { return v.toFixed(2); }),
        sliderRow('TVL exponent (size curve)', 'tvl_exponent', 0.5, 1, 0.05, function (v) { return v.toFixed(2); }),
        sliderRow('Growth weight, rising TVL', 'growth_weight', 0, 1, 0.05, function (v) { return v.toFixed(2); }),
        sliderRow('Growth weight, falling TVL', 'negative_growth_weight', 0, 1.5, 0.05, function (v) { return v.toFixed(2); }),
        sliderRow('Chain step per extra chain', 'chain_step', 0, 0.1, 0.01, function (v) { return v.toFixed(2); }),
        sliderRow('Maturity floor (young protocol)', 'maturity_floor', 0, 0.6, 0.05, function (v) { return v.toFixed(2); }),
        sliderRow('Maturity range (old minus young)', 'maturity_range', 0, 1, 0.05, function (v) { return v.toFixed(2); })),
      el('p', null, el('button', { class: 'button', type: 'button', text: 'Reset to radar-4 constants',
        onclick: function () {
          S.model = { base_multiple: m.base_multiple, tvl_exponent: m.tvl_exponent, tvl_pivot_usd: m.tvl_pivot_usd, growth_weight: m.growth_weight, negative_growth_weight: m.negative_growth_weight, growth_floor: m.growth_floor, growth_cap: m.growth_cap, maturity_floor: m.maturity_floor, maturity_range: m.maturity_range, maturity_days: m.maturity_days, unknown_age_days: m.unknown_age_days, chain_step: m.chain_step, chain_max: m.chain_max };
          var section2 = sandboxSection();
          section.replaceWith(section2);
          S.refreshSandbox();
        } })),
      table);
    refresh();
    return section;
  }

  // --- compare ---------------------------------------------------------------
  function compareSection(api) {
    if (!S.pins.length) {
      return el('section', { class: 'panel' }, el('div', { class: 'empty' },
        el('h2', { text: 'Nothing pinned yet' }),
        el('p', { text: 'Pin up to three protocols from the board and they will stand side by side here.' })));
    }
    var pinned = S.pins.map(rowBySlug).filter(function (r) { return r; });
    var head = el('tr', null, el('th', { scope: 'col', text: 'Metric' }));
    pinned.forEach(function (r) { head.appendChild(el('th', { scope: 'col', text: '#' + r.rank + ' ' + r.name })); });
    var body = el('tbody');
    function metric(label, fn) {
      var tr = el('tr', null, el('td', null, el('b', { text: label })));
      pinned.forEach(function (r) { tr.appendChild(el('td', { class: 'num', text: fn(r) })); });
      body.appendChild(tr);
    }
    metric('TVL', function (r) { return usd(r.tvl_usd); });
    metric('Seven-day growth', function (r) { return pct(r.change_7d); });
    metric('Age with no token', function (r) { return age(r.age_days); });
    metric('Chains', function (r) { return String(r.chains ? r.chains.length : 1); });
    metric('Growth multiplier', function (r) { return String(r.growth_multiplier); });
    metric('Maturity multiplier', function (r) { return String(r.maturity_multiplier); });
    metric('Chains multiplier', function (r) { return String(r.chain_multiplier); });
    metric('Implied value', function (r) { return usd(r.implied_value_usd); });
    metric('Watchlist', function (r) { return r.on_watchlist ? 'yes' : 'no'; });
    return el('section', { class: 'panel' },
      el('div', { class: 'compare-head' },
        el('h2', { text: 'Compare pinned protocols' }),
        el('button', { class: 'button', type: 'button', text: 'Clear pins', onclick: function () { S.pins = []; writeHashV2(); api.render(); } })),
      el('div', { class: 'table-wrap' }, el('table', null,
        el('caption', { class: 'sub', text: 'The same model, side by side. Select a protocol to open its farm plan.' }),
        el('thead', null, head), body)));
  }

  // --- the enhance hook ------------------------------------------------------
  window.__radarV2 = function (appEl, api) {
    paletteApi = api;
    if (!S.booted) { S.booted = true; readHashV2(); }
    var shell = appEl.querySelector('.shell');
    if (!shell) return;
    var header = shell.querySelector('header.top');
    var nav = el('nav', { class: 'views', 'aria-label': 'Views' });
    [['board', 'Board'], ['model', 'Model sandbox'], ['compare', 'Compare' + (S.pins.length ? ' (' + S.pins.length + ')' : '')]].forEach(function (v) {
      nav.appendChild(el('button', { type: 'button', 'aria-pressed': S.view === v[0] ? 'true' : 'false', text: v[1],
        onclick: function () { S.view = v[0]; writeHashV2(); api.render(); } }));
    });
    if (header && header.nextSibling) shell.insertBefore(nav, header.nextSibling);
    else shell.insertBefore(nav, shell.firstChild);

    var panels = shell.querySelectorAll(':scope > .panel');
    var tablePanel = panels[0] || null;
    var modelPanel = shell.querySelector('section.panel.model');
    if (S.view === 'model') {
      if (tablePanel) tablePanel.style.display = 'none';
      if (modelPanel) modelPanel.style.display = 'none';
      var sandbox = sandboxSection();
      if (tablePanel) shell.insertBefore(sandbox, tablePanel);
      else shell.appendChild(sandbox);
    } else if (S.view === 'compare') {
      if (tablePanel) tablePanel.style.display = 'none';
      if (modelPanel) modelPanel.style.display = 'none';
      var compare = compareSection(api);
      if (tablePanel) shell.insertBefore(compare, tablePanel);
      else shell.appendChild(compare);
    }

    var controls = shell.querySelector('.controls');
    if (controls) {
      controls.appendChild(el('button', { class: 'button', type: 'button', text: 'Download CSV',
        onclick: function () {
          var list = api.sortedRows(api.rows());
          var lines = ['rank,slug,name,category,chains,tvl_usd,change_7d,age_days,implied_value_usd,on_watchlist'];
          list.forEach(function (r) {
            lines.push([r.rank, r.slug, r.name, r.category || '', (r.chains || []).join('|'), r.tvl_usd, r.change_7d === null ? '' : r.change_7d, r.age_days === null ? '' : r.age_days, r.implied_value_usd, r.on_watchlist ? 'yes' : 'no'].map(csvCell).join(','));
          });
          download('token-radar.csv', lines.join('\n') + '\n');
        } }));
      controls.appendChild(el('button', { class: 'button', type: 'button', text: 'Jump to (Ctrl+K)', onclick: openPalette }));
    }

    if (api.state.tab === 'pre-token' && S.view === 'board' && tablePanel) {
      var headRow = tablePanel.querySelector('thead tr');
      if (headRow) headRow.appendChild(el('th', { scope: 'col', text: 'Pin' }));
      var rows = tablePanel.querySelectorAll('tbody tr');
      rows.forEach(function (tr) {
        var nameCell = tr.querySelector('td .name b');
        var row = nameCell ? rowByName(nameCell.textContent) : null;
        var cell = el('td');
        if (row) {
          var pinned = S.pins.indexOf(row.slug) >= 0;
          cell.appendChild(el('button', { type: 'button', class: 'pin-btn', 'aria-pressed': pinned ? 'true' : 'false', text: pinned ? 'Pinned' : 'Pin',
            onclick: function (e) {
              e.stopPropagation();
              var at = S.pins.indexOf(row.slug);
              if (at >= 0) S.pins.splice(at, 1);
              else if (S.pins.length < 3) S.pins.push(row.slug);
              writeHashV2();
              api.render();
            } }));
        }
        tr.appendChild(cell);
      });
    }
  };
})();
