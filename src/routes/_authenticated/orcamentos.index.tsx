import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { BRL, fmtDate, fmtTime, num } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/orcamentos/")({
  head: () => ({
    meta: [
      { title: "Orçamentos | Doce Gestão" },
      { name: "description", content: "Gerencie os orçamentos da confeitaria." },
      { property: "og:title", content: "Orçamentos | Doce Gestão" },
      { property: "og:description", content: "Gerencie os orçamentos da confeitaria." },
    ],
  }),
  component: BudgetList,
});

type BudgetRow = {
  id: string;
  event_date: string | null;
  event_time: string | null;
  event_location: string | null;
  status: string;
  total_value: number;
  customers: { name: string } | null;
};

function BudgetList() {
  const queryClient = useQueryClient();
  const [currentPage, setCurrentPage] = useState(1);
  const [searchName, setSearchName] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const hasFilters = searchName !== "" || minPrice !== "" || maxPrice !== "";
  const clearFilters = () => {
    setSearchName("");
    setMinPrice("");
    setMaxPrice("");
    setCurrentPage(1);
  };
  const budgets = useQuery({
    queryKey: ["budgets"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("budgets")
        .select("id, event_date, event_time, event_location, status, total_value, customers(name)")
        .order("event_date", { ascending: true, nullsFirst: false })
        .order("event_time", { ascending: true, nullsFirst: false });
      if (error) throw error;
      return (data ?? []) as unknown as BudgetRow[];
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("budgets").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Orçamento excluído.");
      queryClient.invalidateQueries({ queryKey: ["budgets"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao excluir."),
  });

  const list = budgets.data ?? [];

  const filtered = useMemo(() => {
    const term = searchName.trim().toLowerCase();
    const min = num(minPrice);
    const max = num(maxPrice);
    return list.filter((b) => {
      if (term && !(b.customers?.name ?? "").toLowerCase().includes(term)) return false;
      if (minPrice.trim() !== "" && b.total_value < min) return false;
      if (maxPrice.trim() !== "" && b.total_value > max) return false;
      return true;
    });
  }, [list, searchName, minPrice, maxPrice]);

  const PER_PAGE = 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const page = Math.min(currentPage, totalPages);
  const paged = filtered.slice((page - 1) * PER_PAGE, (page - 1) * PER_PAGE + PER_PAGE);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">Orçamentos</h1>
          <p className="text-sm text-muted-foreground">
            Monte orçamentos completos e envie pelo WhatsApp.
          </p>
        </div>
        <Button asChild>
          <Link to="/orcamentos/novo">
            <Plus className="mr-1 size-4" /> Novo orçamento
          </Link>
        </Button>
      </header>

      <div className="card-soft flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-48 flex-1 space-y-1">
          <label htmlFor="filter-name" className="text-sm font-medium">
            Nome do cliente
          </label>
          <Input
            id="filter-name"
            placeholder="Buscar por cliente..."
            value={searchName}
            onChange={(e) => setSearchName(e.target.value)}
          />
        </div>
        <div className="w-44 space-y-1">
          <label htmlFor="filter-min" className="text-sm font-medium">
            Preço mínimo (R$)
          </label>
          <Input
            id="filter-min"
            type="number"
            min={0}
            placeholder="0,00"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
          />
        </div>
        <div className="w-44 space-y-1">
          <label htmlFor="filter-max" className="text-sm font-medium">
            Preço máximo (R$)
          </label>
          <Input
            id="filter-max"
            type="number"
            min={0}
            placeholder="Sem limite"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
          />
        </div>
        <Button variant="secondary" onClick={clearFilters} disabled={!hasFilters}>
          Limpar filtros
        </Button>
      </div>

      {budgets.data?.length === 0 && (
        <p className="card-soft p-6 text-sm text-muted-foreground">Nenhum orçamento cadastrado.</p>
      )}

      {budgets.data && budgets.data.length > 0 && filtered.length === 0 && (
        <p className="card-soft p-6 text-sm text-muted-foreground">
          Nenhum orçamento encontrado com esses filtros.
        </p>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {paged.map((b) => (
          <article key={b.id} className="card-soft space-y-2 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg">{b.customers?.name ?? "Sem cliente"}</h2>
                <p className="text-sm text-muted-foreground">
                  {fmtDate(b.event_date)} {fmtTime(b.event_time)}
                </p>
                {b.event_location && <p className="text-sm">{b.event_location}</p>}
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  b.status === "Pagamento Realizado"
                    ? "bg-primary/15 text-primary"
                    : "bg-secondary text-secondary-foreground"
                }`}
              >
                {b.status}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2">
              <span className="font-display text-2xl text-primary">{BRL(b.total_value)}</span>
              <div className="flex gap-1">
                <Button asChild size="icon" variant="secondary" title="Ver detalhes">
                  <Link to="/orcamentos/$id" params={{ id: b.id }}>
                    <Eye className="size-4" />
                  </Link>
                </Button>
                <Button
                  size="icon"
                  variant="destructive"
                  title="Excluir"
                  onClick={() => {
                    if (confirm("Excluir este orçamento?")) remove.mutate(b.id);
                  }}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex flex-col items-center gap-2">
          <div className="flex flex-wrap items-center justify-center gap-1">
            <Button
              size="sm"
              variant="secondary"
              disabled={page === 1}
              onClick={() => setCurrentPage(page - 1)}
            >
              ← Anterior
            </Button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <Button
                key={p}
                size="sm"
                variant={p === page ? "default" : "secondary"}
                onClick={() => setCurrentPage(p)}
              >
                {p}
              </Button>
            ))}
            <Button
              size="sm"
              variant="secondary"
              disabled={page === totalPages}
              onClick={() => setCurrentPage(page + 1)}
            >
              Próxima →
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            Página {page} de {totalPages}
          </p>
        </div>
      )}
    </div>
  );
}
