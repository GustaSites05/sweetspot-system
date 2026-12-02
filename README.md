# SweetSpot System

Atue como um desenvolvedor Sênior em React, Tailwind CSS e Supabase. Crie um sistema profissional e completo de gestão para confeitaria.

---

## REGRAS ABSOLUTAS E INEGOCIÁVEIS

1. **NÃO utilize o Lovable Cloud** sob nenhuma hipótese

2. **Backend e banco de dados EXCLUSIVAMENTE com Supabase**

3. Crie todas as migrations SQL necessárias para execução no Supabase

4. **Arquitetura crítica:** Estoque e Precificação são entidades TOTALMENTE independentes (SEM cascatas, sincronizações ou cruzamento de dados)

---

## ESTRUTURA GERAL DO SISTEMA

### Autenticação

- Tela de Login inicial

- Após login, rota principal = **Dashboard**

- Navegação lateral (Sidebar) ou superior com abas principais

---

## 1. DASHBOARD (Tela Principal)

**Visual:**

- UI moderna e responsiva com Tailwind CSS

- Cards informativos com dados-chave do negócio

**Seções:**

#### a) Próximas Entregas (Orçamentos)

- Lista de orçamentos ordenados pelo prazo mais próximo (Data e Hora)

- Cards mostrando: Cliente (se houver), Data, Local, Status de Pagamento

- Total financeiro previsto por orçamento

- **Interatividade direta no Dashboard:**

  - Dropdown para alterar Status (Enviado → Pagamento Realizado)

  - Botão para Excluir orçamento

  - Botão para abrir/visualizar detalhes

#### b) Alerta de Estoque Crítico

- Mostrar APENAS itens de `inventory_items` com `is_monitored = TRUE` E `quantity = 0`

- Destaque visual: background rosa claro, quantidade "0" em vermelho

- Link rápido para editar/repor item

#### c) Resumo Financeiro

- Total de orçamentos com status "Enviado" (Pendentes)

- Total de orçamentos com status "Pagamento Realizado" (Pagos)

- Projeção/Total disponível

---

## 2. CONTROLE DE ESTOQUE

**CRUD completo com lista editável**

**Campos:**

- Nome do Item

- Quantidade (DECIMAL com 3 casas decimais)

- Unidade de Medida (KG, G, ML, L, UNIDADE)

- Toggle "Monitorar" (booleano `is_monitored`) - sinaliza itens críticos a rastrear

- Campo oculto: `edit_count` (incrementa a cada atualização, usado para ordenação)

**Interface com 2 Abas:**

**Aba 1: "Itens Mais Usados"** (Padrão ao abrir)

- Lista ordenada por `edit_count` DECRESCENTE (itens mais frequentemente atualizados no topo)

- Itens monitorados com `quantity = 0` aparecem no TOPO ABSOLUTO com destaque rosa

- Número "0" em vermelho para visibilidade crítica

- 2 Botões de Filtro abaixo do formulário: "Alimentos" e "Utensílios"

  - Filtro por categoria/tipo (usar campo adicional no banco ou convenção de nomenclatura)

**Aba 2: "Cadastro Geral"**

- Lista completa de todos os itens

- Formulário de cadastro simples

- Edição inline na tabela (clique para editar)

---

## 3. PRECIFICAÇÃO (3 Abas Independentes)

**CRÍTICO:** Totalmente separada do Estoque. Tabela `pricing_items` não se relaciona com `inventory_items`.

### Aba 3.1 - Itens Cadastrados

- CRUD independente na tabela `pricing_items`

- Campos: Nome, Quantidade, Unidade de Medida, Preço

- **Não sincroniza com Estoque** - é um cadastro paralelo apenas para cálculos de receitas

- Edição inline completa na tabela

- Botões: Adicionar, Editar (inline), Deletar

### Aba 3.2 - Nova Receita

- Campos iniciais:

  - Nome da Receita

  - Rendimento (número inteiro - quantidade de unidades produzidas)

