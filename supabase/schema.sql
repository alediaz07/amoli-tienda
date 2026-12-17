-- AMOLÍ · esquema de Supabase (documentos JSONB + RLS)
-- Público: lee catálogo y ajustes, envía pedidos (vía función) y eventos.
-- Dueña (usuario autenticado): lee/escribe todo.

create table if not exists public.products  (id text primary key, data jsonb not null, created_at bigint not null default (extract(epoch from now()) * 1000)::bigint);
alter table public.products add column if not exists storefront_data jsonb generated always as (data - 'model') stored;
create table if not exists public.orders    (id text primary key, code text unique not null, data jsonb not null, created_at bigint not null);
create table if not exists public.movements (id text primary key, data jsonb not null, ts bigint not null);
create table if not exists public.events    (id text primary key, data jsonb not null, ts bigint not null);
create table if not exists public.settings  (id text primary key, data jsonb not null);
create sequence if not exists public.order_seq;

alter table public.products  enable row level security;
alter table public.orders    enable row level security;
alter table public.movements enable row level security;
alter table public.events    enable row level security;
alter table public.settings  enable row level security;

-- Permisos de tabla
grant select on public.products, public.settings to anon;
grant insert on public.events to anon;
grant select, insert, update, delete on public.products, public.orders, public.movements, public.events, public.settings to authenticated;

-- Políticas
drop policy if exists products_read on public.products;
create policy products_read on public.products for select to anon, authenticated using (true);
drop policy if exists products_write on public.products;
create policy products_write on public.products for all to authenticated using (true) with check (true);

drop policy if exists settings_read on public.settings;
create policy settings_read on public.settings for select to anon, authenticated using (true);
drop policy if exists settings_write on public.settings;
create policy settings_write on public.settings for all to authenticated using (true) with check (true);

drop policy if exists orders_owner on public.orders;
create policy orders_owner on public.orders for all to authenticated using (true) with check (true);
drop policy if exists movements_owner on public.movements;
create policy movements_owner on public.movements for all to authenticated using (true) with check (true);

drop policy if exists events_insert on public.events;
create policy events_insert on public.events for insert to anon, authenticated with check (true);
drop policy if exists events_read on public.events;
create policy events_read on public.events for select to authenticated using (true);

