import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Copy, Pencil, Plus, Save, Send, Trash2, X } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { BRL, UNITS, convertUnit, fmtQty, num } from "@/lib/format";
import { buildRecipeMessage, openWhatsApp } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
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


export const Route = createFileRoute("/_authenticated/precificacao")({
  head: () => ({
    meta: [
      { title: "Precificação — Doce Vanilla" },
      {
        name: "description",
        content: "Cadastre insumos, monte receitas e calcule custo, preço de venda e lucro.",
      },
      { property: "og:title", content: "Precificação — Doce Vanilla" },
      { property: "og:description", content: "Custo de receitas, preço sugerido e margem." },
    ],
  }),
  component: PrecificacaoPage,
});

type PricingItem = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  price: number;
};

type Ingredient = {
  pricing_item_id: string | null;
  item_name: string;
  quantity_used: number;
  unit_used?: string;
  cost: number;
};


type Recipe = {
  id: string;
  name: string;
  yield: number;
  total_cost: number;
  unit_price: number;
  profit: number;
  profit_margin: number;
};

const calcSalePrice = (totalCost: number, yieldQty: number) => {
  const unitCost = yieldQty > 0 ? totalCost / yieldQty : 0;
  const sale = (unitCost * 1.05) / 0.3;
  return { unitCost, sale };
};

