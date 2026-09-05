-- helper
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$ LANGUAGE plpgsql SET search_path = public;

-- ESTOQUE
CREATE TABLE public.inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  quantity DECIMAL(10,3) NOT NULL DEFAULT 0,
  unit VARCHAR(50) NOT NULL DEFAULT 'UNIDADE',
  category VARCHAR(50) NOT NULL DEFAULT 'Alimentos',
  is_monitored BOOLEAN NOT NULL DEFAULT FALSE,
  edit_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.inventory_items TO authenticated;
GRANT ALL ON public.inventory_items TO service_role;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_all_inventory" ON public.inventory_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER trg_inventory_updated BEFORE UPDATE ON public.inventory_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- PRECIFICACAO
CREATE TABLE public.pricing_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  quantity DECIMAL(10,3) NOT NULL DEFAULT 0,
  unit VARCHAR(50) NOT NULL DEFAULT 'UNIDADE',
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pricing_items TO authenticated;
GRANT ALL ON public.pricing_items TO service_role;
ALTER TABLE public.pricing_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_all_pricing" ON public.pricing_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER trg_pricing_updated BEFORE UPDATE ON public.pricing_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- RECEITAS
CREATE TABLE public.recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  yield INT NOT NULL DEFAULT 1,
  total_cost DECIMAL(10,2) NOT NULL DEFAULT 0,
  unit_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  profit DECIMAL(10,2) NOT NULL DEFAULT 0,
  profit_margin DECIMAL(6,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recipes TO authenticated;
GRANT ALL ON public.recipes TO service_role;
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_all_recipes" ON public.recipes FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER trg_recipes_updated BEFORE UPDATE ON public.recipes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.recipe_ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  pricing_item_id UUID REFERENCES public.pricing_items(id) ON DELETE SET NULL,
  item_name VARCHAR(255) NOT NULL DEFAULT '',
  quantity_used DECIMAL(10,3) NOT NULL DEFAULT 0,
  cost DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recipe_ingredients TO authenticated;
GRANT ALL ON public.recipe_ingredients TO service_role;
ALTER TABLE public.recipe_ingredients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_all_recipe_ingredients" ON public.recipe_ingredients FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- CADASTROS BASICOS
CREATE TABLE public.cake_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cake_types TO authenticated;
GRANT ALL ON public.cake_types TO service_role;
ALTER TABLE public.cake_types ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_all_cake_types" ON public.cake_types FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER trg_cake_types_updated BEFORE UPDATE ON public.cake_types FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.fillings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fillings TO authenticated;
GRANT ALL ON public.fillings TO service_role;
ALTER TABLE public.fillings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_all_fillings" ON public.fillings FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER trg_fillings_updated BEFORE UPDATE ON public.fillings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.doughs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.doughs TO authenticated;
GRANT ALL ON public.doughs TO service_role;
ALTER TABLE public.doughs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_all_doughs" ON public.doughs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER trg_doughs_updated BEFORE UPDATE ON public.doughs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.flavors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  flavor_type VARCHAR(50) NOT NULL DEFAULT 'Tradicional',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.flavors TO authenticated;
GRANT ALL ON public.flavors TO service_role;
ALTER TABLE public.flavors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_all_flavors" ON public.flavors FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER trg_flavors_updated BEFORE UPDATE ON public.flavors FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ADICIONAIS
CREATE TABLE public.additionals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  price_1_layer_1_slice DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_1_layer_5_slices DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_1_layer_15_slices DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_1_layer_25_slices DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_1_layer_35_slices DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_1_layer_40_slices DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_1_layer_55_slices DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_1_layer_60_slices DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_1_layer_70_slices DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_1_layer_110_slices DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_2_layer_1_slice DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_2_layer_5_slices DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_2_layer_15_slices DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_2_layer_25_slices DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_2_layer_35_slices DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_2_layer_40_slices DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_2_layer_55_slices DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_2_layer_60_slices DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_2_layer_70_slices DECIMAL(10,2) NOT NULL DEFAULT 0,
  price_2_layer_110_slices DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.additionals TO authenticated;
GRANT ALL ON public.additionals TO service_role;
ALTER TABLE public.additionals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_all_additionals" ON public.additionals FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER trg_additionals_updated BEFORE UPDATE ON public.additionals FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- PRODUTOS
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_all_products" ON public.products FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- CLIENTES
CREATE TABLE public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  age INT,
  address VARCHAR(500),
  number VARCHAR(50),
  social_media TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO authenticated;
GRANT ALL ON public.customers TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_all_customers" ON public.customers FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER trg_customers_updated BEFORE UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ORCAMENTOS
CREATE TABLE public.budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  event_date DATE,
  event_time TIME,
  event_location VARCHAR(500),
  payment_method VARCHAR(100),
  status VARCHAR(50) NOT NULL DEFAULT 'Enviado',
  total_value DECIMAL(10,2) NOT NULL DEFAULT 0,
  other_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.budgets TO authenticated;
GRANT ALL ON public.budgets TO service_role;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_all_budgets" ON public.budgets FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER trg_budgets_updated BEFORE UPDATE ON public.budgets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.budget_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_id UUID NOT NULL REFERENCES public.budgets(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name VARCHAR(255) NOT NULL DEFAULT '',
  quantity INT NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  total_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  has_filling BOOLEAN NOT NULL DEFAULT FALSE,
  has_dough BOOLEAN NOT NULL DEFAULT FALSE,
  has_flavor BOOLEAN NOT NULL DEFAULT FALSE,
  has_additional BOOLEAN NOT NULL DEFAULT FALSE,
  filling_selections JSONB,
  dough_selection JSONB,
  flavor_selection JSONB,
  additional_selection JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.budget_items TO authenticated;
GRANT ALL ON public.budget_items TO service_role;
ALTER TABLE public.budget_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_all_budget_items" ON public.budget_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER trg_budget_items_updated BEFORE UPDATE ON public.budget_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- INDICES
CREATE INDEX idx_inventory_monitored ON public.inventory_items(is_monitored, quantity);
CREATE INDEX idx_inventory_edit_count ON public.inventory_items(edit_count DESC);
CREATE INDEX idx_budgets_customer ON public.budgets(customer_id);
CREATE INDEX idx_budgets_date ON public.budgets(event_date);
CREATE INDEX idx_budget_items_budget ON public.budget_items(budget_id);
CREATE INDEX idx_recipe_ingredients_recipe ON public.recipe_ingredients(recipe_id);