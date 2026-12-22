// Sample deals, figures and chart drawing shared by the three mockups. Mockup only: not app code.
const TODAY = '2026-12-22';
const STAGES = [
  { id: 'new', name: 'New', prob: 10, color: '#06D6A0', tint: '#DAF9F1', text: '#046B51', on: '#073B4C' },
  { id: 'qualified', name: 'Qualified', prob: 25, color: '#FFC145', tint: '#FFF6E3', text: '#7A5000', on: '#073B4C' },
  { id: 'proposal', name: 'Proposal', prob: 50, color: '#F78C6B', tint: '#FEEEE9', text: '#A23F22', on: '#073B4C' },
  { id: 'negotiation', name: 'Negotiation', prob: 75, color: '#118AB2', tint: '#DBEDF3', text: '#0B6582', on: '#FFFFFF' },
  { id: 'won', name: 'Won', prob: 100, color: '#073B4C', tint: '#DCE4E7', text: '#073B4C', on: '#FFFFFF' },
  { id: 'lost', name: 'Lost', prob: 0, color: '#CDD8DB', tint: '#E9EEF0', text: '#073B4C', on: '#073B4C' },
];
const stage = id => STAGES.find(s => s.id === id);
// name, organization, stage, value, close date, probability set by hand or last open stage
const DEALS = [
  ['Warehouse shelving refit', 'Harrow & Pike Logistics', 'new', 18500, '2027-02-12'],
  ['Clinic booking system', 'Larkfield Dental', 'new', 24000, '2027-03-05'],
  ['Autumn menu launch kit', 'Copper Kettle Cafes', 'new', 7200, '2027-01-29'],
  ['Fleet tracking pilot', 'Northgate Couriers', 'new', 32000, '2027-03-19'],
  ['Site safety training', 'Bramwell Construction', 'new', 11400, '2027-02-26'],
  ['Donor newsletter redesign', 'Tidewater Trust', 'new', 5800, '2026-12-15'],
  ['Showroom lighting', 'Oak & Ember Furniture', 'qualified', 27500, '2027-02-05'],
  ['Stock control rollout', 'Merrin Outdoor', 'qualified', 46000, '2027-02-19'],
  ['Payroll changeover', 'Fenwick Accounting', 'qualified', 19800, '2026-12-11'],
  ['Practice website', 'Juniper Physiotherapy', 'qualified', 12600, '2027-01-22'],
  ['Cold storage upgrade', 'Saltmarsh Seafood', 'qualified', 38500, '2027-03-12'],
  ['Regional depot fit-out', 'Harrow & Pike Logistics', 'proposal', 64000, '2027-01-28'],
  ['Annual support plan', 'Quillstone Software', 'proposal', 28800, '2027-01-15', 60],
  ['Tasting room extension', 'Vale Orchard Cider', 'proposal', 41500, '2026-12-18'],
  ['Learning portal', 'Redbrook College', 'proposal', 36000, '2027-02-09'],
  ['Solar roof, phase two', 'Greenway Energy', 'negotiation', 72000, '2027-01-08', 80],
  ['Patient records move', 'Larkfield Dental', 'negotiation', 33500, '2026-12-19'],
  ['Spring catalogue print', 'Merrin Outdoor', 'negotiation', 15900, '2027-01-13'],
  ['Head office furniture', 'Fenwick Accounting', 'won', 58000, '2026-12-17'],
  ['Till replacement', 'Copper Kettle Cafes', 'won', 24000, '2026-12-09'],
  ['Security audit', 'Quillstone Software', 'won', 13500, '2026-12-03'],
  ['Solar roof, phase one', 'Greenway Energy', 'won', 41000, '2026-11-20'],
  ['Van branding', 'Northgate Couriers', 'won', 16000, '2026-11-06'],
  ['Campus signage', 'Redbrook College', 'won', 38000, '2026-10-23'],
  ['Packing line sensors', 'Saltmarsh Seafood', 'won', 27000, '2026-10-08'],
  ['Site cabin hire', 'Bramwell Construction', 'won', 52000, '2026-09-25'],
  ['Trail map app', 'Merrin Outdoor', 'won', 12500, '2026-09-14'],
  ['Reception refresh', 'Juniper Physiotherapy', 'won', 8000, '2026-09-02'],
  ['Bottling labels', 'Vale Orchard Cider', 'won', 17500, '2026-08-21'],
  ['Route planning licence', 'Harrow & Pike Logistics', 'won', 33000, '2026-08-07'],
  ['Fundraising site', 'Tidewater Trust', 'won', 21000, '2026-07-16'],
  ['Workshop extraction', 'Oak & Ember Furniture', 'won', 46000, '2026-06-26'],
  ['Staff handbook', 'Copper Kettle Cafes', 'won', 14000, '2026-06-10'],
  ['Meter dashboard', 'Greenway Energy', 'won', 28000, '2026-05-22'],
  ['Imaging room fit-out', 'Larkfield Dental', 'won', 19000, '2026-05-08'],
  ['Tax season cover', 'Fenwick Accounting', 'won', 22000, '2026-04-24'],
  ['Library catalogue', 'Redbrook College', 'won', 15000, '2026-04-15'],
  ['Event stand', 'Vale Orchard Cider', 'won', 9500, '2026-04-02'],
  ['Crane inspection plan', 'Bramwell Construction', 'won', 31000, '2026-03-18'],
  ['Delivery app update', 'Northgate Couriers', 'won', 24500, '2026-02-20'],
  ['Freezer monitoring', 'Saltmarsh Seafood', 'won', 12000, '2026-02-05'],
  ['Server room move', 'Quillstone Software', 'won', 18000, '2026-01-21'],
  ['Second depot survey', 'Northgate Couriers', 'lost', 29000, '2026-12-10', null, 'proposal'],
  ['Loyalty card scheme', 'Copper Kettle Cafes', 'lost', 16500, '2026-11-12', null, 'negotiation'],
  ['Exhibition build', 'Oak & Ember Furniture', 'lost', 34000, '2026-09-30', null, 'proposal'],
  ['Hydro pool controls', 'Juniper Physiotherapy', 'lost', 21500, '2026-08-13', null, 'qualified'],
  ['Heat pump trial', 'Greenway Energy', 'lost', 48000, '2026-06-04', null, 'qualified'],
  ['Alumni database', 'Redbrook College', 'lost', 13000, '2026-04-09', null, 'new'],
].map(([name, org, st, value, close, prob, last], id) => ({ id, name, org, stage: st, value, close, prob: prob || stage(st).prob, last }));

