import { createFileRoute } from "@tanstack/react-router";

import { BudgetEditor } from "@/components/BudgetEditor";

export const Route = createFileRoute("/_authenticated/orcamentos/$id")({
  head: () => ({
    meta: [
      { title: "Detalhes do orçamento | Doce Gestão" },
      { name: "description", content: "Veja e edite os detalhes do orçamento." },
      { property: "og:title", content: "Detalhes do orçamento | Doce Gestão" },
      { property: "og:description", content: "Veja e edite os detalhes do orçamento." },
    ],
  }),
  component: BudgetDetail,
});

function BudgetDetail() {
  const { id } = Route.useParams();
  return <BudgetEditor budgetId={id} />;
}