- **Seletor de Ingredientes (com Busca):**

  - Dropdown/Select que busca em `pricing_items`

  - Ao selecionar um item, exibe seus dados (quantidade disponível, preço)

  - Campo para digitar "Quantidade Usada" (valor fracionado)

  - Sistema calcula automaticamente: `(Quantidade Usada / Quantidade Total) × Preço` = Custo proporcional

  - Exemplo: Se tem 1L (R$5) e usa 500ml → Custo = R$2,50

- **Lista de Ingredientes Adicionados:**

  - Mostra cada ingrediente selecionado com sua quantidade usada e custo

  - Botão remover por linha

- **Cálculo Automático ao Finalizar:**

  - Soma todos os custos dos ingredientes = Custo Total da Receita

  - Fórmula de venda: `[(Custo Total Receita / Rendimento) + 5%] / 0.30`

  - Exibe na tela:

    - Custo Total da Receita

    - Custo Unitário por unidade

    - Valor de Venda (Preço sugerido por unidade)

    - Lucro Unitário em R$

    - Margem de Lucro em %

- **Botão "Salvar Receita"** - Persiste em `recipes` e cria registros em `recipe_ingredients`

### Aba 3.3 - Minhas Receitas

- Lista de receitas salvas

- Exibe: Nome, Rendimento, Custo Total, Preço Unitário, Lucro Unitário

- CRUD: Editar, Deletar

- **Novos Botões por Receita:**

  - "Duplicar Receita" (copia receita com todos os ingredientes pré-preenchidos, permite renomear)

  - "Enviar ao WhatsApp" (gera texto formatado da receita com ingredientes, custos e preço sugerido, abre wa.me)

---

## 4. CADASTROS BÁSICOS (CRUD + Listas)

### 4.1 - Tipo de Bolo

- Campo: Nome apenas

- CRUD: Adicionar, Editar (inline), Deletar

- **Nota:** Removido campo de Valor (era confusão com Produtos)

### 4.2 - Recheio

- Campo: Nome apenas

- CRUD: Adicionar, Editar (inline), Deletar

### 4.3 - Massa

- Campo: Nome apenas

- CRUD: Adicionar, Editar (inline), Deletar

### 4.4 - Sabor

- Campo: Nome apenas

- Identificação interna: `flavor_type` ("Tradicional" ou "Gourmet") para uso em filtros/recomendações

  - Pode ser dropdown na interface ou apenas para backend

- CRUD: Adicionar, Editar (inline), Deletar

---

## 5. ADICIONAIS

**CRUD com lista accordion/colapsável**

**Campo Principal:** Nome do Adicional

**Tabela de Preços por Tamanho:**

- Usuário insere o Valor de 1 Camada para cada tamanho (em fatias):

  - Tamanhos: 1, 5, 15, 25, 35, 40, 55, 60, 70, 110 fatias

  - Campos: `price_1_layer_1_slice`, `price_1_layer_5_slices`, etc.

- Sistema preenche automaticamente Valor de 2 Camadas (dobro da 1ª camada):

  - `price_2_layer_X = price_1_layer_X × 2`

  - **MAS campos de 2 camadas são editáveis** - usuário pode sobrescrever se quiser cobrança diferente

**Interface:**

- Barra de busca para filtrar por Nome do Adicional

- Lista mostra inicialmente APENAS os nomes (Accordion/Colapsível)

- Ao clicar no nome, expande para baixo mostrando:

  - Tabela com todos os tamanhos e seus valores (1 e 2 camadas)

  - Campos de entrada editáveis

  - Botão "Duplicar" (copia o adicional com os mesmos preços)

- Botões: Deletar (no accordion header)

---

## 6. PRODUTOS

**CRUD simples com lista editável**

**Campos Base:**

- Nome

- Preço Unitário

**Observação Importante:**

- **NÃO há campos booleanos aqui** (`has_filling`, `has_dough`, `has_flavor`, `has_additional`)

- Composição de cada produto (recheio, massa, sabor, adicionais) é definida **por item específico durante a criação do orçamento** em um Modal

- Esta tabela é apenas um catálogo de produtos base

**CRUD:** Adicionar, Editar (inline), Deletar

---

## 7. CLIENTES

**CRUD com lista editável**

**Campos:**

- Nome (obrigatório)

- Idade (número)

- Endereço (texto)

- Número (telefone ou número do endereço - texto)

- Redes Sociais (texto livre ou links)

