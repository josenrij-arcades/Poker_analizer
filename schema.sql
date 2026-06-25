-- =========================================================
-- ESQUEMA POKER TRACKER
-- Corre este script en Supabase > SQL Editor > New query
-- =========================================================

-- 1. PROFILES -------------------------------------------------
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique,
  bankroll numeric default 0,
  stakes_played text[] default '{}',
  created_at timestamp with time zone default now()
);

alter table profiles enable row level security;

create policy "Usuario ve su propio perfil"
  on profiles for select
  using (auth.uid() = id);

create policy "Usuario edita su propio perfil"
  on profiles for update
  using (auth.uid() = id);

create policy "Usuario crea su propio perfil"
  on profiles for insert
  with check (auth.uid() = id);


-- 2. HANDS ------------------------------------------------------
create table hands (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  raw_text text not null,
  stake text,
  result numeric,
  position text,
  played_at timestamp with time zone,
  created_at timestamp with time zone default now()
);

alter table hands enable row level security;

create policy "Usuario ve sus propias manos"
  on hands for select
  using (auth.uid() = user_id);

create policy "Usuario crea sus propias manos"
  on hands for insert
  with check (auth.uid() = user_id);

create policy "Usuario edita sus propias manos"
  on hands for update
  using (auth.uid() = user_id);

create policy "Usuario borra sus propias manos"
  on hands for delete
  using (auth.uid() = user_id);


-- 3. NOTES --------------------------------------------------------
create table notes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  hand_id uuid references hands on delete cascade,
  content text not null,
  created_at timestamp with time zone default now()
);

alter table notes enable row level security;

create policy "Usuario ve sus propias notas"
  on notes for select
  using (auth.uid() = user_id);

create policy "Usuario crea sus propias notas"
  on notes for insert
  with check (auth.uid() = user_id);

create policy "Usuario edita sus propias notas"
  on notes for update
  using (auth.uid() = user_id);

create policy "Usuario borra sus propias notas"
  on notes for delete
  using (auth.uid() = user_id);


-- 4. THEORY_ARTICLES (contenido público, no requiere RLS de usuario) ----
create table theory_articles (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  slug text unique not null,
  category text,
  content text not null,
  created_at timestamp with time zone default now()
);

alter table theory_articles enable row level security;

create policy "Cualquiera puede leer teoria"
  on theory_articles for select
  using (true);

-- Nota: el insert/update de artículos lo harás tú manualmente desde el
-- dashboard de Supabase (Table Editor) por ahora, no desde la app.


-- 5. Datos de ejemplo para theory_articles -------------------------
insert into theory_articles (title, slug, category, content) values
('Qué es un C-Bet', 'que-es-cbet', 'postflop',
 'Un continuation bet (c-bet) es la apuesta que hace el jugador que fue el último en subir preflop, realizada en el flop, sin importar si conectó con el board. Sirve para mantener la iniciativa y representar fuerza.'),
('Qué es un 3-Bet', 'que-es-3bet', 'preflop',
 'Un 3-bet es la segunda subida en una secuencia preflop: alguien abre, y tú re-subes. Puede ser por valor (manos fuertes) o como bluff dentro de un rango balanceado.'),
('Qué es ICM', 'que-es-icm', 'torneos',
 'ICM (Independent Chip Model) es un modelo matemático que convierte tus fichas en torneo a valor en dinero real, considerando la estructura de premios. Es clave para decisiones push/fold cerca de la burbuja.');
