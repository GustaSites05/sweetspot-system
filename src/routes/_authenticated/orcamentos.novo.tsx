import { createFileRoute } from "@tanstack/react-router";

import { BudgetEditor } from "@/components/BudgetEditor";

export const Route = createFileRoute("/_authenticated/orcamentos/novo")({
  head: () => ({
    meta: [
      { title: "Novo orçamento | Doce Gestão" },
      { name: "description", content: "Monte um novo orçamento de confeitaria." },
      { property: "og:title", content: "Novo orçamento | Doce Gestão" },
      { property: "og:description", content: "Monte um novo orçamento de confeitaria." },
    ],
  }),
  component: () => <BudgetEditor />,
});