**Campos Calculados Automaticamente (Read-Only):**

- "Quantidade de Orçamentos Feitos" 

  - Contagem: SELECT COUNT(*) FROM budgets WHERE customer_id = :id

- "Orçamentos Pagos"

  - Contagem: SELECT COUNT(*) FROM budgets WHERE customer_id = :id AND status = 'Pagamento Realizado'

**Interface:**

- Lista com cards ou tabela mostrando: Nome, Idade, Endereço, Quantidade Orçamentos, Orçamentos Pagos

- Botões: Editar, Deletar, Ver Detalhes (expansão com todas as redes sociais)

---

## 8. ORÇAMENTO

**CRUD com lógica avançada de composição**

### Fluxo de Criação/Edição:

#### a) Seleção de Cliente (OPCIONAL)

- Campo de busca/Select em `customers`

- Não é obrigatório - permite prosseguir sem cliente

- Se selecionado, vincula automaticamente e exibe dados do cliente

#### b) Dados Principais do Evento:

- Data do evento

- Hora do evento

- Local do evento

- Forma de Pagamento (texto: Pix, Cartão, Dinheiro, etc.)

- Status (interno, não editável nesta tela): "Enviado" ou "Pagamento Realizado"

  - Status pode ser alterado apenas no Dashboard ou em tela específica de detalhes

#### c) Adição de Produtos (MODAL/FORMULÁRIO)

**Fluxo:**

1. Botão "Adicionar Produto" abre Modal/Drawer

2. **Passo 1:** Selecionar um Produto

   - Dropdown/Select dos produtos cadastrados em `products`

   - Exibe Nome e Preço Unitário

3. **Passo 2:** Definir Toggles Booleanos ESPECÍFICOS PARA ESTE ITEM

   - Toggle: "Tem Recheio?"

     - Se SIM → Abre seleção obrigatória de 2 sabores de Recheio (um por camada)

       - Camada 1: Select de `fillings`

       - Camada 2: Select de `fillings`

       - Ambos obrigatórios se toggle ativo

   

   - Toggle: "Tem Massa?"

     - Se SIM → Abre seleção obrigatória de sabor da Massa (Select em `doughs`)

   

   - Toggle: "Tem Sabor de Doce?"

     - Se SIM → Abre seleção obrigatória de Sabor (Select em `flavors`)

   

   - Toggle: "Tem Adicionais?"

     - Se SIM → Abre campos obrigatórios:

       - Select do Adicional (em `additionals`)

       - Select do Tamanho em Fatias (1, 5, 15, 25, 35, 40, 55, 60, 70, 110)

       - Select da Quantidade de Camadas (1 ou 2)

       - Sistema busca automaticamente o preço baseado no tamanho e camadas selecionados

       - Campo exibe o preço do adicional a ser adicionado ao valor do produto

4. **Passo 3:** Definir Quantidade

   - Campo numérico: quantos deste produto vai no orçamento

5. **Resumo do Item (antes de confirmar):**

   - Produto: [Nome]

   - Preço Unitário: R$ [Valor]

   - Adicionais: R$ [Valor] (se houver)

   - Total por Unidade: R$ [Preço Unitário + Adicionais]

   - Quantidade: [Número]

   - **Total do Item: R$ [Total por Unidade × Quantidade]**

6. **Botão "Confirmar e Adicionar ao Orçamento"**

#### d) Exibição do Item no Orçamento (Lista de Produtos)

**Para cada item:**

- Nome do Produto

- Quantidade

- Valor Unitário (preço base do produto)

- Valor Total do Item (quantidade × valor unitário + adicionais)

- **Exibição Condicional de Detalhes (logo abaixo do nome):**

  - Se `has_filling = true`: 

    - "Recheio Camada 1: [Nome]"

    - "Recheio Camada 2: [Nome]"

  - Se `has_dough = true`: 

    - "Massa: [Nome]"

  - Se `has_flavor = true`: 

    - "Sabor: [Nome]"

  - Se `has_additional = true`: 

    - "Adicional: [Nome Adicional] - [Tamanho] fatias - [Quantidade] camada(s) - R$ [Valor]"

  - **REGRA:** Mostrar APENAS os campos que foram efetivamente marcados (toggles = true)

