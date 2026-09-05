export const BRL = (value: number | null | undefined) =>
  (Number(value) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const num = (value: unknown) => {
  const n = Number(String(value ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

export const fmtQty = (value: number | null | undefined) =>
  (Number(value) || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });

export const fmtDate = (iso: string | null | undefined) => {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

export const fmtTime = (t: string | null | undefined) => (t ? t.slice(0, 5) : "—");

export const UNITS = ["KG", "G", "ML", "L", "UNIDADE"] as const;
export const SLICE_SIZES = [1, 5, 15, 25, 35, 40, 55, 60, 70, 110] as const;

export const sliceKey = (layers: 1 | 2, size: number) =>
  `price_${layers}_layer_${size}_slice${size === 1 ? "" : "s"}` as const;

export const WHATSAPP_NUMBER = "5585988223100";