const FOLLOWUPS = [
  ['Send the revised cider room quote', 'Tasting room extension', '2026-12-17'],
  ['Chase signed data agreement', 'Patient records move', '2026-12-19'],
  ['Call back about January payroll dates', 'Priya Nair', '2026-12-21'],
  ['Confirm the roof survey time', 'Solar roof, phase two', '2026-12-22'],
  ['Email the support plan options', 'Annual support plan', '2026-12-22'],
  ['Book a visit to the new depot', 'Regional depot fit-out', '2026-12-29'],
  ['Check the print proof arrived', 'Spring catalogue print', '2027-01-04'],
  ['Share two college case studies', 'Learning portal', '2027-01-05'],
];
const ACTIVITY = [
  ['call', 'Talked through panel layout and start date', 'Solar roof, phase two', '10:40'],
  ['stage', 'Moved from Proposal to Negotiation', 'Patient records move', '09:15'],
  ['email', 'Sent the updated price list', 'Stock control rollout', 'Yesterday'],
  ['note', 'Wants delivery before the spring season', 'Spring catalogue print', 'Yesterday'],
  ['stage', 'Moved from Negotiation to Won', 'Head office furniture', '17 Dec'],
  ['call', 'Asked for a second quote with cold storage', 'Cold storage upgrade', '16 Dec'],
  ['email', 'Introduced by Tom at Greenway Energy', 'Marcus Bell', '15 Dec'],
  ['stage', 'Moved from New to Qualified', 'Showroom lighting', '14 Dec'],
  ['note', 'Budget is agreed until the end of March', 'Learning portal', '11 Dec'],
  ['stage', 'Moved from Proposal to Lost', 'Second depot survey', '10 Dec'],
];
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const money = n => '$' + Math.round(n).toLocaleString('en-US');
const short = n => n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : n >= 1000 ? '$' + +(n / 1000).toFixed(1) + 'K' : '$' + n;
const day = iso => { const [y, m, d] = iso.split('-'); return `${+d} ${MONTHS[m - 1]}` + (y === '2026' ? '' : ` ${y}`); };
const isOpen = d => !['won', 'lost'].includes(d.stage);
const isLate = d => isOpen(d) && d.close < TODAY;
const sum = (list, f) => list.reduce((t, x) => t + f(x), 0);
const expected = list => sum(list, d => d.value * d.prob / 100);

