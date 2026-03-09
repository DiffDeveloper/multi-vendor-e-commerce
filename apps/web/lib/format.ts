export function formatCurrency(cents: string | number, currency = "THB") {
  const value = typeof cents === "string" ? Number(cents) : cents;
  const normalized = Number.isFinite(value) ? value / 100 : 0;

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(normalized);
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}
