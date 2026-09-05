import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ChevronDown, Copy, Plus, Save, Search, Trash2 } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { SLICE_SIZES, num, sliceKey } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/adicionais")({
  head: () => ({
    meta: [
      { title: "Adicionais — Lo Confeitaria" },
      {
        name: "description",
        content: "Tabela de preços dos adicionais por tamanho em fatias e quantidade de camadas.",
      },
      { property: "og:title", content: "Adicionais — Lo Confeitaria" },
      { property: "og:description", content: "Preços por tamanho em fatias e camadas." },
    ],
  }),
  component: AdicionaisPage,
});

type Additional = { id: string; name: string } & Record<string, string | number>;

function AdicionaisPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [search, setSearch] = useState("");

  const list = useQuery({
    queryKey: ["additionals"],
    queryFn: async () => {
      const { data, error } = await supabase.from("additionals").select("*").order("name");
      if (error) throw error;
      return (data ?? []) as unknown as Additional[];
    },
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["additionals"] });

  const create = useMutation({
    mutationFn: async () => {
      if (!name.trim()) throw new Error("Informe o nome do adicional.");
      const { error } = await supabase.from("additionals").insert({ name: name.trim() });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Adicional criado.");
      setName("");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao salvar."),
  });

  const save = useMutation({
    mutationFn: async (row: Additional) => {
      const { id, created_at, updated_at, ...payload } = row as Record<string, unknown> & {
        id: string;
      };
      void created_at;
      void updated_at;
      const { error } = await supabase.from("additionals").update(payload as never).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Preços salvos.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao salvar."),
  });

  const duplicate = useMutation({
    mutationFn: async (row: Additional) => {
      const { id, created_at, updated_at, name: rowName, ...prices } = row as Record<
        string,
        unknown
      > & { id: string; name: string };
      void id;
      void created_at;
      void updated_at;
      const { error } = await supabase
        .from("additionals")
        .insert({ ...prices, name: `${rowName} (cópia)` } as never);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Adicional duplicado.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao duplicar."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("additionals").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Adicional excluído.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao excluir."),
  });

  const filtered = useMemo(
    () =>
      (list.data ?? []).filter((a) =>
        a.name.toLowerCase().includes(search.trim().toLowerCase()),
      ),
    [list.data, search],
  );

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl">Adicionais</h1>
        <p className="text-sm text-muted-foreground">
          Informe o valor de 1 camada — o de 2 camadas é sugerido em dobro e pode ser alterado.
        </p>
      </header>

      <div className="card-soft flex flex-wrap items-end gap-3 p-5">
        <div className="min-w-56 flex-1 space-y-2">
          <Label>Nome do adicional</Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Morango com chocolate"
          />
        </div>
        <Button onClick={() => create.mutate()} disabled={create.isPending}>
          <Plus className="mr-1 size-4" /> Adicionar
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute top-3 left-3 size-4 text-muted-foreground" />
        <Input
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar adicional…"
        />
      </div>

      <div className="space-y-3">
        {filtered.length === 0 && (
          <p className="card-soft p-6 text-sm text-muted-foreground">Nenhum adicional encontrado.</p>
        )}
        {filtered.map((row) => (
          <AdditionalAccordion
            key={row.id}
            row={row}
            onSave={save.mutate}
            onDuplicate={duplicate.mutate}
            onDelete={remove.mutate}
          />
        ))}
      </div>
    </div>
  );
}

function AdditionalAccordion({
  row,
  onSave,
  onDuplicate,
  onDelete,
}: {
  row: Additional;
  onSave: (row: Additional) => void;
  onDuplicate: (row: Additional) => void;
  onDelete: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Additional>(row);

  const setPrice = (key: string, value: string, mirrorKey?: string) => {
    const parsed = num(value);
    setDraft((d) => ({
      ...d,
      [key]: parsed,
      ...(mirrorKey ? { [mirrorKey]: parsed * 2 } : {}),
    }));
  };

  return (
    <article className="card-soft overflow-hidden">
      <div className="flex items-center justify-between gap-3 p-4">
        <button
          className="flex flex-1 items-center gap-2 text-left"
          onClick={() => setOpen(!open)}
        >
          <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
          <span className="font-display text-lg">{row.name}</span>
        </button>
        <div className="flex gap-1">
          <Button size="icon" variant="secondary" title="Duplicar" onClick={() => onDuplicate(row)}>
            <Copy className="size-4" />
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
      </div>

      {open && (
        <div className="space-y-4 border-t border-border p-4">
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Nome</Label>
            <Input
              value={String(draft.name)}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-md text-sm">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th className="py-2">Tamanho (fatias)</th>
                  <th className="py-2">1 camada</th>
                  <th className="py-2">2 camadas</th>
                </tr>
              </thead>
              <tbody>
                {SLICE_SIZES.map((size) => {
                  const k1 = sliceKey(1, size);
                  const k2 = sliceKey(2, size);
                  return (
                    <tr key={size} className="border-t border-border">
                      <td className="py-2 pr-3 font-medium">{size}</td>
                      <td className="py-2 pr-3">
                        <Input
                          inputMode="decimal"
                          value={String(draft[k1] ?? 0)}
                          onChange={(e) => setPrice(k1, e.target.value, k2)}
                        />
                      </td>
                      <td className="py-2">
                        <Input
                          inputMode="decimal"
                          value={String(draft[k2] ?? 0)}
                          onChange={(e) => setPrice(k2, e.target.value)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Button onClick={() => onSave(draft)}>
            <Save className="mr-1 size-4" /> Salvar preços
          </Button>
        </div>
      )}
    </article>
  );
}