- Botões: Editar, Remover (do orçamento)

#### e) Seção "Outros Itens" (Custos Avulsos)

- Lista de itens extra sem relação com produtos

- Cada linha: Nome do Item + Valor

- Botão "Adicionar Outro Item" abre Mini-Form com:

  - Campo Nome (texto)

  - Campo Valor (número decimal)

  - Botão Salvar

- Array salvo em coluna JSONB `other_items` na tabela `budgets`

- Exibe: Item 1: R$ [Valor], Item 2: R$ [Valor], etc.

- Total de Outros Itens: R$ [Soma]

#### f) Resumo e Total Final

- Subtotal Produtos: R$ [Soma de todos budget_items]

- Subtotal Adicionais: R$ [Soma de adicionais dos items]

- Subtotal Outros: R$ [Soma de other_items]

- **TOTAL FINAL: R$ [Grande Total]**

- Exibição clara e destacada do total

### Botões de Ação (Orçamento):

- **Salvar** - Persiste orçamento em `budgets` com seus `budget_items` e `other_items`

- **Deletar** - Remove orçamento

- **Enviar (WhatsApp)** - Abre gerador de mensagem

---

## 9. GERADOR DE MENSAGEM WHATSAPP

**Acionado pelo botão "Enviar" do orçamento**

**Formatação:**

- Quebras de linha amigáveis (`%0A` na URL wa.me)

- Emojis opcionais para destaque (📝, ✅, 💰, etc.)

**Conteúdo da Mensagem:**

```

Olá!

📋 ORÇAMENTO

Cliente: [Nome] (ou ausente se não vinculado)

📅 Evento

Data: [DD/MM/YYYY]

Hora: [HH:MM]

Local: [Endereço]

🍰 PRODUTOS

Produto 1 - Quantidade: X | Valor Unitário: R$ | Valor Total: R$

  ├─ Recheio Camada 1: [Nome]

  ├─ Recheio Camada 2: [Nome]

  ├─ Massa: [Nome]

  ├─ Sabor: [Nome]

  └─ Adicional: [Nome] - [Tamanho] fatias - [Camadas] camada(s) - R$ [Valor]

Produto 2 - Quantidade: X | Valor Unitário: R$ | Valor Total: R$

  └─ Sabor: [Nome]

[... repetir para cada produto ...]

➕ ADICIONAIS/OUTROS

Item Extra 1: R$ [Valor]

Item Extra 2: R$ [Valor]

💰 TOTAL: R$ [Grande Total]

💳 Forma de Pagamento: [Método]

Obrigado! 🙏

```

**Regras de Exibição:**

- **Mostrar APENAS as informações efetivamente preenchidas**

- Se `has_filling = false`, não exibir seção de Recheio

- Se `has_dough = false`, não exibir Massa

- Se `has_flavor = false`, não exibir Sabor

- Se `has_additional = false`, não exibir Adicional

- Se não houver cliente vinculado, omitir linha de Cliente

- Se não houver Other Items, omitir seção de Adicionais/Outros

- Campos vazios, null ou indefinidos não aparecem no texto

**Ação Final:**

- Gera URL: `https://wa.me/5585988223100?text=[mensagem_codificada]`

- Abre em nova aba/janela

---

## BANCO DE DADOS - TABELAS E MIGRATIONS SQL

