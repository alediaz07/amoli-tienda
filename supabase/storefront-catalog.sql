ALTER TABLE public.products ADD COLUMN IF NOT EXISTS storefront_data jsonb GENERATED ALWAYS AS (data - 'model') STORED;
