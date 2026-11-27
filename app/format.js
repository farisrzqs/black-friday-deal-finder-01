// Money, discount and verdict helpers shared by the board and the deal page.

export function money(n) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
}

export function discountPct(deal) {
  return Math.round((1 - deal.price / deal.was) * 100);
}

export function saving(deal) {
  return deal.was - deal.price;
}

// A simple, explainable deal score: the discount percentage, plus a small
// bonus when the verdict says the price is a genuine low, minus a penalty
// when the headline saving is inflated. Used only to order "best first".
const VERDICT_BONUS = { "new-low": 12, strong: 6, good: 2, routine: 0, small: -4, inflated: -10 };

export function dealScore(deal) {
  return discountPct(deal) + (VERDICT_BONUS[deal.verdict] ?? 0);
}

export const VERDICT_LABEL = {
  "new-low": "New low",
  strong: "Strong price",
  good: "Good deal",
  routine: "Routine sale",
  inflated: "Inflated “was”",
  small: "Small cut",
};

export function checkedLabel(iso) {
  const d = new Date(iso);
  const day = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  return "Price checked " + day;
}

export function esc(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
