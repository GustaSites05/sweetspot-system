import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Save, Trash2 } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { BRL, num } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/produtos")({
  head: () => ({
    meta: [
      { title: "Produtos — Lo Confeitaria" },
      {
        name: "description",
        content: "Catálogo base de produtos da confeitaria com preço unitário.",
      },
      { property: "og:title", content: "Produtos — Lo Confeitaria" },
      { property: "og:description", content: "Catálogo de produtos com preço unitário." },
    ],
  }),
  component: ProdutosPage,
});

type Product = { id: string; name: string; unit_price: number };

function ProdutosPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ name: "", unit_price: "0" });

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

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["products"] });

  const create = useMutation({
    mutationFn: async () => {
      if (!form.name.trim()) throw new Error("Informe o nome do produto.");
      const { error } = await supabase
        .from("products")
        .insert({ name: form.name.trim(), unit_price: num(form.unit_price) });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Produto adicionado.");
      setForm({ name: "", unit_price: "0" });
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao salvar."),
  });

  const update = useMutation({
    mutationFn: async (p: Product) => {
      const { error } = await supabase
        .from("products")
        .update({ name: p.name, unit_price: p.unit_price })
        .eq("id", p.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Produto atualizado.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao atualizar."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Produto excluído.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao excluir."),
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl">Produtos</h1>
        <p className="text-sm text-muted-foreground">
          A composição (recheio, massa, sabor, adicionais) é escolhida em cada orçamento.
        </p>
      </header>

      <div className="card-soft grid gap-4 p-5 sm:grid-cols-[2fr_1fr_auto] sm:items-end">
        <div className="space-y-2">
          <Label>Nome</Label>
          <Input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Ex.: Bolo redondo 15 fatias"
          />
        </div>
        <div className="space-y-2">
          <Label>Preço unitário</Label>
          <Input
            value={form.unit_price}
            inputMode="decimal"
            onChange={(e) => setForm({ ...form, unit_price: e.target.value })}
          />
        </div>
        <Button onClick={() => create.mutate()} disabled={create.isPending}>
          <Plus className="mr-1 size-4" /> Adicionar
        </Button>
      </div>

      <div className="space-y-3">
        {(products.data ?? []).length === 0 && (
          <p className="card-soft p-6 text-sm text-muted-foreground">Nenhum produto cadastrado.</p>
        )}
        {(products.data ?? []).map((p) => (
          <ProductRow key={p.id} product={p} onSave={update.mutate} onDelete={remove.mutate} />
        ))}
      </div>
    </div>
  );
}

function ProductRow({
  product,
  onSave,
  onDelete,
}: {
  product: Product;
  onSave: (p: Product) => void;
  onDelete: (id: string) => void;
}) {
  const [draft, setDraft] = useState(product);
  return (
    <div className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-[2fr_1fr_auto] sm:items-end">
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Nome</Label>
        <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">
          Preço unitário (atual {BRL(product.unit_price)})
        </Label>
        <Input
          value={draft.unit_price}
          inputMode="decimal"
          onChange={(e) => setDraft({ ...draft, unit_price: num(e.target.value) })}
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
            if (confirm(`Excluir ${product.name}?`)) onDelete(product.id);
          }}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    </div>
  );
}
