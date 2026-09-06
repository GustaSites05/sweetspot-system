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

export const WHATSAPP_NUMBER = "5521976787202";

const FACTORS: Record<string, Record<string, number>> = {
  KG: { KG: 1, G: 1000 },
  G: { G: 1, KG: 0.001 },
  L: { L: 1, ML: 1000 },
  ML: { ML: 1, L: 0.001 },
  UNIDADE: { UNIDADE: 1 },
};


/** Converte `value` de `from` para `to`. Retorna null se incompatível. */
export const convertUnit = (value: number, from: string, to: string): number | null => {
  const factor = FACTORS[from]?.[to];
  return factor === undefined ? null : value * factor;
};

export const unitsCompatible = (a: string, b: string) => FACTORS[a]?.[b] !== undefined;