function figures() {
  const won = DEALS.filter(d => d.stage === 'won');
  const months = MONTHS.map((name, i) => {
    const inMonth = won.filter(d => +d.close.slice(5, 7) === i + 1);
    return { name, revenue: sum(inMonth, d => d.value), count: inMonth.length };
  });
  const open = DEALS.filter(isOpen);
  const order = ['new', 'qualified', 'proposal', 'negotiation', 'won'];
  const reached = order.map((id, i) => {
    const list = DEALS.filter(d => order.indexOf(d.stage === 'lost' ? d.last || 'new' : d.stage) >= i);
    return { ...stage(id), value: sum(list, d => d.value), count: list.length };
  });
  const byStage = order.slice(0, 4).map(id => {
    const list = open.filter(d => d.stage === id);
    return { ...stage(id), value: sum(list, d => d.value), expected: expected(list), count: list.length };
  });
  return { months, now: months[11], last: months[10], open, openValue: sum(open, d => d.value), expected: expected(open), reached, byStage, late: open.filter(isLate).length };
}

const PATHS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  organizations: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M10 21v-5h4v5"/>',
  contacts: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4.5a4 4 0 0 1 0 7M18 14.5a7 7 0 0 1 4 6.5"/>',
  deals: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  pipeline: '<rect x="3" y="3" width="5" height="18" rx="1.5"/><rect x="10" y="3" width="5" height="12" rx="1.5"/><rect x="17" y="3" width="4" height="7" rx="1.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  call: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', note: '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h5"/>', stage: '<path d="M4 12h15M13 6l6 6-6 6"/>',
};
const icon = (n, size = 18) => `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[n]}</svg>`;
const nav = () => ['dashboard', 'organizations', 'contacts', 'deals', 'pipeline'].map(id => {
  const live = id === 'dashboard' || id === 'pipeline';
  return `<a class="nav-item" ${live ? `href="#${id}" data-nav="${id}"` : 'aria-disabled="true" title="Not part of this mockup"'}>${icon(id)}<span>${id[0].toUpperCase() + id.slice(1)}</span></a>`;
}).join('');
const late = () => `<span class="late">${icon('clock', 13)}Late</span>`;

function followups() {
  const groups = [['Overdue', d => d < TODAY], ['Due today', d => d === TODAY], ['Upcoming', d => d > TODAY]];
  return groups.map(([title, test], i) => `<h3 class="group g${i}">${title}</h3><ul class="list">` + FOLLOWUPS.filter(f => test(f[2])).map(f =>
    `<li><label class="task"><input type="checkbox"><span><b>${f[0]}</b><small>${f[1]}</small></span><time class="num ${i ? '' : 'over'}">${day(f[2])}</time></label></li>`).join('') + '</ul>').join('');
}
const activity = (n = 10) => '<ul class="list feed">' + ACTIVITY.slice(0, n).map(a =>
  `<li><i class="kind ${a[0]}">${icon(a[0], 15)}</i><span><b>${a[1]}</b><small>${a[2]}</small></span><time>${a[3]}</time></li>`).join('') + '</ul>';

