import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Save, Trash2 } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/cadastros")({
  head: () => ({
    meta: [
      { title: "Cadastros — Lo Confeitaria" },
      {
        name: "description",
        content: "Cadastre tipos de bolo, recheios, massas e sabores usados nos orçamentos.",
      },
      { property: "og:title", content: "Cadastros — Lo Confeitaria" },
      { property: "og:description", content: "Tipos de bolo, recheios, massas e sabores." },
    ],
  }),
  component: CadastrosPage,
});

type SimpleTable = "cake_types" | "fillings" | "doughs";
type Row = { id: string; name: string };
type FlavorRow = Row & { flavor_type: string };

function CadastrosPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl">Cadastros Básicos</h1>
        <p className="text-sm text-muted-foreground">
          Itens usados na composição dos produtos no orçamento.
        </p>
      </header>

      <Tabs defaultValue="cake_types">
        <TabsList className="flex-wrap">
          <TabsTrigger value="cake_types">Tipo de Bolo</TabsTrigger>
          <TabsTrigger value="fillings">Recheio</TabsTrigger>
          <TabsTrigger value="doughs">Massa</TabsTrigger>
          <TabsTrigger value="flavors">Sabor</TabsTrigger>
        </TabsList>
        <TabsContent value="cake_types">
          <SimpleCrud table="cake_types" label="Tipo de bolo" />
        </TabsContent>
        <TabsContent value="fillings">
          <SimpleCrud table="fillings" label="Recheio" />
        </TabsContent>
        <TabsContent value="doughs">
          <SimpleCrud table="doughs" label="Massa" />
        </TabsContent>
        <TabsContent value="flavors">
          <FlavorsCrud />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SimpleCrud({ table, label }: { table: SimpleTable; label: string }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");

  const list = useQuery({
    queryKey: [table],
    queryFn: async () => {
      const { data, error } = await supabase.from(table).select("id, name").order("name");
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: [table] });

  const create = useMutation({
    mutationFn: async () => {
      if (!name.trim()) throw new Error("Informe o nome.");
      const { error } = await supabase.from(table).insert({ name: name.trim() });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(`${label} adicionado.`);
      setName("");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao salvar."),
  });

  const update = useMutation({
    mutationFn: async (row: Row) => {
      const { error } = await supabase.from(table).update({ name: row.name }).eq("id", row.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Atualizado.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao atualizar."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Excluído.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao excluir."),
  });

  return (
    <div className="space-y-4">
      <div className="card-soft flex flex-wrap items-end gap-3 p-5">
        <div className="min-w-56 flex-1 space-y-2">
          <Label>Nome do {label.toLowerCase()}</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <Button onClick={() => create.mutate()} disabled={create.isPending}>
          <Plus className="mr-1 size-4" /> Adicionar
        </Button>
      </div>

      <div className="space-y-2">
        {(list.data ?? []).length === 0 && (
          <p className="card-soft p-6 text-sm text-muted-foreground">Nada cadastrado ainda.</p>
        )}
        {(list.data ?? []).map((row) => (
          <NameRow key={row.id} row={row} onSave={update.mutate} onDelete={remove.mutate} />
        ))}
      </div>
    </div>
  );
}

function NameRow({
  row,
  onSave,
  onDelete,
}: {
  row: Row;
  onSave: (row: Row) => void;
  onDelete: (id: string) => void;
}) {
  const [draft, setDraft] = useState(row);
  return (
    <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-3">
      <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
      <Button size="icon" variant="secondary" onClick={() => onSave(draft)} title="Salvar">
        <Save className="size-4" />
      </Button>
      <Button
        size="icon"
        variant="destructive"
        title="Excluir"
        onClick={() => {
          if (confirm(`Excluir ${row.name}?`)) onDelete(row.id);
        }}
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  );
}

const FLAVOR_TYPES = ["Tradicional", "Gourmet"] as const;

function FlavorsCrud() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ name: "", flavor_type: "Tradicional" });

  const list = useQuery({
    queryKey: ["flavors"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("flavors")
        .select("id, name, flavor_type")
        .order("name");
      if (error) throw error;
      return (data ?? []) as FlavorRow[];
    },
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["flavors"] });

  const create = useMutation({
    mutationFn: async () => {
      if (!form.name.trim()) throw new Error("Informe o nome do sabor.");
      const { error } = await supabase
        .from("flavors")
        .insert({ name: form.name.trim(), flavor_type: form.flavor_type });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Sabor adicionado.");
      setForm({ name: "", flavor_type: "Tradicional" });
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao salvar."),
  });

  const update = useMutation({
    mutationFn: async (row: FlavorRow) => {
      const { error } = await supabase
        .from("flavors")
        .update({ name: row.name, flavor_type: row.flavor_type })
        .eq("id", row.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Atualizado.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao atualizar."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("flavors").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Excluído.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao excluir."),
  });

  return (
    <div className="space-y-4">
      <div className="card-soft flex flex-wrap items-end gap-3 p-5">
        <div className="min-w-56 flex-1 space-y-2">
          <Label>Nome do sabor</Label>
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="w-48 space-y-2">
          <Label>Identificação</Label>
          <Select
            value={form.flavor_type}
            onValueChange={(flavor_type) => setForm({ ...form, flavor_type })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FLAVOR_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => create.mutate()} disabled={create.isPending}>
          <Plus className="mr-1 size-4" /> Adicionar
        </Button>
      </div>

      <div className="space-y-2">
        {(list.data ?? []).length === 0 && (
          <p className="card-soft p-6 text-sm text-muted-foreground">Nenhum sabor cadastrado.</p>
        )}
        {(list.data ?? []).map((row) => (
          <FlavorRowEditor key={row.id} row={row} onSave={update.mutate} onDelete={remove.mutate} />
        ))}
      </div>
    </div>
  );
}

function FlavorRowEditor({
  row,
  onSave,
  onDelete,
}: {
  row: FlavorRow;
  onSave: (row: FlavorRow) => void;
  onDelete: (id: string) => void;
}) {
  const [draft, setDraft] = useState(row);
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3">
      <Input
        className="min-w-48 flex-1"
        value={draft.name}
        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
      />
      <Select
        value={draft.flavor_type}
        onValueChange={(flavor_type) => setDraft({ ...draft, flavor_type })}
      >
        <SelectTrigger className="w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {FLAVOR_TYPES.map((t) => (
            <SelectItem key={t} value={t}>
              {t}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button size="icon" variant="secondary" onClick={() => onSave(draft)} title="Salvar">
        <Save className="size-4" />
      </Button>
      <Button
        size="icon"
        variant="destructive"
        title="Excluir"
        onClick={() => {
          if (confirm(`Excluir ${row.name}?`)) onDelete(row.id);
        }}
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  );
}