```sql

-- Estoque (Independente)

CREATE TABLE inventory_items (

  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name VARCHAR(255) NOT NULL,

  quantity DECIMAL(10,3) NOT NULL DEFAULT 0,

  unit VARCHAR(50) NOT NULL, -- KG, G, ML, L, UNIDADE

  is_monitored BOOLEAN DEFAULT FALSE,

  edit_count INT DEFAULT 0,

  created_at TIMESTAMP DEFAULT now(),

  updated_at TIMESTAMP DEFAULT now()

);

-- Precificação (Independente do Estoque)

CREATE TABLE pricing_items (

  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name VARCHAR(255) NOT NULL,

  quantity DECIMAL(10,3) NOT NULL DEFAULT 0,

  unit VARCHAR(50) NOT NULL, -- KG, G, ML, L, UNIDADE

  price DECIMAL(10,2) NOT NULL,

  created_at TIMESTAMP DEFAULT now(),

  updated_at TIMESTAMP DEFAULT now()

);

-- Receitas

CREATE TABLE recipes (

  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name VARCHAR(255) NOT NULL,

  yield INT NOT NULL, -- Rendimento

  total_cost DECIMAL(10,2),

  unit_price DECIMAL(10,2),

  profit DECIMAL(10,2),

  profit_margin DECIMAL(5,2), -- Margem em %

  created_at TIMESTAMP DEFAULT now(),

  updated_at TIMESTAMP DEFAULT now()

);

-- Ingredientes de Receita

CREATE TABLE recipe_ingredients (

  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  recipe_id UUID NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,

  pricing_item_id UUID NOT NULL REFERENCES pricing_items(id) ON DELETE RESTRICT,

  quantity_used DECIMAL(10,3) NOT NULL,

  cost DECIMAL(10,2),

  created_at TIMESTAMP DEFAULT now()

);

-- Tipos de Bolo

CREATE TABLE cake_types (

  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name VARCHAR(255) NOT NULL,

  created_at TIMESTAMP DEFAULT now(),

  updated_at TIMESTAMP DEFAULT now()

);

-- Recheios

CREATE TABLE fillings (

  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name VARCHAR(255) NOT NULL,

  created_at TIMESTAMP DEFAULT now(),

  updated_at TIMESTAMP DEFAULT now()

);

-- Massas

CREATE TABLE doughs (

  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name VARCHAR(255) NOT NULL,

  created_at TIMESTAMP DEFAULT now(),

  updated_at TIMESTAMP DEFAULT now()

);

-- Sabores

CREATE TABLE flavors (

  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name VARCHAR(255) NOT NULL,

  flavor_type VARCHAR(50), -- 'Tradicional' ou 'Gourmet'

  created_at TIMESTAMP DEFAULT now(),

  updated_at TIMESTAMP DEFAULT now()

);

-- Adicionais

CREATE TABLE additionals (

  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name VARCHAR(255) NOT NULL,

  price_1_layer_1_slice DECIMAL(10,2),

  price_1_layer_5_slices DECIMAL(10,2),

  price_1_layer_15_slices DECIMAL(10,2),

  price_1_layer_25_slices DECIMAL(10,2),

  price_1_layer_35_slices DECIMAL(10,2),

  price_1_layer_40_slices DECIMAL(10,2),

  price_1_layer_55_slices DECIMAL(10,2),

  price_1_layer_60_slices DECIMAL(10,2),

  price_1_layer_70_slices DECIMAL(10,2),

  price_1_layer_110_slices DECIMAL(10,2),

  price_2_layer_1_slice DECIMAL(10,2),

  price_2_layer_5_slices DECIMAL(10,2),

  price_2_layer_15_slices DECIMAL(10,2),

  price_2_layer_25_slices DECIMAL(10,2),

  price_2_layer_35_slices DECIMAL(10,2),

  price_2_layer_40_slices DECIMAL(10,2),

  price_2_layer_55_slices DECIMAL(10,2),

  price_2_layer_60_slices DECIMAL(10,2),

  price_2_layer_70_slices DECIMAL(10,2),

  price_2_layer_110_slices DECIMAL(10,2),

  created_at TIMESTAMP DEFAULT now(),

  updated_at TIMESTAMP DEFAULT now()

);

-- Produtos (Catálogo base)

CREATE TABLE products (

  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name VARCHAR(255) NOT NULL,

  unit_price DECIMAL(10,2) NOT NULL,

  created_at TIMESTAMP DEFAULT now(),

  updated_at TIMESTAMP DEFAULT now()

);

-- Clientes

CREATE TABLE customers (

  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name VARCHAR(255) NOT NULL,

  age INT,

  address VARCHAR(500),

  number VARCHAR(20),

  social_media TEXT,

  created_at TIMESTAMP DEFAULT now(),

  updated_at TIMESTAMP DEFAULT now()

);

-- Orçamentos

CREATE TABLE budgets (

  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,

  event_date DATE,

  event_time TIME,

  event_location VARCHAR(500),

  payment_method VARCHAR(100),

  status VARCHAR(50) DEFAULT 'Enviado', -- 'Enviado' ou 'Pagamento Realizado'

  total_value DECIMAL(10,2),

  other_items JSONB, -- Array: [{nome: string, valor: decimal}, ...]

  created_at TIMESTAMP DEFAULT now(),

  updated_at TIMESTAMP DEFAULT now()

);

-- Itens do Orçamento

CREATE TABLE budget_items (

  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  budget_id UUID NOT NULL REFERENCES budgets(id) ON DELETE CASCADE,

  product_id UUID NOT NULL REFERENCES products(id),

  quantity INT NOT NULL,

  unit_price DECIMAL(10,2) NOT NULL,

  total_price DECIMAL(10,2) NOT NULL,

  has_filling BOOLEAN DEFAULT FALSE,

  has_dough BOOLEAN DEFAULT FALSE,

  has_flavor BOOLEAN DEFAULT FALSE,

  has_additional BOOLEAN DEFAULT FALSE,

  filling_selections JSONB, -- Array: [{layer: 1|2, filling_name: string, filling_id: UUID}, ...]

  dough_selection JSONB, -- {dough_name: string, dough_id: UUID}

  flavor_selection JSONB, -- {flavor_name: string, flavor_id: UUID}

  additional_selection JSONB, -- {additional_id: UUID, additional_name: string, slice_size: int, layers: 1|2, price: decimal}

  created_at TIMESTAMP DEFAULT now(),

  updated_at TIMESTAMP DEFAULT now()

);

-- Índices para performance

CREATE INDEX idx_inventory_monitored ON inventory_items(is_monitored, quantity);

CREATE INDEX idx_budgets_customer ON budgets(customer_id);

CREATE INDEX idx_budgets_date ON budgets(event_date);

CREATE INDEX idx_budget_items_budget ON budget_items(budget_id);

CREATE INDEX idx_recipe_ingredients_recipe ON recipe_ingredients(recipe_id);

```

