'use strict'
const byId = id => document.getElementById(id)
const number = (value, digits = 0) => value.toLocaleString('en-IN', {minimumFractionDigits: digits, maximumFractionDigits: digits})
const money = value => '₹' + number(value, 2)
const compact = value => '₹' + (Math.abs(value) >= 1e7 ? number(value / 1e7, 2) + ' Cr' : Math.abs(value) >= 1e5 ? number(value / 1e5, 2) + ' L' : number(value))
const percent = value => number(value, 1) + '%'
const signed = (value, suffix) => (value > 0 ? '+' : '') + number(value, 1) + suffix
const fields = ['year', 'month', 'category', 'region', 'channel']
const categories = [...new Set(DATA.products.map(product => product[0]))]
const choices = [DATA.fy.map(year => 'FY ' + year), DATA.months, ['All categories', ...categories], ['All regions', ...DATA.regions], ['All channels', ...DATA.channels]]
const defaults = [3, 7, 0, 0, 0]
for (const [index, field] of fields.entries()) {
  choices[index].forEach((label, value) => byId(field).add(new Option(label, value, value === defaults[index])))
  byId(field).value = String(defaults[index])
}

function group(rows, column) {
  const result = new Map()
  for (const row of rows) {
    const key = row[column]
    if (!result.has(key)) result.set(key, [])
    result.get(key).push(row)
  }
  return result
}

function totals(rows = []) {
  let units = 0, gross = 0, promo = 0, cost = 0, mrp = 0
  for (const [, , , , , qty, retail, invoice, discount, cogs] of rows) {
    units += qty
    gross += qty * invoice
    promo += qty * discount
    cost += qty * cogs
    mrp += qty * retail
  }
  const net = gross - promo
  const profit = net - cost
  return {units, net, profit, margin: net ? profit / net * 100 : 0, promo: gross ? promo / gross * 100 : 0, price: units ? net / units : 0, cost: units ? cost / units : 0, mrp: units ? mrp / units : 0}
}

function bar(label, amount, width, color = '') {
  return '<div class="bar"><span>' + label + '</span><div class="track" aria-hidden="true"><i class="' + color + '" style="width:' + Math.max(0, Math.min(100, width)) + '%"></i></div><strong>' + amount + '</strong></div>'
}

function metric(label, formatted, delta, suffix, lowerIsBetter = false) {
  const direction = Math.abs(delta) < .05 ? '' : (lowerIsBetter ? delta < 0 : delta > 0) ? 'positive' : 'negative'
  const change = delta === null ? 'Prior FY unavailable' : signed(delta, suffix) + ' vs prior FY'
  return '<div class="kpi"><span>' + label + '</span><strong>' + formatted + '</strong><div class="flag ' + direction + '">' + change + '</div></div>'
}

function pricingAction(item) {
  const {current, previous} = item
  if (current.margin < 12) {
    const floor = current.cost / .88
    return {rank: 1, label: 'Below margin floor', evidence: percent(current.margin) + ' gross margin against a 12% floor. A net unit price of ' + money(floor) + ' would reach the floor at current unit cost.', action: 'Review trade terms and validate demand at the proposed net price before changing MRP.', owner: 'Pricing + Finance'}
  }
  if (previous && current.cost / previous.cost - current.price / previous.price > .03) {
    return {rank: 2, label: 'Cost outpacing price', evidence: 'Unit cost ' + signed((current.cost / previous.cost - 1) * 100, '%') + ' vs net price ' + signed((current.price / previous.price - 1) * 100, '%') + ' YoY.', action: 'Review supplier cost drivers and model a net price increase for the selected channel mix.', owner: 'Procurement + Pricing'}
  }
  if (current.promo > 13 && (!previous || current.margin < previous.margin)) {
    return {rank: 3, label: 'Promotion pressure', evidence: percent(current.promo) + ' of gross invoice sales spent on promotions' + (previous ? ', with margin ' + signed(current.margin - previous.margin, ' pp') + ' YoY.' : '.'), action: 'Test a smaller discount in matched outlets and compare incremental units and gross profit.', owner: 'Trade Marketing'}
  }
  if (previous && current.units < previous.units * .95) {
    return {rank: 4, label: 'Volume decline', evidence: 'Units ' + signed((current.units / previous.units - 1) * 100, '%') + ' vs the same prior FY window.', action: 'Check availability and competitor shelf pricing before changing trade terms.', owner: 'Sales + Category'}
  }
  return null
}