// Charts
const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true;
const tipStyle = document.createElement('style');
tipStyle.textContent = '.tip{position:fixed;z-index:9;pointer-events:none;background:#073B4C;color:#fff;border-radius:8px;padding:8px 11px;font:500 13px "Instrument Sans",sans-serif;box-shadow:0 6px 18px rgba(7,59,76,.22)}.tip b{display:block;font:600 14px "JetBrains Mono",monospace}.onmid .tip{background:#fff;color:#073B4C}';
document.head.append(tipStyle); document.body.append(tip);
document.addEventListener('mousemove', e => {
  const t = e.target.closest?.('[data-tip]');
  document.querySelectorAll('.hot').forEach(x => x.classList.remove('hot'));
  if (!t) { tip.hidden = true; return; }
  const [a, b] = t.dataset.tip.split('|');
  tip.innerHTML = `<b>${a}</b>${b}`; tip.hidden = false; t.classList.add('hot');
  tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = e.clientY - 54 + 'px';
});

function lineChart(el, o) {
  const m = figures().months, W = el.clientWidth, H = o.height, L = 46, R = 26, T = 26, B = 28;
  if (W < 100) return;
  const max = 100000, x = i => L + i * (W - L - R) / 11, y = v => T + (1 - v / max) * (H - T - B);
  const pts = m.map((p, i) => `${x(i)},${y(p.revenue)}`).join(' L');
  const labelled = [11, m.reduce((b, p, i) => i < 11 && p.revenue > m[b].revenue ? i : b, 0)];
  el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Revenue won by month in 2026: ${m.map(p => p.name + ' ' + money(p.revenue)).join(', ')}">
    ${[0, 25000, 50000, 75000, 100000].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="${o.grid}"/><text x="${L - 10}" y="${y(v) + 4}" text-anchor="end" class="axis num" fill="${o.muted}">${v ? short(v) : '$0'}</text>`).join('')}
    ${m.map((p, i) => `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" class="axis" fill="${o.muted}">${p.name}</text>`).join('')}
    ${o.area ? `<path d="M${x(0)},${y(0)} L${pts} L${x(11)},${y(0)}Z" fill="${o.area}"/>` : ''}
    <path d="M${pts}" fill="none" stroke="${o.line}" stroke-width="${o.width || 2.5}" stroke-linejoin="round" stroke-linecap="round"/>
    ${m.map((p, i) => `<g class="pt" data-tip="${money(p.revenue)}|${p.name} 2026"><rect x="${x(i) - (W - L - R) / 22}" y="${T}" width="${(W - L - R) / 11}" height="${H - T - B}" fill="transparent"/><circle cx="${x(i)}" cy="${y(p.revenue)}" r="${i === 11 ? 6 : 4}" fill="${i === 11 ? o.end || o.line : o.line}" stroke="${o.surface}" stroke-width="2"/></g>`).join('')}
    ${labelled.map(i => `<text x="${Math.min(x(i), W - 32)}" y="${y(m[i].revenue) - 12}" text-anchor="middle" class="num mark" fill="${o.ink}">${short(m[i].revenue)}</text>`).join('')}</svg>`;
}
function barChart(el, o) {
  const m = figures().months, W = el.clientWidth, H = o.height, L = 22, B = 28, T = 22, max = 3;
  if (W < 100) return;
  const step = (W - L) / 12, bw = Math.min(24, step - 6), y = v => T + (1 - v / max) * (H - T - B);
  const bar = (x, v) => { const t = y(v), b = y(0), r = 4; return `M${x},${b}V${t + r}Q${x},${t} ${x + r},${t}H${x + bw - r}Q${x + bw},${t} ${x + bw},${t + r}V${b}Z`; };
  el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Deals won by month in 2026: ${m.map(p => p.name + ' ' + p.count).join(', ')}">
    ${[0, 1, 2, 3].map(v => `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="${o.grid}"/><text x="${L - 9}" y="${y(v) + 4}" text-anchor="end" class="axis num" fill="${o.muted}">${v}</text>`).join('')}
    ${m.map((p, i) => { const x = L + i * step + (step - bw) / 2; return `<g class="pt" data-tip="${p.count} ${p.count === 1 ? 'deal' : 'deals'}|${p.name} 2026"><rect x="${L + i * step}" y="${T}" width="${step}" height="${H - T - B}" fill="transparent"/>${p.count ? `<path d="${bar(x, p.count)}" fill="${i === 11 ? o.now || o.fill : o.fill}"/>` : ''}</g><text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle" class="axis" fill="${o.muted}">${W < 340 ? p.name[0] : p.name}</text>`; }).join('')}</svg>`;
}

// Board. card(deal) and head(stage, totals) come from each mockup.
function board(el, { card, head, onChange }) {
  let dragged = null;
  const draw = () => {
    const scroll = [...el.querySelectorAll('.cards')].map(c => c.scrollTop);
    el.innerHTML = STAGES.map(s => {
      const list = DEALS.filter(d => d.stage === s.id);
      return `<section class="col" data-stage="${s.id}" aria-label="${s.name}" style="--c:${s.color};--t:${s.tint};--x:${s.text};--on:${s.on}">${head(s, { count: list.length, value: sum(list, d => d.value), expected: expected(list) })}<div class="cards" tabindex="0" aria-label="${s.name} deals">${list.map(d => `<article class="card" draggable="true" data-id="${d.id}">${card(d, s)}</article>`).join('')}</div></section>`;
    }).join('');
    el.querySelectorAll('.cards').forEach((c, i) => c.scrollTop = scroll[i] || 0);
    onChange(figures());
  };
  el.addEventListener('dragstart', e => { dragged = +e.target.dataset.id; e.dataTransfer.setData('text/plain', dragged); e.target.classList.add('dragging'); });
  el.addEventListener('dragend', draw);
  el.addEventListener('dragover', e => { if (e.target.closest('.col')) e.preventDefault(); });
  el.addEventListener('drop', e => {
    const col = e.target.closest('.col'); if (!col || dragged === null) return; e.preventDefault();
    const next = [...col.querySelectorAll('.card')].find(c => +c.dataset.id !== dragged && e.clientY < c.getBoundingClientRect().top + c.offsetHeight / 2);
    const deal = DEALS.splice(DEALS.findIndex(d => d.id === dragged), 1)[0], to = col.dataset.stage;
    if (deal.stage !== to) {
      if (to === 'lost') deal.last = deal.stage === 'won' ? 'negotiation' : deal.stage;
      if (!['won', 'lost'].includes(to)) deal.close = deal.expected || deal.close;
      else { if (isOpen(deal)) deal.expected = deal.close; deal.close = TODAY; }
      deal.stage = to; deal.prob = stage(to).prob;
    }
    DEALS.splice(next ? DEALS.findIndex(d => d.id === +next.dataset.id) : DEALS.length, 0, deal);
    dragged = null; draw();
  });
  draw();
}
function start(render) {
  const show = () => {
    const id = location.hash === '#pipeline' ? 'pipeline' : 'dashboard';
    document.querySelectorAll('[data-view]').forEach(v => v.hidden = v.dataset.view !== id);
    document.querySelectorAll('[data-nav]').forEach(a => a.toggleAttribute('aria-current', a.dataset.nav === id));
    document.body.dataset.page = id; scrollTo(0, 0); render(id);
  };
  addEventListener('hashchange', show); new ResizeObserver(() => document.body.clientWidth && render(document.body.dataset.page)).observe(document.body);
  document.fonts.ready.then(show);
}