---

## REQUISITOS TÉCNICOS

1. **React + TypeScript** - Tipagem forte obrigatória

2. **Tailwind CSS** - Todos os estilos (sem CSS-in-JS adicional)

3. **Supabase Client** - Queries, autenticação, real-time (se aplicável)

4. **Responsivo** - Mobile, tablet e desktop

5. **UX/UI Profissional:**

   - Cards com sombra e espaçamento

   - Modais para fluxos de adição/edição

   - Accordions para listas expansíveis

   - Formulários fluidos com validações

   - Toast/notificações para feedback

6. **Validações:**

   - Campos obrigatórios destacados

   - Mensagens de erro claras

   - Feedback visual em tempo real

7. **Performance:**

   - Queries otimizadas com índices

   - Lazy loading de listas grandes

   - Debounce em buscas

---

## ESTRUTURA DE PASTAS (Recomendada)

```

src/

├── components/

│   ├── Auth/

│   ├── Dashboard/

│   ├── Estoque/

│   ├── Precificacao/

│   ├── Cadastros/

│   ├── Adicionais/

│   ├── Produtos/

│   ├── Clientes/

│   ├── Orcamento/

│   ├── Common/ (Header, Sidebar, etc)

│   └── UI/ (Button, Input, Modal, etc)

├── services/

│   ├── supabase.ts

│   ├── auth.ts

│   ├── inventory.ts

│   ├── pricing.ts

│   ├── budgets.ts

│   └── ...

├── types/

│   └── index.ts

├── hooks/

│   └── useAuth.ts

├── pages/

└── App.tsx

```

---

## INSTRUÇÕES FINAIS

1. Crie as tabelas executando o SQL no Supabase SQL Editor

2. Configure autenticação (Email/Senha via Supabase Auth)

3. Crie Row Level Security (RLS) policies se necessário

4. Implemente as páginas na ordem: Login → Dashboard → Estoque → Precificação → Cadastros → Adicionais → Produtos → Clientes → Orçamentos

5. Código limpo, bem comentado e componentizado

6. Testes básicos de CRUD em cada módulo

7. Pronto para usar em produção após validação local

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/36816f4f-fece-4c5c-b37a-0f5184f054ee).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