function renderStory(current, previous, flagged) {
  const priority = flagged[0]
  const unitChange = (now, before) => (now / before - 1) * 100
  const movement = (value, noun) => Math.abs(value) < .05 ? noun + ' held steady' : noun + (value > 0 ? ' rose ' : ' fell ') + number(Math.abs(value), 1) + '%'
  const salesChange = previous && unitChange(current.net, previous.net)
  const marginChange = previous && current.margin - previous.margin
  byId('story-title').textContent = !previous ? 'Establish the pricing baseline' :
    salesChange >= .05 && marginChange < -.05 ? 'Sales grew while margin narrowed' :
    salesChange < -.05 && marginChange >= .05 ? 'Margin improved as sales declined' :
    'Gross margin ' + (marginChange >= .05 ? 'improved' : marginChange < -.05 ? 'narrowed' : 'held steady') + ' at ' + percent(current.margin)
  byId('story-result').textContent = previous ?
    movement(salesChange, 'Net sales') + ' to ' + compact(current.net) + '. Gross margin was ' + percent(current.margin) + ' (' + signed(marginChange, ' pp') + ' YoY).' :
    compact(current.net) + ' in net sales at ' + percent(current.margin) + ' gross margin. This is the earliest FY in the dataset.'
  byId('story-driver').textContent = previous ?
    'Net price per unit ' + signed(unitChange(current.price, previous.price), '%') + ', unit cost ' + signed(unitChange(current.cost, previous.cost), '%') + ' and volume ' + signed(unitChange(current.units, previous.units), '%') + ' YoY. Weighted unit values reflect the sales mix.' :
    'Average net price was ' + money(current.price) + ' and unit cost was ' + money(current.cost) + '. Promotions accounted for ' + percent(current.promo) + ' of gross invoice sales.'
  byId('story-action').textContent = priority ?
    priority.product[1] + ' · ' + priority.alert.label.toLowerCase() + '. ' + priority.alert.action :
    'No SKU met the intervention thresholds. Review the same metrics at the next close.'
}