-- Crear pedido: valida y descuenta stock de forma atómica (la clienta no escribe tablas directamente)
-- Linked sets: price and membership are derived from the live catalog.
-- A set is expanded to two ordinary inventory/order lines in the same transaction.
CREATE OR REPLACE FUNCTION public.create_order(
  p_customer jsonb, p_delivery text, p_payment text, p_items jsonb, p_shipping integer
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $function$
DECLARE
  it jsonb; pd jsonb; v jsonb; nv jsonb; found_v boolean; stock int; qty int; reserved int;
  items_out jsonb := '[]'::jsonb; items_in jsonb := '[]'::jsonb; subtotal numeric := 0;
  code text; now_ms bigint := (extract(epoch from now()) * 1000)::bigint;
  oid text := 'o_' || replace(gen_random_uuid()::text, '-', ''); price numeric; ord jsonb;
  parent jsonb; top_p jsonb; short_p jsonb; leggings_p jsonb;
  top_choice jsonb; short_choice jsonb; leggings_choice jsonb;
  set_price numeric; top_price numeric; short_price numeric; leggings_price numeric;
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'El carrito está vacío.';
  END IF;
  PERFORM id FROM public.products WHERE id IN (
    SELECT value->>'productId' FROM jsonb_array_elements(p_items)
    UNION SELECT value->'setSelection'->'top'->>'productId' FROM jsonb_array_elements(p_items)
    UNION SELECT value->'setSelection'->'short'->>'productId' FROM jsonb_array_elements(p_items)
    UNION SELECT value->'setSelection'->'leggings'->>'productId' FROM jsonb_array_elements(p_items)
  ) ORDER BY id FOR UPDATE;
  FOR it IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    qty := (it->>'qty')::int;
    IF qty IS NULL OR qty <= 0 THEN RAISE EXCEPTION 'Cantidad inválida.'; END IF;
    IF it->'setSelection' IS NULL OR it->'setSelection' = 'null'::jsonb THEN
      items_in := items_in || jsonb_build_array(it - '_setPrice' - 'setSelection');
      CONTINUE;
    END IF;
    SELECT data INTO parent FROM public.products WHERE id = it->>'productId';
    top_choice := it->'setSelection'->'top';
    short_choice := it->'setSelection'->'short';
    leggings_choice := it->'setSelection'->'leggings';
    SELECT data INTO top_p FROM public.products WHERE id = top_choice->>'productId';
    SELECT data INTO short_p FROM public.products WHERE id = short_choice->>'productId';
    SELECT data INTO leggings_p FROM public.products WHERE id = leggings_choice->>'productId';
    IF parent IS NULL OR NOT coalesce((parent->>'active')::boolean,false)
      OR jsonb_typeof(parent->'setConfig') IS DISTINCT FROM 'object'
      OR top_p IS NULL OR short_p IS NULL OR leggings_p IS NULL
      OR top_choice->>'productId' IN (short_choice->>'productId',leggings_choice->>'productId')
      OR short_choice->>'productId' = leggings_choice->>'productId'
      OR NOT coalesce((top_p->>'active')::boolean,false)
      OR NOT coalesce((short_p->>'active')::boolean,false)
      OR NOT coalesce((leggings_p->>'active')::boolean,false)
      OR jsonb_typeof(top_p->'setConfig') = 'object'
      OR jsonb_typeof(short_p->'setConfig') = 'object'
      OR jsonb_typeof(leggings_p->'setConfig') = 'object'
      OR top_p->>'category' IS DISTINCT FROM 'tops'
      OR short_p->>'category' IS DISTINCT FROM 'shorts'
      OR leggings_p->>'category' IS DISTINCT FROM 'leggings'
      OR NOT coalesce((coalesce(parent->'setConfig'->'topIds',parent->'setConfig'->'upperIds')) ? (top_choice->>'productId'),false)
      OR NOT coalesce((coalesce(parent->'setConfig'->'shortIds',parent->'setConfig'->'lowerIds')) ? (short_choice->>'productId'),false)
      OR NOT coalesce((coalesce(parent->'setConfig'->'leggingIds',parent->'setConfig'->'lowerIds')) ? (leggings_choice->>'productId'),false)
    THEN RAISE EXCEPTION 'El conjunto seleccionado ya no está disponible.'; END IF;
    top_price := (top_p->>'price')::numeric;
    short_price := (short_p->>'price')::numeric;
    leggings_price := (leggings_p->>'price')::numeric;
    set_price := top_price + short_price + leggings_price;
    IF coalesce((parent->'setConfig'->>'specialPrice')::numeric,0) > 0 THEN
      set_price := least(set_price,(parent->'setConfig'->>'specialPrice')::numeric);
    END IF;
    top_price := least(top_price,set_price);
    short_price := least(short_price,greatest(0,set_price-top_price));
    leggings_price := set_price-top_price-short_price;
    items_in := items_in || jsonb_build_array(
      jsonb_build_object('productId',top_choice->>'productId','variantId',top_choice->>'variantId','qty',qty,'_setPrice',top_price),
      jsonb_build_object('productId',short_choice->>'productId','variantId',short_choice->>'variantId','qty',qty,'_setPrice',short_price),
      jsonb_build_object('productId',leggings_choice->>'productId','variantId',leggings_choice->>'variantId','qty',qty,'_setPrice',leggings_price)
    );
  END LOOP;

  code := 'AM-' || lpad(nextval('public.order_seq')::text, 4, '0');
  FOR it IN SELECT * FROM jsonb_array_elements(items_in) LOOP
    qty := (it->>'qty')::int;
    SELECT data INTO pd FROM public.products WHERE id = it->>'productId' FOR UPDATE;
    IF pd IS NULL OR NOT coalesce((pd->>'active')::boolean,false) OR jsonb_typeof(pd->'setConfig') = 'object' THEN
      RAISE EXCEPTION 'La prenda seleccionada ya no está disponible.';
    END IF;
    found_v := false; nv := '[]'::jsonb;
    FOR v IN SELECT * FROM jsonb_array_elements(pd->'variants') LOOP
      IF v->>'id' = it->>'variantId' THEN
        found_v := true;
        stock := (v->>'stock')::int;
        IF NOT coalesce((v->>'preorder')::boolean,false) AND stock < qty THEN
          RAISE EXCEPTION 'Solo quedan % de «%» (%, %).',stock,pd->>'name',v->>'color',v->>'size';
        END IF;
        reserved := least(stock,qty);
        price := coalesce((it->>'_setPrice')::numeric,(pd->>'price')::numeric);
        subtotal := subtotal + price * qty;
        items_out := items_out || jsonb_build_array(jsonb_build_object(
          'productId',it->>'productId','variantId',v->>'id','name',pd->>'name','size',v->>'size','color',v->>'color',
          'price',price,'qty',qty,'reservedQty',reserved,'image',coalesce(pd->'colorImages'->(v->>'color')->>0,pd->'images'->>0)));
        v := jsonb_set(v,'{stock}',to_jsonb(greatest(0,stock-qty)));
      END IF;
      nv := nv || jsonb_build_array(v);
    END LOOP;
    IF NOT found_v THEN RAISE EXCEPTION 'La talla seleccionada ya no está disponible.'; END IF;
    UPDATE public.products SET data=jsonb_set(pd,'{variants}',nv) WHERE id=it->>'productId';
    INSERT INTO public.movements(id,data,ts) VALUES (
      'm_' || replace(gen_random_uuid()::text,'-',''),
      jsonb_build_object('productId',it->>'productId','variantId',it->>'variantId','delta',-reserved,'reason','Pedido '||code,'ts',now_ms),now_ms);
  END LOOP;
  ord := jsonb_build_object('id',oid,'code',code,'status','pendiente','customer',p_customer,'delivery',p_delivery,
    'payment',p_payment,'items',items_out,'subtotal',subtotal,'shipping',greatest(0,p_shipping),
    'total',subtotal+greatest(0,p_shipping),'createdAt',now_ms,'stockReserved',true);
  INSERT INTO public.orders(id,code,data,created_at) VALUES (oid,code,ord,now_ms);
  RETURN ord;
END $function$;


-- Ajuste manual de inventario (solo dueña)
create or replace function public.adjust_stock(p_product text, p_variant text, p_delta integer, p_reason text)
returns void language plpgsql security invoker set search_path = public as $$
declare pd jsonb; v jsonb; nv jsonb := '[]'::jsonb; now_ms bigint := (extract(epoch from now()) * 1000)::bigint;
begin
  if auth.uid() is null then raise exception 'No autorizado'; end if;
  select data into pd from products where id = p_product for update;
  if pd is null then return; end if;
  for v in select * from jsonb_array_elements(pd->'variants') loop
    if v->>'id' = p_variant then
      v := jsonb_set(v, '{stock}', to_jsonb(greatest(0, (v->>'stock')::int + p_delta)));
    end if;
    nv := nv || jsonb_build_array(v);
  end loop;
  update products set data = jsonb_set(pd, '{variants}', nv) where id = p_product;
  insert into movements(id, data, ts) values (
    'm_' || replace(gen_random_uuid()::text, '-', ''),
    jsonb_build_object('id', 'm', 'productId', p_product, 'variantId', p_variant, 'delta', p_delta, 'reason', p_reason, 'ts', now_ms),
    now_ms);
end $$;

revoke execute on function public.create_order(jsonb, text, text, jsonb, integer) from public;
revoke execute on function public.adjust_stock(text, text, integer, text) from public, anon;
grant execute on function public.create_order(jsonb, text, text, jsonb, integer) to anon, authenticated;
grant execute on function public.adjust_stock(text, text, integer, text) to authenticated;
grant usage, select on sequence public.order_seq to authenticated;

-- Tiempo real para que el panel y la tienda se actualicen solos
alter publication supabase_realtime add table public.products, public.orders, public.settings;

