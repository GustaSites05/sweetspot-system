import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ChevronDown, Plus, Save, Trash2 } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/clientes")({
  head: () => ({
    meta: [
      { title: "Clientes — Doce Vanilla" },
      {
        name: "description",
        content: "Cadastro de clientes com histórico de orçamentos feitos e pagos.",
      },
      { property: "og:title", content: "Clientes — Doce Vanilla" },
      { property: "og:description", content: "Cadastro de clientes e histórico de orçamentos." },
    ],
  }),
  component: ClientesPage,
});

type Customer = {
  id: string;
  name: string;
  age: number | null;
  address: string | null;
  number: string | null;
  social_media: string | null;
};

const emptyForm = { name: "", age: "", address: "", number: "", social_media: "" };

function ClientesPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyForm);

  const customers = useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("customers")
        .select("id, name, age, address, number, social_media")
        .order("name");
      if (error) throw error;
      return (data ?? []) as Customer[];
    },
  });

  const stats = useQuery({
    queryKey: ["customers", "stats"],
    queryFn: async () => {
      const { data, error } = await supabase.from("budgets").select("customer_id, status");
      if (error) throw error;
      const map: Record<string, { total: number; paid: number }> = {};
      for (const b of data ?? []) {
        if (!b.customer_id) continue;
        map[b.customer_id] ??= { total: 0, paid: 0 };
        map[b.customer_id]!.total += 1;
        if (b.status === "Pagamento Realizado") map[b.customer_id]!.paid += 1;
      }
      return map;
    },
  });

  const [searchTerm, setSearchTerm] = useState("");

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return customers.data ?? [];
    return (customers.data ?? []).filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        (c.social_media ?? "").toLowerCase().includes(term) ||
        (c.number ?? "").toLowerCase().includes(term),
    );
  }, [customers.data, searchTerm]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["customers"] });

  const create = useMutation({
    mutationFn: async () => {
      if (!form.name.trim()) throw new Error("O nome é obrigatório.");
      const { error } = await supabase.from("customers").insert({
        name: form.name.trim(),
        age: form.age ? Number(form.age) : null,
        address: form.address || null,
        number: form.number || null,
        social_media: form.social_media || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Cliente cadastrado.");
      setForm(emptyForm);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao salvar."),
  });

  const update = useMutation({
    mutationFn: async (c: Customer) => {
      const { error } = await supabase
        .from("customers")
        .update({
          name: c.name,
          age: c.age,
          address: c.address,
          number: c.number,
          social_media: c.social_media,
        })
        .eq("id", c.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Cliente atualizado.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao atualizar."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("customers").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Cliente excluído.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao excluir."),
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl">Clientes</h1>
        <p className="text-sm text-muted-foreground">Cadastro e histórico de pedidos.</p>
      </header>

      <div className="card-soft space-y-4 p-5">
        <h2 className="font-display text-lg">Novo cliente</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2">
            <Label>Nome *</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Idade</Label>
            <Input
              value={form.age}
              inputMode="numeric"
              onChange={(e) => setForm({ ...form, age: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Endereço</Label>
            <Input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Número</Label>
            <Input
              value={form.number}
              onChange={(e) => setForm({ ...form, number: e.target.value })}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label>Redes sociais</Label>
          <Textarea
            value={form.social_media}
            onChange={(e) => setForm({ ...form, social_media: e.target.value })}
            placeholder="@instagram, facebook.com/…"
          />
        </div>
        <Button onClick={() => create.mutate()} disabled={create.isPending}>
          <Plus className="mr-1 size-4" /> Adicionar cliente
        </Button>
      </div>

      <div className="card-soft flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-56 flex-1 space-y-1">
          <Label htmlFor="filter-customer">Buscar cliente</Label>
          <Input
            id="filter-customer"
            placeholder="Nome, redes sociais ou telefone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Button variant="secondary" onClick={() => setSearchTerm("")} disabled={searchTerm === ""}>
          Limpar filtro
        </Button>
      </div>

      <div className="space-y-3">
        {(customers.data ?? []).length === 0 && (
          <p className="card-soft p-6 text-sm text-muted-foreground">Nenhum cliente cadastrado.</p>
        )}
        {(customers.data ?? []).length > 0 && filtered.length === 0 && (
          <p className="card-soft p-6 text-sm text-muted-foreground">
            Nenhum cliente encontrado com esse termo.
          </p>
        )}
        {filtered.map((c) => (
          <CustomerCard
            key={c.id}
            customer={c}
            stats={stats.data?.[c.id] ?? { total: 0, paid: 0 }}
            onSave={update.mutate}
            onDelete={remove.mutate}
          />
        ))}
      </div>
    </div>
  );
}

function CustomerCard({
  customer,
  stats,
  onSave,
  onDelete,
}: {
  customer: Customer;
  stats: { total: number; paid: number };
  onSave: (c: Customer) => void;
  onDelete: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(customer);

  return (
    <article className="card-soft p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg">{customer.name}</h3>
          <p className="text-sm text-muted-foreground">
            {customer.age ? `${customer.age} anos · ` : ""}
            {customer.address || "Sem endereço"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span className="rounded-full bg-secondary px-3 py-1">
            Orçamentos: <strong>{stats.total}</strong>
          </span>
          <span className="rounded-full bg-success/12 px-3 py-1 text-success">
            Pagos: <strong>{stats.paid}</strong>
          </span>
          <Button variant="secondary" size="sm" onClick={() => setOpen(!open)}>
            <ChevronDown className={`mr-1 size-4 transition-transform ${open ? "rotate-180" : ""}`} />
            Detalhes
          </Button>
          <Button
            variant="destructive"
            size="icon"
            onClick={() => {
              if (confirm(`Excluir ${customer.name}?`)) onDelete(customer.id);
            }}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

      {open && (
        <div className="mt-5 space-y-4 border-t border-border pt-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Nome</Label>
              <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Idade</Label>
              <Input
                value={draft.age ?? ""}
                inputMode="numeric"
                onChange={(e) =>
                  setDraft({ ...draft, age: e.target.value ? Number(e.target.value) : null })
                }
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Endereço</Label>
              <Input
                value={draft.address ?? ""}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Número</Label>
              <Input
                value={draft.number ?? ""}
                onChange={(e) => setDraft({ ...draft, number: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Redes sociais</Label>
            <Textarea
              value={draft.social_media ?? ""}
              onChange={(e) => setDraft({ ...draft, social_media: e.target.value })}
            />
          </div>
          <Button onClick={() => onSave(draft)}>
            <Save className="mr-1 size-4" /> Salvar alterações
          </Button>
        </div>
      )}
    </article>
  );
}
