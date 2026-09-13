import { BRL, WHATSAPP_NUMBER, fmtDate, fmtTime } from "./format";

export type OtherItem = { nome: string; valor: number };

export type BudgetItemLike = {
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  has_filling: boolean;
  has_dough: boolean;
  has_flavor: boolean;
  has_additional: boolean;
  filling_selections: unknown;
  dough_selection: unknown;
  flavor_selection: unknown;
  additional_selection: unknown;
};

export type BudgetLike = {
  event_date: string | null;
  event_time: string | null;
  event_location: string | null;
  payment_method: string | null;
  total_value: number;
  other_items: unknown;
  customer_name?: string | null;
};

const asArray = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const asObj = <T,>(v: unknown): T | null =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as T) : null;

export function buildBudgetMessage(budget: BudgetLike, items: BudgetItemLike[]): string {
  const lines: string[] = ["Olá!", "", "📋 ORÇAMENTO"];
  if (budget.customer_name) lines.push(`Cliente: ${budget.customer_name}`);

  const hasEvent = budget.event_date || budget.event_time || budget.event_location;
  if (hasEvent) {
    lines.push("", "📅 Evento");
    if (budget.event_date) lines.push(`Data: ${fmtDate(budget.event_date)}`);
    if (budget.event_time) lines.push(`Hora: ${fmtTime(budget.event_time)}`);
    if (budget.event_location) lines.push(`Local: ${budget.event_location}`);
  }

  if (items.length) {
    lines.push("", "🍰 PRODUTOS");
    for (const it of items) {
      lines.push(
        `${it.product_name} - Quantidade: ${it.quantity} | Valor Unitário: ${BRL(it.unit_price)}`,
      );

      if (it.has_filling) {
        const fills = asArray<{ layer: number; filling_name: string }>(it.filling_selections);
        for (const f of fills) {
          if (f?.filling_name) lines.push(`  - Recheio Camada ${f.layer}: ${f.filling_name}`);
        }
      }
      if (it.has_dough) {
        const d = asObj<{ dough_name: string }>(it.dough_selection);
        if (d?.dough_name) lines.push(`  - Massa: ${d.dough_name}`);
      }
      if (it.has_flavor) {
        const list = Array.isArray(it.flavor_selection)
          ? asArray<{ flavor_name: string }>(it.flavor_selection)
          : [asObj<{ flavor_name: string }>(it.flavor_selection)].filter(Boolean as unknown as (v: unknown) => boolean) as { flavor_name: string }[];
        const names = list.map((f) => f?.flavor_name).filter(Boolean);
        if (names.length === 1) lines.push(`  - Sabor: ${names[0]}`);
        else if (names.length > 1) lines.push(`  - Sabores: ${names.join(", ")}`);
      }
      if (it.has_additional) {
        const a = asObj<{
          additional_name: string;
          slice_size: number;
          layers: number;
          price: number;
        }>(it.additional_selection);
        if (a?.additional_name) {
          lines.push(
            `  - Adicional: ${a.additional_name} - ${a.slice_size} fatias - ${a.layers} camada(s) - ${BRL(a.price)}`,
          );
        }
      }
    }
  }

  const others = asArray<OtherItem>(budget.other_items).filter((o) => o && o.nome);
  if (others.length) {
    lines.push("", "➕ ADICIONAIS/OUTROS");
    for (const o of others) lines.push(`${o.nome}: ${BRL(Number(o.valor))}`);
  }

  lines.push("", `💰 TOTAL: ${BRL(budget.total_value)}`);
  if (budget.payment_method) lines.push(`💳 Forma de Pagamento: ${budget.payment_method}`);
  lines.push("", "Obrigado! 🙏");

  return lines.join("\n");
}

export type RecipeMessageInput = {
  name: string;
  yield: number;
  total_cost: number;
  unit_price: number;
  profit: number;
  profit_margin: number;
  ingredients: { item_name: string; quantity_used: number; unit_used?: string; cost: number }[];
};

export function buildRecipeMessage(r: RecipeMessageInput): string {
  const unitCost = r.yield > 0 ? r.total_cost / r.yield : 0;
  const lines: string[] = [
    "Olá! 👋",
    "",
    `📋 RECEITA: ${r.name}`,
    "",
    `🥘 Rendimento: ${r.yield} unidades`,
  ];
  if (r.ingredients.length) {
    lines.push("", "📦 INGREDIENTES");
    for (const i of r.ingredients) {
      lines.push(
        `- ${i.item_name}: ${i.quantity_used} ${i.unit_used ?? ""}`.trimEnd() + ` - ${BRL(i.cost)}`,
      );
    }
  }
  lines.push(
    "",
    "💰 CUSTOS",
    `Custo Total: ${BRL(r.total_cost)}`,
    `Custo por Unidade: ${BRL(unitCost)}`,
    `Margem: ${Number(r.profit_margin).toFixed(2)}%`,
    "",
    `💵 PREÇO SUGERIDO: ${BRL(r.unit_price)}`,
    `💵 LUCRO POR UNIDADE: ${BRL(r.profit)}`,
    "",
    "Obrigado! 🙏",
  );
  return lines.join("\n");
}

export function openWhatsApp(message: string) {
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank");
}

