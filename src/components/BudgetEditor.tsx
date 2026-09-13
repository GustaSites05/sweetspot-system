import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Save, Send, Trash2, X } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { BRL, SLICE_SIZES, num, sliceKey } from "@/lib/format";
import { buildBudgetMessage, openWhatsApp, type OtherItem } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type NamedRow = { id: string; name: string };
type Product = { id: string; name: string; unit_price: number };
type AdditionalRow = { id: string; name: string } & Record<string, string | number>;

export type ItemDraft = {
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  additional_price: number;
  has_filling: boolean;
  has_dough: boolean;
  has_flavor: boolean;
  has_additional: boolean;
  filling_selections: { layer: number; filling_id: string; filling_name: string }[];
  dough_selection: { dough_id: string; dough_name: string } | null;
  flavor_selection: { flavor_id: string; flavor_name: string }[];
  additional_selection: {
    additional_id: string;
    additional_name: string;
    slice_size: number;
    layers: number;
    price: number;
  } | null;
};

const itemTotal = (i: ItemDraft) => (i.unit_price + i.additional_price) * i.quantity;

function normalizeFlavors(raw: unknown): ItemDraft["flavor_selection"] {
  if (Array.isArray(raw)) return raw as ItemDraft["flavor_selection"];
  if (raw && typeof raw === "object") return [raw as { flavor_id: string; flavor_name: string }];
  return [];
}

const emptyItem = (): ItemDraft => ({
  product_id: null,
  product_name: "",
  quantity: 1,
  unit_price: 0,
  additional_price: 0,
  has_filling: false,
  has_dough: false,
  has_flavor: false,
  has_additional: false,
  filling_selections: [],
  dough_selection: null,
  flavor_selection: [],
  additional_selection: null,
});

