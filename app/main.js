// Entry point: hash routing between the board (#/) and a deal page
// (#/deal/<id>), plus the filter toolbar state. No network, no storage —
// the board is a pure function of data.js and the controls below.

import { deals, CHECKED_AT } from "./data.js";
import { boardView, dealView, listSummary } from "./views.js";
import { checkedLabel } from "./format.js";

const app = document.getElementById("app");

const state = { query: "", category: "All", store: "All", minPct: 0, sort: "best", picks: new Set() };

function options(values, current) {
  return values
    .map((v) => `<option value="${v}"${v === current ? " selected" : ""}>${v}</option>`)
    .join("");
}

function toolbar() {
  const categories = ["All", ...new Set(deals.map((d) => d.category))];
  const stores = ["All", ...new Set(deals.map((d) => d.store))];
  return `<form class="toolbar" id="filters">
    <label>Search <input type="search" id="q" placeholder="e.g. Dyson, TV, mixer" value="${state.query}"></label>
    <label>Category <select id="cat">${options(categories, state.category)}</select></label>
    <label>Store <select id="store">${options(stores, state.store)}</select></label>
    <label>Discount <select id="minpct">
      <option value="0"${state.minPct === 0 ? " selected" : ""}>Any</option>
      <option value="25"${state.minPct === 25 ? " selected" : ""}>25% or more</option>
      <option value="40"${state.minPct === 40 ? " selected" : ""}>40% or more</option>
      <option value="50"${state.minPct === 50 ? " selected" : ""}>50% or more</option>
    </select></label>
    <label>Sort <select id="sort">
      <option value="best"${state.sort === "best" ? " selected" : ""}>Best deals first</option>
      <option value="pct-desc"${state.sort === "pct-desc" ? " selected" : ""}>Biggest discount %</option>
      <option value="saving-desc"${state.sort === "saving-desc" ? " selected" : ""}>Biggest $ saving</option>
      <option value="price-asc"${state.sort === "price-asc" ? " selected" : ""}>Lowest price</option>
      <option value="ends-asc"${state.sort === "ends-asc" ? " selected" : ""}>Ending soonest</option>
    </select></label>
  </form>`;
}

function renderBoard() {
  app.innerHTML = toolbar() + boardView(deals, state);
  const on = (id, key, parse = (v) => v) =>
    document.getElementById(id).addEventListener("input", (e) => {
      state[key] = parse(e.target.value);
      const pos = e.target.selectionStart;
      renderBoard();
      const el = document.getElementById(id);
      el.focus();
      if (pos != null && el.setSelectionRange) el.setSelectionRange(pos, pos);
    });
  on("q", "query");
  on("cat", "category");
  on("store", "store");
  on("minpct", "minPct", Number);
  on("sort", "sort");
  document.getElementById("filters").addEventListener("submit", (e) => e.preventDefault());
  const clear = document.getElementById("clear-filters");
  if (clear) {
    clear.addEventListener("click", (e) => {
      e.preventDefault();
      Object.assign(state, { query: "", category: "All", store: "All", minPct: 0, sort: "best" });
      renderBoard();
    });
  }
}

function route() {
  const hash = location.hash || "#/";
  const m = hash.match(/^#\/deal\/(.+)$/);
  if (m) {
    const deal = deals.find((d) => d.id === m[1]);
    app.innerHTML = deal
      ? dealView(deal, state.picks.has(deal.id), listSummary(deals, state.picks))
      : `<p class="empty">Deal not found. <a href="#/">Back to all deals</a></p>`;
  } else {
    renderBoard();
  }
  document.body.classList.toggle("has-picks", state.picks.size > 0);
  window.scrollTo(0, 0);
}

// Savings calculator: ticking "Add to my list" updates the totals bar
// in place (no re-render, so scroll and focus stay put). Delegated, so
// it survives board re-renders from the filters.
function syncListbar() {
  const wrap = document.getElementById("listbar-wrap");
  if (wrap) wrap.innerHTML = listSummary(deals, state.picks);
  document.body.classList.toggle("has-picks", state.picks.size > 0);
}

document.addEventListener("change", (e) => {
  const box = e.target.closest(".pick-box");
  if (!box) return;
  if (box.checked) state.picks.add(box.dataset.pick);
  else state.picks.delete(box.dataset.pick);
  syncListbar();
});

document.addEventListener("click", (e) => {
  if (!e.target.closest("#clear-list")) return;
  state.picks.clear();
  document.querySelectorAll(".pick-box").forEach((b) => { b.checked = false; });
  syncListbar();
});

document.getElementById("checked-note").textContent =
  `${deals.length} deals · ${checkedLabel(CHECKED_AT)} · every price names its source`;

window.addEventListener("hashchange", route);
route();
