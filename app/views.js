// Renderers: the deal board (cards), one deal's page, and the "my list"
// savings bar. Pure functions of the deal data plus the current filter
// state — main.js owns the state, including which deals are picked.

import { money, discountPct, saving, dealScore, VERDICT_LABEL, checkedLabel, esc } from "./format.js";

function verdictChip(deal) {
  return `<span class="chip verdict-${deal.verdict}">${VERDICT_LABEL[deal.verdict]}</span>`;
}

const MONTHS = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };

// "Nov 28" -> 1128, so ends-asc sorts soonest first; no end date goes last.
function endsKey(deal) {
  const m = /^([A-Z][a-z]{2}) (\d{1,2})$/.exec(deal.ends || "");
  return m ? MONTHS[m[1]] * 100 + Number(m[2]) : 9999;
}

function alsoAtLine(deal) {
  if (!deal.alsoAt || !deal.alsoAt.length) return "";
  const parts = deal.alsoAt.map((a) => `${esc(a.store)} ${money(a.price)}`).join(" · ");
  return `<p class="also">Also at ${parts}</p>`;
}

// The savings-calculator tick box on every card and deal page. main.js
// listens for changes on ".pick" and keeps the totals bar in sync.
function pickBox(deal, picked) {
  return `<label class="pick"><input type="checkbox" class="pick-box" data-pick="${deal.id}"${picked ? " checked" : ""}> Add to my list</label>`;
}

export function dealCard(deal, picked = false) {
  const pct = discountPct(deal);
  return `<article class="card">
    <div class="card-top">
      <span class="store">${esc(deal.store)}</span>
      <span class="pct">−${pct}%</span>
    </div>
    <h3><a href="#/deal/${deal.id}">${esc(deal.title)}</a></h3>
    <p class="prices"><span class="price">${money(deal.price)}</span> <s>${money(deal.was)}</s> <span class="save">save ${money(saving(deal))}</span></p>
    <p class="chips">${verdictChip(deal)}<span class="chip plain">${esc(deal.category)}</span>${deal.ends ? `<span class="chip plain">Ends ${esc(deal.ends)}</span>` : ""}</p>
    ${alsoAtLine(deal)}
    <p class="meta">${checkedLabel(deal.checked)} · ${esc(deal.source)}</p>
    <p class="actions"><a class="btn" href="${esc(deal.url)}" target="_blank" rel="noopener">See it at ${esc(deal.store)}</a> <a class="details" href="#/deal/${deal.id}">Details</a></p>
    ${pickBox(deal, picked)}
  </article>`;
}

// Totals for the picked deals: what you'd pay, what it would normally
// cost, and the saving in dollars and percent. Empty string when the
// list is empty, so the bar only appears once something is picked.
export function listSummary(deals, picks) {
  const chosen = deals.filter((d) => picks.has(d.id));
  if (!chosen.length) return "";
  const pay = chosen.reduce((sum, d) => sum + d.price, 0);
  const normal = chosen.reduce((sum, d) => sum + d.was, 0);
  const saved = normal - pay;
  const pct = Math.round((saved / normal) * 100);
  const noun = chosen.length === 1 ? "deal" : "deals";
  return `<div class="listbar" role="status">
    <span class="listbar-main">My list: ${chosen.length} ${noun} · Pay <strong>${money(pay)}</strong> · Was ${money(normal)} · <strong class="listbar-save">You save ${money(saved)} (${pct}% off)</strong></span>
    <button type="button" class="listbar-clear" id="clear-list">Clear list</button>
  </div>`;
}

export function boardView(deals, state) {
  const shown = deals.filter((d) => {
    if (state.category !== "All" && d.category !== state.category) return false;
    if (state.store !== "All" && d.store !== state.store) return false;
    if (discountPct(d) < state.minPct) return false;
    if (state.query) {
      const hay = (d.title + " " + d.store + " " + d.category).toLowerCase();
      if (!hay.includes(state.query.toLowerCase())) return false;
    }
    return true;
  });
  const sorted = [...shown].sort((a, b) => {
    if (state.sort === "price-asc") return a.price - b.price;
    if (state.sort === "saving-desc") return saving(b) - saving(a);
    if (state.sort === "pct-desc") return discountPct(b) - discountPct(a);
    if (state.sort === "ends-asc") return endsKey(a) - endsKey(b);
    return dealScore(b) - dealScore(a);
  });
  const cards = sorted.map((d) => dealCard(d, state.picks.has(d.id))).join("");
  const empty = `<p class="empty">No deals match those filters. <a href="#/" id="clear-filters">Clear filters</a></p>`;
  return `<p class="count">${sorted.length} of ${deals.length} deals</p>
    <section class="grid">${cards || empty}</section>
    <div id="listbar-wrap">${listSummary(deals, state.picks)}</div>`;
}

export function dealView(deal, picked = false, summaryHtml = "") {
  const pct = discountPct(deal);
  const others = (deal.alsoAt || [])
    .map((a) => `<tr><td>${esc(a.store)}</td><td>${money(a.price)}</td><td>${a.price < deal.price ? "cheaper here" : a.price > deal.price ? "more here" : "same price"}</td></tr>`)
    .join("");
  const compare = others
    ? `<h2>Same product at other stores</h2>
       <table class="compare"><thead><tr><th>Store</th><th>Price</th><th>vs this deal</th></tr></thead>
       <tbody><tr><td>${esc(deal.store)} (this deal)</td><td>${money(deal.price)}</td><td>—</td></tr>${others}</tbody></table>`
    : "";
  return `<p class="crumb"><a href="#/">← All deals</a></p>
  <article class="detail">
    <p class="chips"><span class="chip plain">${esc(deal.store)}</span><span class="chip plain">${esc(deal.category)}</span>${verdictChip(deal)}</p>
    <h1>${esc(deal.title)}</h1>
    <p class="prices big"><span class="price">${money(deal.price)}</span> <s>${money(deal.was)}</s> <span class="pct">−${pct}%</span> <span class="save">you save ${money(saving(deal))}</span></p>
    <h2>Is it really a deal?</h2>
    <p>${esc(deal.note)}</p>
    ${compare}
    <h2>Where this price came from</h2>
    <ul class="facts">
      <li>${checkedLabel(deal.checked)} — read at: ${esc(deal.source)}</li>
      ${deal.ends ? `<li>Sale ends: ${esc(deal.ends)} (2026)</li>` : ""}
      <li>Prices move during Black Friday weekend; the store page is the live price.</li>
    </ul>
    <p class="actions"><a class="btn big" href="${esc(deal.url)}" target="_blank" rel="noopener">Open at ${esc(deal.store)}</a></p>
    ${pickBox(deal, picked)}
  </article>
  <div id="listbar-wrap">${summaryHtml}</div>`;
}