function PrecificacaoPage() {
  const [tab, setTab] = useState("itens");
  const [draftRecipe, setDraftRecipe] = useState<{
    name: string;
    yieldQty: string;
    ingredients: Ingredient[];
  }>({ name: "", yieldQty: "1", ingredients: [] });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl">Precificação</h1>
        <p className="text-sm text-muted-foreground">
          Cadastro paralelo de insumos — não tem ligação com o estoque.
        </p>
      </header>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="itens">Itens Cadastrados</TabsTrigger>
          <TabsTrigger value="nova">Nova Receita</TabsTrigger>
          <TabsTrigger value="minhas">Minhas Receitas</TabsTrigger>
        </TabsList>
        <TabsContent value="itens">
          <PricingItemsTab />
        </TabsContent>
        <TabsContent value="nova">
          <NewRecipeTab draft={draftRecipe} setDraft={setDraftRecipe} />
        </TabsContent>
        <TabsContent value="minhas">
          <MyRecipesTab
            onDuplicate={(recipe, ingredients) => {
              setDraftRecipe({
                name: `${recipe.name} (cópia)`,
                yieldQty: String(recipe.yield),
                ingredients,
              });
              setTab("nova");
              toast.success("Receita copiada para a aba Nova Receita.");
            }}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* --------------------------- Aba 1: itens --------------------------- */

function PricingItemsTab() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ name: "", quantity: "0", unit: "UNIDADE", price: "0" });
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);


  const items = useQuery({
    queryKey: ["pricing_items"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pricing_items")
        .select("id, name, quantity, unit, price")
        .order("name");
      if (error) throw error;
      return (data ?? []) as PricingItem[];
    },
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["pricing_items"] });

  const filtered = useMemo(
    () =>
      (items.data ?? []).filter((i) =>
        i.name.toLowerCase().includes(search.trim().toLowerCase()),
      ),
    [items.data, search],
  );


  const create = useMutation({
    mutationFn: async () => {
      if (!form.name.trim()) throw new Error("Informe o nome do item.");
      const { error } = await supabase.from("pricing_items").insert({
        name: form.name.trim(),
        quantity: num(form.quantity),
        unit: form.unit,
        price: num(form.price),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Item adicionado.");
      setForm({ name: "", quantity: "0", unit: "UNIDADE", price: "0" });
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao salvar."),
  });

  const update = useMutation({
    mutationFn: async (item: PricingItem) => {
      const { error } = await supabase
        .from("pricing_items")
        .update({
          name: item.name,
          quantity: item.quantity,
          unit: item.unit,
          price: item.price,
        })
        .eq("id", item.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Item atualizado.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao atualizar."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("pricing_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Item excluído.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao excluir."),
  });

  return (
    <div className="space-y-4">
      <div className="card-soft grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
        <div className="space-y-2">
          <Label>Nome</Label>
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label>Quantidade</Label>
          <Input
            value={form.quantity}
            inputMode="decimal"
            onChange={(e) => setForm({ ...form, quantity: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label>Unidade</Label>
          <Select value={form.unit} onValueChange={(unit) => setForm({ ...form, unit })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {UNITS.map((u) => (
                <SelectItem key={u} value={u}>
                  {u}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Preço</Label>
          <Input
            value={form.price}
            inputMode="decimal"
            onChange={(e) => setForm({ ...form, price: e.target.value })}
          />
        </div>
        <Button onClick={() => create.mutate()} disabled={create.isPending}>
          <Plus className="mr-1 size-4" /> Adicionar
        </Button>
      </div>

      <Input
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        placeholder="Buscar por nome do item..."
      />

      <div className="space-y-3">
        {filtered.length === 0 && (
          <p className="card-soft p-6 text-sm text-muted-foreground">
            {search ? "Nenhum item encontrado." : "Nenhum item cadastrado."}
          </p>
        )}
        {filtered.map((item) => (
          <PricingItemRow
            key={item.id}
            item={item}
            onSave={update.mutate}
            onDelete={remove.mutate}
          />
        ))}
      </div>

    </div>
  );
}

function PricingItemRow({
  item,
  onSave,
  onDelete,
}: {
  item: PricingItem;
  onSave: (item: PricingItem) => void;
  onDelete: (id: string) => void;
}) {
  const [draft, setDraft] = useState(item);
  return (
    <div className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Nome</Label>
        <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Quantidade</Label>
        <Input
          value={draft.quantity}
          inputMode="decimal"
          onChange={(e) => setDraft({ ...draft, quantity: num(e.target.value) })}
        />
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Unidade</Label>
        <Select value={draft.unit} onValueChange={(unit) => setDraft({ ...draft, unit })}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {UNITS.map((u) => (
              <SelectItem key={u} value={u}>
                {u}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Preço ({BRL(item.price)})</Label>
        <Input
          value={draft.price}
          inputMode="decimal"
          onChange={(e) => setDraft({ ...draft, price: num(e.target.value) })}
        />
      </div>
      <div className="flex gap-1">
        <Button size="icon" variant="secondary" onClick={() => onSave(draft)} title="Salvar">
          <Save className="size-4" />
        </Button>
        <Button
          size="icon"
          variant="destructive"
          title="Excluir"
          onClick={() => {
            if (confirm(`Excluir ${item.name}?`)) onDelete(item.id);
          }}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    </div>
  );
}

/* ------------------------ Aba 2: nova receita ------------------------ */

function NewRecipeTab({
  draft,
  setDraft,
}: {
  draft: { name: string; yieldQty: string; ingredients: Ingredient[] };
  setDraft: (d: { name: string; yieldQty: string; ingredients: Ingredient[] }) => void;
}) {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string>("");
  const [qtyUsed, setQtyUsed] = useState("");
  const [qtyUnit, setQtyUnit] = useState<string>("UNIDADE");
  const [search, setSearch] = useState("");


  const items = useQuery({
    queryKey: ["pricing_items"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pricing_items")
        .select("id, name, quantity, unit, price")
        .order("name");
      if (error) throw error;
      return (data ?? []) as PricingItem[];
    },
  });

  const options = useMemo(
    () =>
      (items.data ?? []).filter((i) =>
        i.name.toLowerCase().includes(search.trim().toLowerCase()),
      ),
    [items.data, search],
  );

  const selected = (items.data ?? []).find((i) => i.id === selectedId) ?? null;
  const converted = selected ? convertUnit(num(qtyUsed), qtyUnit, selected.unit) : null;
  const incompatible = Boolean(selected) && converted === null;
  const previewCost =
    selected && converted !== null && Number(selected.quantity) > 0
      ? (converted / Number(selected.quantity)) * Number(selected.price)
      : 0;

  const totalCost = draft.ingredients.reduce((s, i) => s + i.cost, 0);
  const yieldQty = Math.max(0, Math.floor(num(draft.yieldQty)));
  const { unitCost, sale } = calcSalePrice(totalCost, yieldQty);
  const profit = sale - unitCost;
  const margin = sale > 0 ? (profit / sale) * 100 : 0;

  function pickItem(id: string) {
    setSelectedId(id);
    const item = (items.data ?? []).find((i) => i.id === id);
    if (item) setQtyUnit(item.unit);
  }

  function addIngredient() {
    if (!selected) {
      toast.error("Selecione um insumo.");
      return;
    }
    if (num(qtyUsed) <= 0) {
      toast.error("Informe a quantidade usada.");
      return;
    }
    if (converted === null) {
      toast.error(`Unidade incompatível: não é possível converter ${qtyUnit} para ${selected.unit}.`);
      return;
    }

    setDraft({
      ...draft,
      ingredients: [
        ...draft.ingredients,
        {
          pricing_item_id: selected.id,
          item_name: selected.name,
          quantity_used: num(qtyUsed),
          unit_used: qtyUnit,
          cost: Number(previewCost.toFixed(2)),
        },
      ],
    });
    setSelectedId("");
    setQtyUsed("");
  }


  const saveRecipe = useMutation({
    mutationFn: async () => {
      if (!draft.name.trim()) throw new Error("Informe o nome da receita.");
      if (yieldQty <= 0) throw new Error("Informe o rendimento.");
      if (draft.ingredients.length === 0) throw new Error("Adicione pelo menos um ingrediente.");
      const { data, error } = await supabase
        .from("recipes")
        .insert({
          name: draft.name.trim(),
          yield: yieldQty,
          total_cost: Number(totalCost.toFixed(2)),
          unit_price: Number(sale.toFixed(2)),
          profit: Number(profit.toFixed(2)),
          profit_margin: Number(margin.toFixed(2)),
        })
        .select("id")
        .single();
      if (error) throw error;
      const { error: ingError } = await supabase.from("recipe_ingredients").insert(
        draft.ingredients.map((i) => ({
          recipe_id: data.id,
          pricing_item_id: i.pricing_item_id,
          item_name: i.item_name,
          quantity_used: i.quantity_used,
          unit_used: i.unit_used ?? "UNIDADE",
          cost: i.cost,
        })),
      );

      if (ingError) throw ingError;
    },
    onSuccess: () => {
      toast.success("Receita salva!");
      setDraft({ name: "", yieldQty: "1", ingredients: [] });
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao salvar receita."),
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-4">
        <div className="card-soft grid gap-4 p-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Nome da receita</Label>
            <Input
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Rendimento (unidades)</Label>
            <Input
              value={draft.yieldQty}
              inputMode="numeric"
              onChange={(e) => setDraft({ ...draft, yieldQty: e.target.value })}
            />
          </div>
        </div>

        <div className="card-soft space-y-4 p-5">
          <h2 className="font-display text-lg">Adicionar ingrediente</h2>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar insumo…"
          />
          <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
            <div className="space-y-2">
              <Label>Insumo</Label>
              <Select value={selectedId} onValueChange={pickItem}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {options.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.name} — {fmtQty(i.quantity)} {i.unit} · {BRL(i.price)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Quantidade usada</Label>
              <Input
                value={qtyUsed}
                inputMode="decimal"
                onChange={(e) => setQtyUsed(e.target.value)}
                placeholder="0"
              />
            </div>
            <div className="space-y-2">
              <Label>Unidade</Label>
              <Select value={qtyUnit} onValueChange={setQtyUnit}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {UNITS.map((u) => (
                    <SelectItem key={u} value={u}>
                      {u}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={addIngredient}>
              <Plus className="mr-1 size-4" /> Incluir
            </Button>
          </div>
          {selected && incompatible && (
            <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              Unidade incompatível: {qtyUnit} não pode ser convertido para {selected.unit}.
            </p>
          )}
          {selected && !incompatible && (
            <p className="text-sm text-muted-foreground">
              Ingrediente: {selected.name} — {fmtQty(selected.quantity)} {selected.unit} ·{" "}
              {BRL(selected.price)}
              <br />
              Disponível: {fmtQty(selected.quantity)} {selected.unit} por {BRL(selected.price)} →
              custo proporcional: <strong className="text-primary">{BRL(previewCost)}</strong>
            </p>
          )}
        </div>

        <div className="card-soft p-5">
          <h2 className="mb-3 font-display text-lg">Ingredientes da receita</h2>
          {draft.ingredients.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum ingrediente adicionado.</p>
          ) : (
            <ul className="space-y-2">
              {draft.ingredients.map((i, idx) => (
                <li
                  key={`${i.item_name}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm"
                >
                  <span>
                    <strong>{i.item_name}</strong> — {fmtQty(i.quantity_used)} {i.unit_used ?? ""} ·{" "}
                    {BRL(i.cost)}
                  </span>
                  <Button

                    size="icon"
                    variant="ghost"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        ingredients: draft.ingredients.filter((_, n) => n !== idx),
                      })
                    }
                  >
                    <X className="size-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <aside className="card-soft h-fit space-y-3 p-5">
        <h2 className="font-display text-lg">Resultado</h2>
        <Line label="Custo total da receita" value={BRL(totalCost)} />
        <Line label="Custo por unidade" value={BRL(unitCost)} />
        <Line label="Valor de venda sugerido" value={BRL(sale)} strong />
        <Line label="Lucro por unidade" value={BRL(profit)} />
        <Line label="Margem de lucro" value={`${margin.toFixed(2)}%`} />
        <Button
          className="w-full"
          onClick={() => saveRecipe.mutate()}
          disabled={saveRecipe.isPending}
        >
          <Save className="mr-1 size-4" /> Salvar receita
        </Button>
      </aside>
    </div>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-border pb-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={strong ? "font-display text-xl text-primary" : "font-semibold"}>{value}</span>
    </div>
  );
}

/* ---------------------- Aba 3: minhas receitas ---------------------- */

function MyRecipesTab({
  onDuplicate,
}: {
  onDuplicate: (recipe: Recipe, ingredients: Ingredient[]) => void;
}) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<{ recipe: Recipe; ingredients: Ingredient[] } | null>(
    null,
  );


  const recipes = useQuery({
    queryKey: ["recipes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("recipes")
        .select("id, name, yield, total_cost, unit_price, profit, profit_margin")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Recipe[];
    },
  });

  const [searchTerm, setSearchTerm] = useState("");

  const filtered = useMemo(
    () =>
      (recipes.data ?? []).filter((r) =>
        r.name.toLowerCase().includes(searchTerm.trim().toLowerCase()),
      ),
    [recipes.data, searchTerm],
  );

  const update = useMutation({
    mutationFn: async (r: Recipe) => {
      const { error } = await supabase
        .from("recipes")
        .update({ name: r.name, yield: r.yield })
        .eq("id", r.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Receita atualizada.");
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao atualizar."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("recipes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Receita excluída.");
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao excluir."),
  });

  async function loadIngredients(recipeId: string): Promise<Ingredient[]> {
    const { data, error } = await supabase
      .from("recipe_ingredients")
      .select("pricing_item_id, item_name, quantity_used, unit_used, cost")
      .eq("recipe_id", recipeId);
    if (error) throw error;
    return (data ?? []) as Ingredient[];
  }

  async function sendToWhatsApp(recipe: Recipe) {
    const ingredients = await loadIngredients(recipe.id);
    openWhatsApp(buildRecipeMessage({ ...recipe, ingredients }));
  }


  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Buscar receita pelo nome..."
        />
        <Button
          size="icon"
          variant="secondary"
          title="Limpar pesquisa"
          onClick={() => setSearchTerm("")}
          disabled={searchTerm === ""}
        >
          <X className="size-4" />
        </Button>
      </div>
      {(recipes.data ?? []).length === 0 && (
        <p className="card-soft p-6 text-sm text-muted-foreground">Nenhuma receita salva ainda.</p>
      )}
      {(recipes.data ?? []).length > 0 && filtered.length === 0 && (
        <p className="card-soft p-6 text-sm text-muted-foreground">
          Nenhuma receita encontrada com este nome.
        </p>
      )}
      {filtered.map((r) => (
        <RecipeRow
          key={r.id}
          recipe={r}
          onSave={update.mutate}
          onDelete={remove.mutate}
          onDuplicate={async () => onDuplicate(r, await loadIngredients(r.id))}
          onSend={() => sendToWhatsApp(r)}
          onEdit={async () => setEditing({ recipe: r, ingredients: await loadIngredients(r.id) })}
        />
      ))}

      {editing && (
        <RecipeEditDialog
          recipe={editing.recipe}
          ingredients={editing.ingredients}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}


function RecipeRow({
  recipe,
  onSave,
  onDelete,
  onDuplicate,
  onSend,
  onEdit,
}: {
  recipe: Recipe;
  onSave: (r: Recipe) => void;
  onDelete: (id: string) => void;
  onDuplicate: () => void;
  onSend: () => void;
  onEdit: () => void;
}) {

  const [draft, setDraft] = useState(recipe);
  return (
    <article className="card-soft space-y-4 p-5">
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Nome</Label>
          <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Rendimento</Label>
          <Input
            value={draft.yield}
            inputMode="numeric"
            onChange={(e) => setDraft({ ...draft, yield: Math.floor(num(e.target.value)) })}
          />
        </div>
      </div>

      <div className="grid gap-2 text-sm sm:grid-cols-4">
        <span className="rounded-lg bg-secondary px-3 py-2">
          Custo total: <strong>{BRL(recipe.total_cost)}</strong>
        </span>
        <span className="rounded-lg bg-primary/10 px-3 py-2 text-primary">
          Preço unitário: <strong>{BRL(recipe.unit_price)}</strong>
        </span>
        <span className="rounded-lg bg-success/12 px-3 py-2 text-success">
          Lucro: <strong>{BRL(recipe.profit)}</strong>
        </span>
        <span className="rounded-lg bg-secondary px-3 py-2">
          Margem: <strong>{Number(recipe.profit_margin).toFixed(2)}%</strong>
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => onSave(draft)}>
          <Save className="mr-1 size-4" /> Salvar
        </Button>
        <Button size="sm" variant="secondary" onClick={onEdit}>
          <Pencil className="mr-1 size-4" /> Editar
        </Button>

        <Button size="sm" variant="secondary" onClick={onDuplicate}>
          <Copy className="mr-1 size-4" /> Duplicar receita
        </Button>
        <Button size="sm" onClick={onSend}>
          <Send className="mr-1 size-4" /> Enviar ao WhatsApp
        </Button>
        <Button
          size="sm"
          variant="destructive"
          onClick={() => {
            if (confirm(`Excluir a receita ${recipe.name}?`)) onDelete(recipe.id);
          }}
        >
          <Trash2 className="mr-1 size-4" /> Excluir
        </Button>
      </div>
    </article>
  );
}

/* ---------------------- Modal de edição de receita ---------------------- */

function RecipeEditDialog({
  recipe,
  ingredients,
  onClose,
}: {
  recipe: Recipe;
  ingredients: Ingredient[];
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(recipe.name);
  const [yieldQty, setYieldQty] = useState(String(recipe.yield));
  const [rows, setRows] = useState<Ingredient[]>(ingredients);
  const [selectedId, setSelectedId] = useState("");
  const [qty, setQty] = useState("");
  const [unit, setUnit] = useState("UNIDADE");

  const items = useQuery({
    queryKey: ["pricing_items"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pricing_items")
        .select("id, name, quantity, unit, price")
        .order("name");
      if (error) throw error;
      return (data ?? []) as PricingItem[];
    },
  });

  const costFor = (itemId: string | null, quantity: number, from: string) => {
    const item = (items.data ?? []).find((i) => i.id === itemId);
    if (!item || Number(item.quantity) <= 0) return null;
    const converted = convertUnit(quantity, from, item.unit);
    if (converted === null) return null;
    return Number(((converted / Number(item.quantity)) * Number(item.price)).toFixed(2));
  };

  const totalCost = rows.reduce((s, i) => s + Number(i.cost), 0);
  const yieldNum = Math.max(0, Math.floor(num(yieldQty)));
  const { unitCost, sale } = calcSalePrice(totalCost, yieldNum);
  const profit = sale - unitCost;
  const margin = sale > 0 ? (profit / sale) * 100 : 0;

  function addRow() {
    const item = (items.data ?? []).find((i) => i.id === selectedId);
    if (!item) {
      toast.error("Selecione um insumo.");
      return;
    }
    if (num(qty) <= 0) {
      toast.error("Informe a quantidade usada.");
      return;
    }
    const cost = costFor(item.id, num(qty), unit);
    if (cost === null) {
      toast.error(`Unidade incompatível: ${unit} → ${item.unit}.`);
      return;
    }

    setRows([
      ...rows,
      {
        pricing_item_id: item.id,
        item_name: item.name,
        quantity_used: num(qty),
        unit_used: unit,
        cost,
      },
    ]);
    setSelectedId("");
    setQty("");
  }

  function updateRow(idx: number, patch: Partial<Ingredient>) {
    setRows((prev) =>
      prev.map((r, n) => {
        if (n !== idx) return r;
        const next = { ...r, ...patch };
        const cost = costFor(next.pricing_item_id, Number(next.quantity_used), next.unit_used ?? "UNIDADE");
        return { ...next, cost: cost ?? r.cost };
      }),
    );
  }

  const save = useMutation({
    mutationFn: async () => {
      if (!name.trim()) throw new Error("Informe o nome da receita.");
      if (yieldNum <= 0) throw new Error("Informe o rendimento.");
      if (rows.length === 0) throw new Error("Adicione pelo menos um ingrediente.");
      const { error } = await supabase
        .from("recipes")
        .update({
          name: name.trim(),
          yield: yieldNum,
          total_cost: Number(totalCost.toFixed(2)),
          unit_price: Number(sale.toFixed(2)),
          profit: Number(profit.toFixed(2)),
          profit_margin: Number(margin.toFixed(2)),
        })
        .eq("id", recipe.id);
      if (error) throw error;

      const { error: delError } = await supabase
        .from("recipe_ingredients")
        .delete()
        .eq("recipe_id", recipe.id);
      if (delError) throw delError;

      const { error: insError } = await supabase.from("recipe_ingredients").insert(
        rows.map((i) => ({
          recipe_id: recipe.id,
          pricing_item_id: i.pricing_item_id,
          item_name: i.item_name,
          quantity_used: i.quantity_used,
          unit_used: i.unit_used ?? "UNIDADE",
          cost: i.cost,
        })),
      );
      if (insError) throw insError;
    },
    onSuccess: () => {
      toast.success("Receita atualizada!");
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
      onClose();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao salvar receita."),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Editar receita</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
            <div className="space-y-1">
              <Label>Nome da receita</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Rendimento</Label>
              <Input
                value={yieldQty}
                inputMode="numeric"
                onChange={(e) => setYieldQty(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Ingredientes</Label>
            {rows.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhum ingrediente.</p>
            )}
            {rows.map((r, idx) => (
              <div
                key={`${r.item_name}-${idx}`}
                className="grid items-end gap-2 rounded-lg border border-border p-3 sm:grid-cols-[2fr_1fr_1fr_auto]"
              >
                <span className="text-sm font-semibold">{r.item_name}</span>
                <Input
                  value={String(r.quantity_used)}
                  inputMode="decimal"
                  onChange={(e) => updateRow(idx, { quantity_used: num(e.target.value) })}
                />
                <Select
                  value={r.unit_used ?? "UNIDADE"}
                  onValueChange={(u) => updateRow(idx, { unit_used: u })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {UNITS.map((u) => (
                      <SelectItem key={u} value={u}>
                        {u}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-primary">{BRL(r.cost)}</span>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setRows(rows.filter((_, n) => n !== idx))}
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid items-end gap-2 sm:grid-cols-[2fr_1fr_1fr_auto]">
            <div className="space-y-1">
              <Label>Adicionar insumo</Label>
              <Select
                value={selectedId}
                onValueChange={(id) => {
                  setSelectedId(id);
                  const item = (items.data ?? []).find((i) => i.id === id);
                  if (item) setUnit(item.unit);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {(items.data ?? []).map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.name} — {fmtQty(i.quantity)} {i.unit} · {BRL(i.price)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Input
              value={qty}
              inputMode="decimal"
              placeholder="Qtd."
              onChange={(e) => setQty(e.target.value)}
            />
            <Select value={unit} onValueChange={setUnit}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {UNITS.map((u) => (
                  <SelectItem key={u} value={u}>
                    {u}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="secondary" onClick={addRow}>
              <Plus className="size-4" />
            </Button>
          </div>

          <div className="grid gap-2 text-sm sm:grid-cols-4">
            <span className="rounded-lg bg-secondary px-3 py-2">
              Custo total: <strong>{BRL(totalCost)}</strong>
            </span>
            <span className="rounded-lg bg-primary/10 px-3 py-2 text-primary">
              Preço unitário: <strong>{BRL(sale)}</strong>
            </span>
            <span className="rounded-lg bg-success/12 px-3 py-2 text-success">
              Lucro: <strong>{BRL(profit)}</strong>
            </span>
            <span className="rounded-lg bg-secondary px-3 py-2">
              Margem: <strong>{margin.toFixed(2)}%</strong>
            </span>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending}>
              <Save className="mr-1 size-4" /> Salvar alterações
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
