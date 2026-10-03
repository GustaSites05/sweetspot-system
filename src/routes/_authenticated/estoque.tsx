import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Save, Search, Trash2, X } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { UNITS, fmtQty, num } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/estoque")({
  head: () => ({
    meta: [
      { title: "Estoque — Doce Vanilla" },
      {
        name: "description",
        content: "Controle de estoque de ingredientes e utensílios com alertas de itens zerados.",
      },
      { property: "og:title", content: "Estoque — Doce Vanilla" },
      { property: "og:description", content: "Controle de ingredientes e utensílios." },
    ],
  }),
  component: EstoquePage,
});

type Item = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  category: string;
  is_monitored: boolean;
  edit_count: number;
};

const CATEGORIES = ["Alimentos", "Utensílios"] as const;

function EstoquePage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({
    name: "",
    quantity: "0",
    unit: "UNIDADE",
    category: "Alimentos",
    is_monitored: false,
  });

  const items = useQuery({
    queryKey: ["inventory"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inventory_items")
        .select("id, name, quantity, unit, category, is_monitored, edit_count");
      if (error) throw error;
      return (data ?? []) as Item[];
    },
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["inventory"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };

  const create = useMutation({
    mutationFn: async () => {
      if (!form.name.trim()) throw new Error("Informe o nome do item.");
      const { error } = await supabase.from("inventory_items").insert({
        name: form.name.trim(),
        quantity: num(form.quantity),
        unit: form.unit,
        category: form.category,
        is_monitored: form.is_monitored,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Item adicionado.");
      setForm({ name: "", quantity: "0", unit: "UNIDADE", category: "Alimentos", is_monitored: false });
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao salvar."),
  });

  const update = useMutation({
    mutationFn: async (item: Item) => {
      const { error } = await supabase
        .from("inventory_items")
        .update({
          name: item.name,
          quantity: item.quantity,
          unit: item.unit,
          category: item.category,
          is_monitored: item.is_monitored,
          edit_count: item.edit_count + 1,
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
      const { error } = await supabase.from("inventory_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Item excluído.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao excluir."),
  });

  const all = items.data ?? [];

  const mostUsed = useMemo(() => {
    const filtered = filter ? all.filter((i) => i.category === filter) : all;
    return [...filtered].sort((a, b) => {
      const ca = a.is_monitored && Number(a.quantity) === 0 ? 1 : 0;
      const cb = b.is_monitored && Number(b.quantity) === 0 ? 1 : 0;
      if (ca !== cb) return cb - ca;
      return b.edit_count - a.edit_count;
    });
  }, [all, filter]);

  const general = useMemo(() => {
    const term = search.trim().toLowerCase();
    return all
      .filter((i) => i.name.toLowerCase().includes(term))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [all, search]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl">Controle de Estoque</h1>
        <p className="text-sm text-muted-foreground">
          Independente da precificação — apenas o que você tem em casa.
        </p>
      </header>

      <div className="card-soft space-y-4 p-5">
        <h2 className="font-display text-lg">Novo item</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-2">
            <Label>Nome</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ex.: Chocolate meio amargo"
            />
          </div>
          <div className="space-y-2">
            <Label>Quantidade</Label>
            <Input
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              inputMode="decimal"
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
            <Label>Categoria</Label>
            <Select value={form.category} onValueChange={(category) => setForm({ ...form, category })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end justify-between gap-3">
            <div className="flex items-center gap-2">
              <Switch
                checked={form.is_monitored}
                onCheckedChange={(is_monitored) => setForm({ ...form, is_monitored })}
              />
              <Label>Monitorar</Label>
            </div>
            <Button onClick={() => create.mutate()} disabled={create.isPending}>
              <Plus className="mr-1 size-4" /> Adicionar
            </Button>
          </div>
        </div>
      </div>

      <Tabs defaultValue="most-used">
        <TabsList>
          <TabsTrigger value="most-used">Itens Mais Usados</TabsTrigger>
          <TabsTrigger value="general">Cadastro Geral</TabsTrigger>
        </TabsList>

        <TabsContent value="most-used" className="space-y-4">
          <div className="flex gap-2">
            {CATEGORIES.map((c) => (
              <Button
                key={c}
                variant={filter === c ? "default" : "secondary"}
                size="sm"
                onClick={() => setFilter(filter === c ? null : c)}
              >
                {c}
              </Button>
            ))}
          </div>
          <ItemTable items={mostUsed} onSave={update.mutate} onDelete={remove.mutate} />
        </TabsContent>

        <TabsContent value="general" className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar item no estoque pelo nome..."
              className="pl-9 pr-9"
            />
            {search && (
              <Button
                size="icon"
                variant="ghost"
                className="absolute right-1 top-1/2 size-7 -translate-y-1/2"
                onClick={() => setSearch("")}
                title="Limpar busca"
              >
                <X className="size-4" />
              </Button>
            )}
          </div>
          {search.trim() && general.length === 0 ? (
            <p className="card-soft p-6 text-sm text-muted-foreground">Nenhum item encontrado.</p>
          ) : (
            <ItemTable items={general} onSave={update.mutate} onDelete={remove.mutate} />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ItemTable({
  items,
  onSave,
  onDelete,
}: {
  items: Item[];
  onSave: (item: Item) => void;
  onDelete: (id: string) => void;
}) {
  if (items.length === 0) {
    return <p className="card-soft p-6 text-sm text-muted-foreground">Nenhum item cadastrado.</p>;
  }
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <ItemRow key={item.id} item={item} onSave={onSave} onDelete={onDelete} />
      ))}
    </div>
  );
}

function ItemRow({
  item,
  onSave,
  onDelete,
}: {
  item: Item;
  onSave: (item: Item) => void;
  onDelete: (id: string) => void;
}) {
  const [draft, setDraft] = useState(item);
  const critical = draft.is_monitored && Number(draft.quantity) === 0;

  return (
    <div
      className={`grid items-end gap-3 rounded-xl border border-border p-4 sm:grid-cols-2 lg:grid-cols-6 ${
        critical ? "row-critical" : "bg-card"
      }`}
    >
      <div className="space-y-1 lg:col-span-2">
        <Label className="text-xs text-muted-foreground">Nome</Label>
        <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Quantidade</Label>
        <Input
          value={draft.quantity}
          inputMode="decimal"
          onChange={(e) => setDraft({ ...draft, quantity: num(e.target.value) })}
          className={critical ? "text-critical-fg font-bold" : ""}
        />
        {critical && <p className="text-xs text-critical-fg">Zerado — repor com urgência</p>}
        {!critical && (
          <p className="text-xs text-muted-foreground">Atual: {fmtQty(item.quantity)}</p>
        )}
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
        <Label className="text-xs text-muted-foreground">Categoria</Label>
        <Select value={draft.category} onValueChange={(category) => setDraft({ ...draft, category })}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Switch
            checked={draft.is_monitored}
            onCheckedChange={(is_monitored) => setDraft({ ...draft, is_monitored })}
          />
          <span className="text-xs text-muted-foreground">Monitorar</span>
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
    </div>
  );
}
