import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { toast } from "sonner";
import { AlertTriangle, CalendarClock, ChevronLeft, ChevronRight, Eye, Trash2, Wallet } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { BRL, fmtDate, fmtQty, fmtTime } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Doce Vanilla" },
      {
        name: "description",
        content: "Próximas entregas, alertas de estoque crítico e resumo financeiro da confeitaria.",
      },
      { property: "og:title", content: "Dashboard — Doce Vanilla" },
      {
        property: "og:description",
        content: "Próximas entregas, estoque crítico e resumo financeiro.",
      },
    ],
  }),
  component: Dashboard,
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

const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

function Dashboard() {
  const queryClient = useQueryClient();
  const [currentPage, setCurrentPage] = useState(1);

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth()); // 0-11

  const budgets = useQuery({
    queryKey: ["dashboard", "budgets"],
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

  const critical = useQuery({
    queryKey: ["dashboard", "critical-stock"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inventory_items")
        .select("id, name, quantity, unit")
        .eq("is_monitored", true)
        .eq("quantity", 0)
        .order("name");
      if (error) throw error;
      return data ?? [];
    },
  });

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("budgets").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Status atualizado.");
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao atualizar."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("budgets").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Orçamento excluído.");
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao excluir."),
  });

  const all = budgets.data ?? [];
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  // Entregas futuras (independente do mês selecionado)
  const list = all.filter((b) => b.event_date != null && b.event_date >= todayStr);
  const PER_PAGE = 6;
  const totalPages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const page = Math.min(currentPage, totalPages);
  const paged = list.slice((page - 1) * PER_PAGE, (page - 1) * PER_PAGE + PER_PAGE);

  // Filtro financeiro pelo mês/ano selecionados (event_date no formato YYYY-MM-DD)
  const monthPrefix = `${selectedYear}-${String(selectedMonth + 1).padStart(2, "0")}`;
  const monthBudgets = all.filter(
    (b) => b.event_date != null && b.event_date.startsWith(monthPrefix),
  );
  const pending = monthBudgets
    .filter((b) => b.status === "Enviado")
    .reduce((s, b) => s + Number(b.total_value), 0);
  const paid = monthBudgets
    .filter((b) => b.status === "Pagamento Realizado")
    .reduce((s, b) => s + Number(b.total_value), 0);
  const totalMonth = monthBudgets.reduce((s, b) => s + Number(b.total_value), 0);

  const goPrevMonth = () => {
    setCurrentPage(1);
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };
  const goNextMonth = () => {
    setCurrentPage(1);
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };
  const goCurrentMonth = () => {
    setCurrentPage(1);
    setSelectedMonth(now.getMonth());
    setSelectedYear(now.getFullYear());
  };
  const isCurrentMonth =
    selectedMonth === now.getMonth() && selectedYear === now.getFullYear();


  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Visão geral do seu dia a dia na confeitaria.</p>
      </header>

      <section className="card-soft flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="icon" onClick={goPrevMonth} aria-label="Mês anterior">
            <ChevronLeft className="size-4" />
          </Button>
          <div className="min-w-[180px] text-center">
            <p className="font-display text-lg leading-tight">
              {MONTHS[selectedMonth]} {selectedYear}
            </p>
            <p className="text-xs text-muted-foreground">
              {monthBudgets.length}{" "}
              {monthBudgets.length === 1 ? "orçamento" : "orçamentos"} no mês
            </p>
          </div>
          <Button variant="secondary" size="icon" onClick={goNextMonth} aria-label="Próximo mês">
            <ChevronRight className="size-4" />
          </Button>
        </div>
        {!isCurrentMonth && (
          <Button variant="ghost" size="sm" onClick={goCurrentMonth}>
            Voltar para o mês atual
          </Button>
        )}
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Pendentes (Enviado)" value={BRL(pending)} tone="warning" />
        <SummaryCard label="Pagos" value={BRL(paid)} tone="success" />
        <SummaryCard label="Total previsto" value={BRL(totalMonth)} tone="primary" />
      </section>

      <section className="space-y-4">
        <h2 className="flex items-center gap-2 font-display text-xl">
          <CalendarClock className="size-5 text-primary" /> Próximas entregas
        </h2>
        {budgets.isLoading ? (
          <p className="text-sm text-muted-foreground">Carregando…</p>
        ) : list.length === 0 ? (
          <p className="card-soft p-6 text-sm text-muted-foreground">
            Nenhum orçamento cadastrado ainda.{" "}
            <Link to="/orcamentos" className="text-primary underline">
              Criar o primeiro
            </Link>
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {paged.map((b) => (

              <article key={b.id} className="card-soft space-y-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg">{b.customers?.name ?? "Sem cliente"}</h3>
                    <p className="text-sm text-muted-foreground">
                      {fmtDate(b.event_date)} às {fmtTime(b.event_time)}
                    </p>
                    <p className="text-sm text-muted-foreground">{b.event_location || "—"}</p>
                  </div>
                  <span className="text-lg font-semibold text-primary">
                    {BRL(b.total_value)}
                  </span>
                </div>

                <Select
                  value={b.status}
                  onValueChange={(status) => setStatus.mutate({ id: b.id, status })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Enviado">Enviado</SelectItem>
                    <SelectItem value="Pagamento Realizado">Pagamento Realizado</SelectItem>
                  </SelectContent>
                </Select>

                <div className="flex gap-2">
                  <Button asChild variant="secondary" size="sm" className="flex-1">
                    <Link to="/orcamentos/$id" params={{ id: b.id }}>
                      <Eye className="mr-1 size-4" /> Detalhes
                    </Link>
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      if (confirm("Excluir este orçamento?")) remove.mutate(b.id);
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}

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
      </section>


      <section className="space-y-4">
        <h2 className="flex items-center gap-2 font-display text-xl">
          <AlertTriangle className="size-5 text-destructive" /> Estoque crítico
        </h2>
        {(critical.data ?? []).length === 0 ? (
          <p className="card-soft p-6 text-sm text-muted-foreground">
            Nenhum item monitorado zerado. Tudo em ordem!
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(critical.data ?? []).map((i) => (
              <li
                key={i.id}
                className="row-critical flex items-center justify-between rounded-xl border border-border p-4"
              >
                <div>
                  <p className="font-semibold">{i.name}</p>
                  <p className="text-sm">
                    <span className="text-xl font-bold text-critical-fg">
                      {fmtQty(i.quantity)}
                    </span>{" "}
                    <span className="text-muted-foreground">{i.unit}</span>
                  </p>
                </div>
                <Button asChild size="sm" variant="secondary">
                  <Link to="/estoque">Repor</Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "warning" | "success" | "primary";
}) {
  const toneClass =
    tone === "warning"
      ? "text-warning-foreground bg-warning/25"
      : tone === "success"
        ? "text-success bg-success/12"
        : "text-primary bg-primary/10";
  return (
    <div className="card-soft p-5">
      <div className={`mb-3 inline-flex size-9 items-center justify-center rounded-full ${toneClass}`}>
        <Wallet className="size-4" />
      </div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl">{value}</p>
    </div>
  );
}