export function BudgetEditor({ budgetId }: { budgetId?: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [customerId, setCustomerId] = useState<string>("");
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("");
  const [location, setLocation] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [status, setStatus] = useState("Enviado");
  const [items, setItems] = useState<ItemDraft[]>([]);
  const [others, setOthers] = useState<OtherItem[]>([]);
  const [otherForm, setOtherForm] = useState({ nome: "", valor: "" });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const products = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, unit_price")
        .order("name");
      if (error) throw error;
      return (data ?? []) as Product[];
    },
  });
  const customers = useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("customers").select("id, name").order("name");
      if (error) throw error;
      return (data ?? []) as NamedRow[];
    },
  });
  const fillings = useSimpleList("fillings");
  const doughs = useSimpleList("doughs");
  const flavors = useSimpleList("flavors");
  const additionals = useQuery({
    queryKey: ["additionals"],
    queryFn: async () => {
      const { data, error } = await supabase.from("additionals").select("*").order("name");
      if (error) throw error;
      return (data ?? []) as unknown as AdditionalRow[];
    },
  });

  const existing = useQuery({
    queryKey: ["budget", budgetId],
    enabled: Boolean(budgetId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("budgets")
        .select("*, budget_items(*)")
        .eq("id", budgetId!)
        .single();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    const b = existing.data;
    if (!b) return;
    setCustomerId(b.customer_id ?? "");
    setEventDate(b.event_date ?? "");
    setEventTime(b.event_time ? String(b.event_time).slice(0, 5) : "");
    setLocation(b.event_location ?? "");
    setPaymentMethod(b.payment_method ?? "");
    setStatus(b.status);
    setOthers(Array.isArray(b.other_items) ? (b.other_items as unknown as OtherItem[]) : []);
    setItems(
      (b.budget_items ?? []).map((raw) => {
        const it = raw as unknown as Record<string, unknown>;
        const quantity = Number(it['quantity']) || 1;
        const unit_price = Number(it['unit_price']) || 0;
        const total = Number(it['total_price']) || 0;
        const additional_price = quantity > 0 ? total / quantity - unit_price : 0;
        return {
          product_id: (it['product_id'] as string | null) ?? null,
          product_name: (it['product_name'] as string) ?? "",
          quantity,
          unit_price,
          additional_price: Math.max(0, Number(additional_price.toFixed(2))),
          has_filling: Boolean(it['has_filling']),
          has_dough: Boolean(it['has_dough']),
          has_flavor: Boolean(it['has_flavor']),
          has_additional: Boolean(it['has_additional']),
          filling_selections: Array.isArray(it['filling_selections'])
            ? (it['filling_selections'] as ItemDraft["filling_selections"])
            : [],
          dough_selection: (it['dough_selection'] as ItemDraft["dough_selection"]) ?? null,
          flavor_selection: normalizeFlavors(it['flavor_selection']),
          additional_selection:
            (it['additional_selection'] as ItemDraft["additional_selection"]) ?? null,
        };
      }),
    );
  }, [existing.data]);

  const productsSubtotal = items.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  const additionalsSubtotal = items.reduce((s, i) => s + i.additional_price * i.quantity, 0);
  const othersSubtotal = others.reduce((s, o) => s + Number(o.valor), 0);
  const grandTotal = productsSubtotal + additionalsSubtotal + othersSubtotal;

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        customer_id: customerId || null,
        event_date: eventDate || null,
        event_time: eventTime || null,
        event_location: location || null,
        payment_method: paymentMethod || null,
        status,
        total_value: Number(grandTotal.toFixed(2)),
        other_items: others.map((o) => ({ nome: o.nome, valor: Number(o.valor) })),
      };

      let id = budgetId;
      if (id) {
        const { error } = await supabase.from("budgets").update(payload).eq("id", id);
        if (error) throw error;
        const { error: delError } = await supabase
          .from("budget_items")
          .delete()
          .eq("budget_id", id);
        if (delError) throw delError;
      } else {
        const { data, error } = await supabase
          .from("budgets")
          .insert(payload)
          .select("id")
          .single();
        if (error) throw error;
        id = data.id;
      }

      if (items.length) {
        const { error } = await supabase.from("budget_items").insert(
          items.map((i) => ({
            budget_id: id!,
            product_id: i.product_id,
            product_name: i.product_name,
            quantity: i.quantity,
            unit_price: i.unit_price,
            total_price: Number(itemTotal(i).toFixed(2)),
            has_filling: i.has_filling,
            has_dough: i.has_dough,
            has_flavor: i.has_flavor,
            has_additional: i.has_additional,
            filling_selections: i.has_filling ? i.filling_selections : null,
            dough_selection: i.has_dough ? i.dough_selection : null,
            flavor_selection: i.has_flavor ? i.flavor_selection : null,
            additional_selection: i.has_additional ? i.additional_selection : null,
          })),
        );
        if (error) throw error;
      }
      return id!;
    },
    onSuccess: (id) => {
      toast.success("Orçamento salvo.");
      queryClient.invalidateQueries({ queryKey: ["budgets"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["budget", id] });
      if (!budgetId) navigate({ to: "/orcamentos/$id", params: { id } });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao salvar."),
  });

  const remove = useMutation({
    mutationFn: async () => {
      if (!budgetId) throw new Error("Este orçamento ainda não foi salvo.");
      const { error } = await supabase.from("budgets").delete().eq("id", budgetId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Orçamento excluído.");
      queryClient.invalidateQueries({ queryKey: ["budgets"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      navigate({ to: "/orcamentos" });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao excluir."),
  });

  function sendWhatsApp() {
    const customerName = customers.data?.find((c) => c.id === customerId)?.name ?? null;
    const message = buildBudgetMessage(
      {
        event_date: eventDate || null,
        event_time: eventTime || null,
        event_location: location || null,
        payment_method: paymentMethod || null,
        total_value: grandTotal,
        other_items: others,
        customer_name: customerName,
      },
      items.map((i) => ({
        product_name: i.product_name,
        quantity: i.quantity,
        unit_price: i.unit_price,
        total_price: itemTotal(i),
        has_filling: i.has_filling,
        has_dough: i.has_dough,
        has_flavor: i.has_flavor,
        has_additional: i.has_additional,
        filling_selections: i.filling_selections,
        dough_selection: i.dough_selection,
        flavor_selection: i.flavor_selection,
        additional_selection: i.additional_selection,
      })),
    );
    openWhatsApp(message);
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">
            {budgetId ? "Editar orçamento" : "Novo orçamento"}
          </h1>
          <p className="text-sm text-muted-foreground">
            Status atual: <strong>{status}</strong> (alterado no Dashboard)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => save.mutate()} disabled={save.isPending}>
            <Save className="mr-1 size-4" /> Salvar
          </Button>
          <Button variant="secondary" onClick={sendWhatsApp}>
            <Send className="mr-1 size-4" /> Enviar (WhatsApp)
          </Button>
          {budgetId && (
            <Button
              variant="destructive"
              onClick={() => {
                if (confirm("Excluir este orçamento?")) remove.mutate();
              }}
            >
              <Trash2 className="mr-1 size-4" /> Deletar
            </Button>
          )}
        </div>
      </header>

      <section className="card-soft grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-2">
          <Label>Cliente (opcional)</Label>
          <Select value={customerId || "none"} onValueChange={(v) => setCustomerId(v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Sem cliente" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sem cliente</SelectItem>
              {(customers.data ?? []).map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Data do evento</Label>
          <Input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Hora</Label>
          <Input type="time" value={eventTime} onChange={(e) => setEventTime(e.target.value)} />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label>Local</Label>
          <Input value={location} onChange={(e) => setLocation(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Forma de pagamento</Label>
          <Input
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            placeholder="Pix, Cartão, Dinheiro…"
          />
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl">Produtos</h2>
          <Button
            onClick={() => {
              setEditingIndex(null);
              setModalOpen(true);
            }}
          >
            <Plus className="mr-1 size-4" /> Adicionar produto
          </Button>
        </div>

        {items.length === 0 ? (
          <p className="card-soft p-6 text-sm text-muted-foreground">
            Nenhum produto adicionado ainda.
          </p>
        ) : (
          items.map((i, idx) => (
            <article key={idx} className="card-soft space-y-2 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg">{i.product_name}</h3>
                  <p className="text-sm text-muted-foreground">
                    Quantidade: {i.quantity} · Valor unitário: {BRL(i.unit_price)}
                    {i.additional_price > 0 && ` · Adicional: ${BRL(i.additional_price)}`}
                  </p>
                  <ul className="mt-2 space-y-0.5 text-sm">
                    {i.has_filling &&
                      i.filling_selections.map((f) => (
                        <li key={f.layer}>
                          Recheio Camada {f.layer}: <strong>{f.filling_name}</strong>
                        </li>
                      ))}
                    {i.has_dough && i.dough_selection && (
                      <li>
                        Massa: <strong>{i.dough_selection.dough_name}</strong>
                      </li>
                    )}
                    {i.has_flavor && i.flavor_selection.length > 0 && (
                      <li>
                        {i.flavor_selection.length > 1 ? "Sabores" : "Sabor"}:{" "}
                        <strong>{i.flavor_selection.map((f) => f.flavor_name).join(", ")}</strong>
                      </li>
                    )}
                    {i.has_additional && i.additional_selection && (
                      <li>
                        Adicional: <strong>{i.additional_selection.additional_name}</strong> —{" "}
                        {i.additional_selection.slice_size} fatias —{" "}
                        {i.additional_selection.layers} camada(s) —{" "}
                        {BRL(i.additional_selection.price)}
                      </li>
                    )}
                  </ul>
                </div>
                <div className="text-right">
                  <p className="font-display text-xl text-primary">{BRL(itemTotal(i))}</p>
                  <div className="mt-2 flex gap-1">
                    <Button
                      size="icon"
                      variant="secondary"
                      title="Editar"
                      onClick={() => {
                        setEditingIndex(idx);
                        setModalOpen(true);
                      }}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="destructive"
                      title="Remover"
                      onClick={() => setItems(items.filter((_, n) => n !== idx))}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </article>
          ))
        )}
      </section>

      <section className="card-soft space-y-4 p-5">
        <h2 className="font-display text-xl">Outros itens</h2>
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr_auto] sm:items-end">
          <div className="space-y-2">
            <Label>Nome</Label>
            <Input
              value={otherForm.nome}
              onChange={(e) => setOtherForm({ ...otherForm, nome: e.target.value })}
              placeholder="Ex.: Taxa de entrega"
            />
          </div>
          <div className="space-y-2">
            <Label>Valor</Label>
            <Input
              value={otherForm.valor}
              inputMode="decimal"
              onChange={(e) => setOtherForm({ ...otherForm, valor: e.target.value })}
            />
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              if (!otherForm.nome.trim()) {
                toast.error("Informe o nome do item.");
                return;
              }
              setOthers([...others, { nome: otherForm.nome.trim(), valor: num(otherForm.valor) }]);
              setOtherForm({ nome: "", valor: "" });
            }}
          >
            <Plus className="mr-1 size-4" /> Adicionar
          </Button>
        </div>
        {others.length > 0 && (
          <ul className="space-y-2">
            {others.map((o, idx) => (
              <li
                key={`${o.nome}-${idx}`}
                className="flex items-center justify-between rounded-lg border border-border p-3 text-sm"
              >
                <span>
                  {o.nome}: <strong>{BRL(Number(o.valor))}</strong>
                </span>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setOthers(others.filter((_, n) => n !== idx))}
                >
                  <X className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-muted-foreground">
          Total de outros itens: <strong>{BRL(othersSubtotal)}</strong>
        </p>
      </section>

      <section className="card-soft space-y-2 p-5">
        <h2 className="font-display text-xl">Resumo</h2>
        <Row label="Subtotal produtos" value={BRL(productsSubtotal)} />
        <Row label="Subtotal adicionais" value={BRL(additionalsSubtotal)} />
        <Row label="Subtotal outros" value={BRL(othersSubtotal)} />
        <div className="mt-3 flex items-center justify-between rounded-xl bg-primary/10 px-4 py-3">
          <span className="font-semibold">TOTAL FINAL</span>
          <span className="font-display text-3xl text-primary">{BRL(grandTotal)}</span>
        </div>
      </section>

      <ItemModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        products={products.data ?? []}
        fillings={fillings.data ?? []}
        doughs={doughs.data ?? []}
        flavors={flavors.data ?? []}
        additionals={additionals.data ?? []}
        initial={editingIndex !== null ? items[editingIndex]! : null}
        onConfirm={(item) => {
          if (editingIndex !== null) {
            setItems(items.map((old, n) => (n === editingIndex ? item : old)));
          } else {
            setItems([...items, item]);
          }
          setModalOpen(false);
          setEditingIndex(null);
        }}
      />
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-border pb-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}

function useSimpleList(table: "fillings" | "doughs" | "flavors") {
  return useQuery({
    queryKey: [table],
    queryFn: async () => {
      const { data, error } = await supabase.from(table).select("id, name").order("name");
      if (error) throw error;
      return (data ?? []) as NamedRow[];
    },
  });
}

function ItemModal({
  open,
  onOpenChange,
  products,
  fillings,
  doughs,
  flavors,
  additionals,
  initial,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
  fillings: NamedRow[];
  doughs: NamedRow[];
  flavors: NamedRow[];
  additionals: AdditionalRow[];
  initial: ItemDraft | null;
  onConfirm: (item: ItemDraft) => void;
}) {
  const [draft, setDraft] = useState<ItemDraft>(initial ?? emptyItem());
  const [additionalId, setAdditionalId] = useState("");
  const [sliceSize, setSliceSize] = useState<number>(1);
  const [layers, setLayers] = useState<1 | 2>(1);

  useEffect(() => {
    if (!open) return;
    const base = initial ?? emptyItem();
    setDraft(base);
    setAdditionalId(base.additional_selection?.additional_id ?? "");
    setSliceSize(base.additional_selection?.slice_size ?? 1);
    setLayers((base.additional_selection?.layers as 1 | 2) ?? 1);
  }, [open, initial]);

  const additional = additionals.find((a) => a.id === additionalId) ?? null;
  const additionalPrice = additional
    ? Number(additional[sliceKey(layers, sliceSize)] ?? 0)
    : 0;

  const effectiveAdditional = draft.has_additional ? additionalPrice : 0;
  const total = (draft.unit_price + effectiveAdditional) * draft.quantity;

  function setFilling(layer: 1 | 2, id: string) {
    const filling = fillings.find((f) => f.id === id);
    if (!filling) return;
    const rest = draft.filling_selections.filter((f) => f.layer !== layer);
    setDraft({
      ...draft,
      filling_selections: [
        ...rest,
        { layer, filling_id: filling.id, filling_name: filling.name },
      ].sort((a, b) => a.layer - b.layer),
    });
  }

  function confirm() {
    if (!draft.product_id) {
      toast.error("Selecione um produto.");
      return;
    }
    if (draft.quantity < 1) {
      toast.error("Informe a quantidade.");
      return;
    }
    if (draft.has_filling && draft.filling_selections.length < 2) {
      toast.error("Escolha os recheios das 2 camadas.");
      return;
    }
    if (draft.has_dough && !draft.dough_selection) {
      toast.error("Escolha a massa.");
      return;
    }
    if (draft.has_flavor && draft.flavor_selection.length === 0) {
      toast.error("Escolha pelo menos um sabor.");
      return;
    }
    if (draft.has_additional && !additional) {
      toast.error("Escolha o adicional.");
      return;
    }
    onConfirm({
      ...draft,
      additional_price: effectiveAdditional,
      additional_selection:
        draft.has_additional && additional
          ? {
              additional_id: additional.id,
              additional_name: String(additional.name),
              slice_size: sliceSize,
              layers,
              price: additionalPrice,
            }
          : null,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Produto do orçamento</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <div className="space-y-2">
            <Label>Produto</Label>
            <Select
              value={draft.product_id ?? ""}
              onValueChange={(id) => {
                const p = products.find((x) => x.id === id);
                if (!p) return;
                setDraft({
                  ...draft,
                  product_id: p.id,
                  product_name: p.name,
                  unit_price: Number(p.unit_price),
                });
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o produto" />
              </SelectTrigger>
              <SelectContent>
                {products.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} — {BRL(p.unit_price)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <ToggleBlock
            label="Tem recheio?"
            checked={draft.has_filling}
            onChange={(has_filling) => setDraft({ ...draft, has_filling })}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {[1, 2].map((layer) => (
                <div key={layer} className="space-y-2">
                  <Label>Recheio camada {layer}</Label>
                  <Select
                    value={
                      draft.filling_selections.find((f) => f.layer === layer)?.filling_id ?? ""
                    }
                    onValueChange={(id) => setFilling(layer as 1 | 2, id)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {fillings.map((f) => (
                        <SelectItem key={f.id} value={f.id}>
                          {f.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          </ToggleBlock>

          <ToggleBlock
            label="Tem massa?"
            checked={draft.has_dough}
            onChange={(has_dough) => setDraft({ ...draft, has_dough })}
          >
            <div className="space-y-2">
              <Label>Sabor da massa</Label>
              <Select
                value={draft.dough_selection?.dough_id ?? ""}
                onValueChange={(id) => {
                  const d = doughs.find((x) => x.id === id);
                  if (!d) return;
                  setDraft({ ...draft, dough_selection: { dough_id: d.id, dough_name: d.name } });
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {doughs.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </ToggleBlock>

          <ToggleBlock
            label="Tem sabor de doce?"
            checked={draft.has_flavor}
            onChange={(has_flavor) => setDraft({ ...draft, has_flavor })}
          >
            <div className="space-y-2">
              <Label>Sabores (pode escolher mais de um)</Label>
              {draft.flavor_selection.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  Selecionados: {draft.flavor_selection.map((f) => f.flavor_name).join(", ")}
                </p>
              )}
              <div className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2">
                {flavors.map((f) => {
                  const checked = draft.flavor_selection.some((s) => s.flavor_id === f.id);
                  return (
                    <label key={f.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="size-4 accent-primary"
                        checked={checked}
                        onChange={() =>
                          setDraft({
                            ...draft,
                            flavor_selection: checked
                              ? draft.flavor_selection.filter((s) => s.flavor_id !== f.id)
                              : [
                                  ...draft.flavor_selection,
                                  { flavor_id: f.id, flavor_name: f.name },
                                ],
                          })
                        }
                      />
                      {f.name}
                    </label>
                  );
                })}
              </div>
            </div>
          </ToggleBlock>

          <ToggleBlock
            label="Tem adicionais?"
            checked={draft.has_additional}
            onChange={(has_additional) => setDraft({ ...draft, has_additional })}
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>Adicional</Label>
                <Select value={additionalId} onValueChange={setAdditionalId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {additionals.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {String(a.name)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Tamanho (fatias)</Label>
                <Select value={String(sliceSize)} onValueChange={(v) => setSliceSize(Number(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SLICE_SIZES.map((s) => (
                      <SelectItem key={s} value={String(s)}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Camadas</Label>
                <Select value={String(layers)} onValueChange={(v) => setLayers(Number(v) as 1 | 2)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1</SelectItem>
                    <SelectItem value="2">2</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Valor do adicional: <strong className="text-primary">{BRL(additionalPrice)}</strong>
            </p>
          </ToggleBlock>

          <div className="space-y-2">
            <Label>Quantidade</Label>
            <Input
              value={draft.quantity}
              inputMode="numeric"
              onChange={(e) =>
                setDraft({ ...draft, quantity: Math.max(0, Math.floor(num(e.target.value))) })
              }
            />
          </div>

          <div className="rounded-xl bg-secondary p-4 text-sm">
            <p className="mb-1 font-semibold">Resumo do item</p>
            <p>Produto: {draft.product_name || "—"}</p>
            <p>Preço unitário: {BRL(draft.unit_price)}</p>
            {effectiveAdditional > 0 && <p>Adicionais: {BRL(effectiveAdditional)}</p>}
            <p>Total por unidade: {BRL(draft.unit_price + effectiveAdditional)}</p>
            <p>Quantidade: {draft.quantity}</p>
            <p className="mt-1 font-display text-xl text-primary">Total do item: {BRL(total)}</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={confirm}>Confirmar e adicionar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ToggleBlock({
  label,
  checked,
  onChange,
  children,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border p-4">
      <div className="flex items-center gap-3">
        <Switch checked={checked} onCheckedChange={onChange} />
        <Label>{label}</Label>
      </div>
      {checked && <div className="mt-4">{children}</div>}
    </div>
  );
}
