-- AMOLÍ · esquema de Supabase (documentos JSONB + RLS)
-- Público: lee catálogo y ajustes, envía pedidos (vía función) y eventos.
-- Dueña (usuario autenticado): lee/escribe todo.

create table if not exists public.products  (id text primary key, data jsonb not null, created_at bigint not null default (extract(epoch from now()) * 1000)::bigint);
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
create or replace function public.create_order(
  p_customer jsonb, p_delivery text, p_payment text, p_items jsonb, p_shipping integer
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  it jsonb; pd jsonb; v jsonb; nv jsonb; found_v boolean; stock int; qty int;
  items_out jsonb := '[]'::jsonb; subtotal numeric := 0; code text; now_ms bigint := (extract(epoch from now()) * 1000)::bigint;
  oid text := 'o_' || replace(gen_random_uuid()::text, '-', ''); price numeric; ord jsonb;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'El carrito está vacío.';
  end if;
  code := 'AM-' || lpad(nextval('public.order_seq')::text, 4, '0');
  for it in select * from jsonb_array_elements(p_items) loop
    qty := greatest(1, (it->>'qty')::int);
    select data into pd from products where id = it->>'productId' for update;
    if pd is null or not coalesce((pd->>'active')::boolean, false) then
      raise exception '«%» ya no está disponible.', it->>'name';
    end if;
    found_v := false; nv := '[]'::jsonb;
    for v in select * from jsonb_array_elements(pd->'variants') loop
      if v->>'id' = it->>'variantId' then
        found_v := true;
        stock := (v->>'stock')::int;
        if not coalesce((v->>'preorder')::boolean, false) and stock < qty then
          if stock = 0 then
            raise exception '«%» (%, %) se agotó.', it->>'name', it->>'color', it->>'size';
          else
            raise exception 'Solo quedan % de «%» (%, %).', stock, it->>'name', it->>'color', it->>'size';
          end if;
        end if;
        v := jsonb_set(v, '{stock}', to_jsonb(greatest(0, stock - qty)));
      end if;
      nv := nv || jsonb_build_array(v);
    end loop;
    if not found_v then raise exception '«%» ya no está disponible.', it->>'name'; end if;
    update products set data = jsonb_set(pd, '{variants}', nv) where id = it->>'productId';
    price := (pd->>'price')::numeric;
    subtotal := subtotal + price * qty;
    items_out := items_out || jsonb_build_array(jsonb_set(jsonb_set(it, '{price}', to_jsonb(price)), '{qty}', to_jsonb(qty)));
    insert into movements(id, data, ts) values (
      'm_' || replace(gen_random_uuid()::text, '-', ''),
      jsonb_build_object('id', 'm', 'productId', it->>'productId', 'variantId', it->>'variantId', 'delta', -qty, 'reason', 'Pedido ' || code, 'ts', now_ms),
      now_ms);
  end loop;
  ord := jsonb_build_object('id', oid, 'code', code, 'status', 'pendiente', 'customer', p_customer, 'delivery', p_delivery,
    'payment', p_payment, 'items', items_out, 'subtotal', subtotal, 'shipping', greatest(0, p_shipping),
    'total', subtotal + greatest(0, p_shipping), 'createdAt', now_ms, 'stockReserved', true);
  insert into orders(id, code, data, created_at) values (oid, code, ord, now_ms);
  return ord;
end $$;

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