let displayed = []
function render() {
  const [year, month, category, region, channel] = fields.map(name => Number(byId(name).value))
  const filtered = DATA.rows.filter(([, m, r, c, i]) => m <= month && (!category || DATA.products[i][0] === categories[category - 1]) && (!region || r === region - 1) && (!channel || c === channel - 1))
  const years = group(filtered, 0)
  const currentRows = years.get(year)
  const current = totals(currentRows)
  const previous = year ? totals(years.get(year - 1)) : null
  const delta = key => previous ? current[key] - previous[key] : null
  const growth = key => previous && previous[key] ? (current[key] / previous[key] - 1) * 100 : null
  const windowLabel = month === 0 ? 'Apr' : 'Apr–' + DATA.months[month]
  byId('scope').textContent = 'FY ' + DATA.fy[year] + '  /  ' + windowLabel
  byId('comparison').textContent = 'Net sales · same ' + windowLabel + ' window across all four FYs'
  byId('kpis').innerHTML = [
    metric('Net sales', compact(current.net), growth('net'), '%'),
    metric('Gross profit', compact(current.profit), growth('profit'), '%'),
    metric('Gross margin', percent(current.margin), delta('margin'), ' pp'),
    metric('Net price / unit', money(current.price), growth('price'), '%'),
    metric('Promotion rate', percent(current.promo), delta('promo'), ' pp', true)
  ].join('')
  const yearTotals = DATA.fy.map((_, index) => totals(years.get(index)).net)
  const max = Math.max(...yearTotals)
  byId('bars').innerHTML = yearTotals.map((value, index) => bar('FY ' + DATA.fy[index], compact(value), value / max * 100, index === year ? 'active' : '')).join('')
  byId('categories').innerHTML = categories.filter((_, index) => !category || index === category - 1).map(name => {
    const margin = totals(currentRows.filter(row => DATA.products[row[4]][0] === name)).margin
    return bar(name, percent(margin), margin, margin < 12 ? 'low' : 'active')
  }).join('')
  const monthly = [...group(currentRows, 1).entries()].map(([index, rows]) => ({index, ...totals(rows)}))
  const monthlyMax = Math.max(...monthly.map(item => item.net))
  byId('trend').innerHTML = '<div class="trend">' + monthly.map(item => '<div class="month"><strong>' + compact(item.net) + '</strong><i aria-hidden="true" style="height:' + item.net / monthlyMax * 100 + '%"></i><b>' + DATA.months[item.index] + '</b><span>' + percent(item.margin) + ' GM</span></div>').join('') + '</div>'
  const priorProducts = group(years.get(year - 1) || [], 4)
  displayed = [...group(currentRows, 4)].map(([id, rows]) => ({
    product: DATA.products[id], current: totals(rows), previous: year ? totals(priorProducts.get(id)) : null
  })).sort((a, b) => b.current.net - a.current.net)
  const flagged = displayed.map(item => ({...item, alert: pricingAction(item)})).filter(item => item.alert).sort((a, b) => a.alert.rank - b.alert.rank || b.current.net - a.current.net)
  renderStory(current, previous, flagged)
  const netRisk = flagged.reduce((sum, item) => sum + item.current.net, 0)
  byId('insight').textContent = flagged.length ? flagged.length + ' of ' + displayed.length + ' SKUs flagged · ' + compact(netRisk) + ' in FYTD sales across flagged SKUs.' : 'No SKUs triggered the pricing rules for this selection.'
  byId('queue').innerHTML = flagged.map(({product, alert}) => '<div class="action"><span class="tag">' + alert.label + '</span><h3>' + product[1] + ' · ' + product[2] + '</h3><p>' + alert.evidence + '</p><p><strong>Next action</strong> ' + alert.action + '</p><p class="owner">Owner · ' + alert.owner + '</p></div>').join('')
  byId('skuRows').innerHTML = displayed.map(({product, current: item, previous: prior}) =>
    '<tr><td><strong>' + product[1] + ' · ' + product[2] + '</strong><small>' + product[3] + ' · ' + product[0] + '</small></td>' +
    [number(item.units), money(item.mrp), money(item.price), money(item.cost), percent(item.promo), compact(item.net), percent(item.margin), prior ? signed(item.margin - prior.margin, ' pp') : '—'].map(value => '<td>' + value + '</td>').join('') + '</tr>'
  ).join('')
}

byId('filters').addEventListener('change', render)
byId('filters').addEventListener('reset', () => setTimeout(render, 0))
document.querySelectorAll('nav button').forEach(button => button.addEventListener('click', () => {
  byId('kpis').hidden = button.dataset.view === 'about'
  document.querySelectorAll('nav button').forEach(option => {
    const active = option === button
    option.classList.toggle('selected', active)
    option.setAttribute('aria-pressed', String(active))
    byId(option.dataset.view).hidden = !active
  })
}))

byId('download').addEventListener('click', () => {
  const header = ['Financial year', 'FYTD through', 'Category', 'Region', 'Channel', 'SKU', 'Product', 'Pack', 'Units', 'MRP INR', 'Net price INR', 'Unit cost INR', 'Promo %', 'Net sales INR', 'Margin %', 'YoY margin pp']
  const rows = displayed.map(({product, current, previous}) => [
    choices[0][byId('year').value], DATA.months[byId('month').value], product[0], choices[3][byId('region').value], choices[4][byId('channel').value], product[3], product[1], product[2], current.units, current.mrp.toFixed(2), current.price.toFixed(2), current.cost.toFixed(2), current.promo.toFixed(2), current.net.toFixed(2), current.margin.toFixed(2), previous ? (current.margin - previous.margin).toFixed(2) : ''
  ])
  const csv = [header, ...rows].map(row => row.map(value => '"' + String(value).replaceAll('"', '""') + '"').join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], {type: 'text/csv;charset=utf-8'}))
  const link = document.createElement('a')
  link.href = url
  link.download = 'fmcg-pricing-fytd.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
})
render()
