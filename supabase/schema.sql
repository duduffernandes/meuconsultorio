-- =========================================================
-- MeuConsultório Ginecologia — esquema do banco (Supabase)
-- Cole este arquivo inteiro em: Supabase > SQL Editor > New query > Run
-- Cada médico(a) só enxerga os próprios dados (Row Level Security).
-- =========================================================

create extension if not exists "pgcrypto";

-- ---------- Perfil do médico ----------
create table if not exists public.medicos (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '',
  crm text not null default '',
  especialidade text not null default 'Ginecologia e Obstetrícia',
  endereco text default '',
  telefone text default '',
  created_at timestamptz not null default now()
);

-- cria o perfil automaticamente quando um usuário se cadastra
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.medicos (id, nome)
  values (new.id, coalesce(new.raw_user_meta_data->>'nome', ''))
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Pacientes ----------
create table if not exists public.pacientes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null,
  cpf text,
  data_nascimento date,
  telefone text,
  email text,
  endereco text,
  convenio text,
  alergias text default 'Nega',
  ativo boolean not null default true,
  foto_path text,
  created_at timestamptz not null default now()
);
create index if not exists pacientes_nome_idx on public.pacientes (owner_id, nome);

-- ---------- Antecedentes (1 por paciente) ----------
create table if not exists public.antecedentes (
  paciente_id uuid primary key references public.pacientes(id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  menarca text,
  ciclo text,
  dum date,
  gestacoes int default 0,
  partos int default 0,
  abortos int default 0,
  metodo_contraceptivo text,
  comorbidades text,
  cirurgias text,
  medicamentos text,
  historico_familiar text,
  habitos text,
  updated_at timestamptz not null default now()
);

-- ---------- Consultas ----------
create table if not exists public.consultas (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  paciente_id uuid not null references public.pacientes(id) on delete cascade,
  data date not null default current_date,
  motivo text,
  queixa text,
  anamnese text,
  pa text,
  imc text,
  exame_fisico text,
  exames_solicitados text[] not null default '{}',
  exames_outros text,
  conduta text[] not null default '{}',
  conduta_outros text,
  status text not null default 'rascunho' check (status in ('rascunho','finalizada')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists consultas_pac_idx on public.consultas (paciente_id, data desc);

-- ---------- Exames ----------
create table if not exists public.exames (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  paciente_id uuid not null references public.pacientes(id) on delete cascade,
  consulta_id uuid references public.consultas(id) on delete set null,
  nome text not null,
  data_solicitacao date not null default current_date,
  data_resultado date,
  resultado text,
  status text not null default 'solicitado' check (status in ('solicitado','realizado')),
  created_at timestamptz not null default now()
);

-- ---------- Receitas e atestados ----------
create table if not exists public.prescricoes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  paciente_id uuid not null references public.pacientes(id) on delete cascade,
  consulta_id uuid references public.consultas(id) on delete set null,
  tipo text not null check (tipo in ('receita','atestado')),
  conteudo text not null,
  data date not null default current_date,
  created_at timestamptz not null default now()
);

-- ---------- Evoluções ----------
create table if not exists public.evolucoes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  paciente_id uuid not null references public.pacientes(id) on delete cascade,
  data date not null default current_date,
  texto text not null,
  created_at timestamptz not null default now()
);

-- ---------- Anexos (arquivos ficam no Storage) ----------
create table if not exists public.anexos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  paciente_id uuid not null references public.pacientes(id) on delete cascade,
  consulta_id uuid references public.consultas(id) on delete set null,
  nome text not null,
  path text not null,
  tamanho bigint,
  mime text,
  created_at timestamptz not null default now()
);

-- ---------- Agenda ----------
create table if not exists public.agendamentos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  paciente_id uuid references public.pacientes(id) on delete cascade,
  data_hora timestamptz not null,
  duracao_min int not null default 30,
  tipo text default 'Consulta',
  status text not null default 'agendado' check (status in ('agendado','confirmado','atendido','faltou','cancelado')),
  observacao text,
  created_at timestamptz not null default now()
);
create index if not exists agend_data_idx on public.agendamentos (owner_id, data_hora);

-- =========================================================
-- Row Level Security
-- =========================================================
alter table public.medicos enable row level security;
drop policy if exists "medico_proprio" on public.medicos;
create policy "medico_proprio" on public.medicos
  for all using (id = auth.uid()) with check (id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['pacientes','antecedentes','consultas','exames','prescricoes','evolucoes','anexos','agendamentos']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "dono" on public.%I', t);
    execute format('create policy "dono" on public.%I for all using (owner_id = auth.uid()) with check (owner_id = auth.uid())', t);
  end loop;
end $$;

-- Permissões da API: somente usuários logados (nunca anônimos)
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;

-- =========================================================
-- Storage: bucket privado para anexos e fotos
-- Arquivos salvos em  <uid do médico>/<paciente>/<arquivo>
-- =========================================================
insert into storage.buckets (id, name, public)
values ('anexos', 'anexos', false)
on conflict (id) do nothing;

drop policy if exists "anexos_dono_select" on storage.objects;
drop policy if exists "anexos_dono_insert" on storage.objects;
drop policy if exists "anexos_dono_update" on storage.objects;
drop policy if exists "anexos_dono_delete" on storage.objects;

create policy "anexos_dono_select" on storage.objects for select
  using (bucket_id = 'anexos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "anexos_dono_insert" on storage.objects for insert
  with check (bucket_id = 'anexos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "anexos_dono_update" on storage.objects for update
  using (bucket_id = 'anexos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "anexos_dono_delete" on storage.objects for delete
  using (bucket_id = 'anexos' and (storage.foldername(name))[1] = auth.uid()::text);
