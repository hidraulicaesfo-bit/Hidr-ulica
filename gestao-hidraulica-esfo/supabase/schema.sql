-- =====================================================================
--  GESTÃO HIDRÁULICA EsFO — Banco de dados (Supabase / PostgreSQL)
--  Como usar: Supabase → SQL Editor → New query → cole TUDO → Run.
--  Pode ser executado mais de uma vez sem apagar dados.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. TABELAS
-- ---------------------------------------------------------------------

-- Configurações estruturais do app (uma única linha, id = 1)
create table if not exists public.app_settings (
  id            int primary key default 1 check (id = 1),
  app_title     text   not null default 'Gestão Hidráulica',
  app_subtitle  text   not null default 'Bloco EsFO - PMPR',
  logo_url      text   not null default '/logo-esfo.png',
  email_domains text[] not null default array['pm.pr.gov.br'],
  low_stock     int    not null default 3 check (low_stock >= 0),
  locais        text[] not null default array['Banheiro 1º andar','Banheiro 2º andar','Banheiro 3º andar','Pia do corredor','Lavanderia','Bebedouro'],
  updated_at    timestamptz not null default now()
);
insert into public.app_settings (id) values (1) on conflict (id) do nothing;

-- Perfis (um por usuário do Supabase Auth)
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  nome_guerra   text not null,
  nome_completo text not null,
  email         text not null unique,
  role          text not null default 'nivel_3' check (role in ('nivel_1','nivel_2','nivel_3')),
  status        text not null default 'pendente' check (status in ('pendente','ativo')),
  created_at    timestamptz not null default now()
);

-- Estoque de materiais
create table if not exists public.materiais (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null,
  unidade    text not null default 'un',
  qtd        int  not null default 0 check (qtd >= 0),   -- o estoque nunca fica negativo
  created_at timestamptz not null default now()
);
create unique index if not exists materiais_nome_unico on public.materiais (lower(nome));

-- Chamados
create table if not exists public.chamados (
  id             uuid primary key default gen_random_uuid(),
  descricao      text not null,
  localizacao    text not null,
  especializada  boolean not null default false,
  status         text not null default 'aberto'
                 check (status in ('aberto','pendente','especializada','realizado')),
  responsavel_id uuid references public.profiles(id) on delete set null,
  criado_por     uuid references public.profiles(id) on delete set null,
  criado_em      timestamptz not null default now(),
  concluido_em   timestamptz,
  fotos_antes    text[] not null default '{}',   -- caminhos no bucket "fotos"
  fotos_depois   text[] not null default '{}'
);
create index if not exists chamados_criado_em_idx  on public.chamados (criado_em desc);
create index if not exists chamados_responsavel_idx on public.chamados (responsavel_id);

-- Histórico de cada chamado
create table if not exists public.chamado_historico (
  id         uuid primary key default gen_random_uuid(),
  chamado_id uuid not null references public.chamados(id) on delete cascade,
  tipo       text not null,
  texto      text not null,
  autor_id   uuid references public.profiles(id) on delete set null,
  em         timestamptz not null default clock_timestamp()
);
create index if not exists historico_chamado_idx on public.chamado_historico (chamado_id);

-- Materiais baixados em cada chamado
create table if not exists public.materiais_usados (
  id          uuid primary key default gen_random_uuid(),
  chamado_id  uuid not null references public.chamados(id) on delete cascade,
  material_id uuid references public.materiais(id) on delete set null,
  nome        text not null,
  qtd         int  not null check (qtd > 0),
  autor_id    uuid references public.profiles(id) on delete set null,
  em          timestamptz not null default now()
);
create index if not exists usados_chamado_idx on public.materiais_usados (chamado_id);

-- Movimentações de estoque (auditoria)
create table if not exists public.movimentos (
  id          uuid primary key default gen_random_uuid(),
  material_id uuid references public.materiais(id) on delete set null,
  nome        text not null,
  delta       int  not null,
  motivo      text not null,
  autor_id    uuid references public.profiles(id) on delete set null,
  em          timestamptz not null default clock_timestamp()
);
create index if not exists movimentos_em_idx on public.movimentos (em desc);

-- ---------------------------------------------------------------------
-- 2. FUNÇÕES AUXILIARES DE PERMISSÃO
-- ---------------------------------------------------------------------

-- Nível do usuário logado (1, 2 ou 3). NULL se não estiver aprovado.
create or replace function public.meu_nivel() returns int
language sql stable security definer set search_path = public as $$
  select case role when 'nivel_1' then 1 when 'nivel_2' then 2 else 3 end
  from public.profiles where id = auth.uid() and status = 'ativo'
$$;

create or replace function public.usuario_ativo() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'ativo')
$$;

-- Garante que o usuário está aprovado e tem nível suficiente (1 = mais alto)
create or replace function public.exigir_nivel(p_max int) returns int
language plpgsql stable security definer set search_path = public as $$
declare n int := public.meu_nivel();
begin
  if n is null then raise exception 'Acesso negado: cadastro não aprovado.'; end if;
  if n > p_max then raise exception 'Sem permissão para esta ação.'; end if;
  return n;
end $$;

-- Regra oficial de status: Vermelho → Amarelo → Roxo → Verde
create or replace function public.calc_status(p_realizado boolean, p_esp boolean, p_resp uuid) returns text
language sql immutable as $$
  select case when p_realizado then 'realizado'
              when p_esp then 'especializada'
              when p_resp is not null then 'pendente'
              else 'aberto' end
$$;

create or replace function public.registrar_historico(p_chamado uuid, p_tipo text, p_texto text) returns void
language sql security definer set search_path = public as $$
  insert into public.chamado_historico (chamado_id, tipo, texto, autor_id) values (p_chamado, p_tipo, p_texto, auth.uid());
$$;
revoke execute on function public.registrar_historico(uuid, text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 3. CADASTRO: validação do domínio + criação automática do perfil
-- ---------------------------------------------------------------------

create or replace function public.validar_dominio_email() returns trigger
language plpgsql security definer set search_path = public as $$
declare doms text[];
begin
  select email_domains into doms from public.app_settings where id = 1;
  if doms is null or not (lower(split_part(new.email, '@', 2)) = any (doms)) then
    raise exception 'Use seu e-mail institucional (@%).', array_to_string(doms, ', @');
  end if;
  return new;
end $$;

drop trigger if exists antes_cadastro_valida_dominio on auth.users;
create trigger antes_cadastro_valida_dominio
  before insert on auth.users for each row execute function public.validar_dominio_email();

-- O PRIMEIRO usuário cadastrado vira Nível 1 (Admin) já aprovado.
-- Os demais entram como Nível 3, aguardando aprovação.
create or replace function public.criar_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
declare primeiro boolean;
begin
  select not exists (select 1 from public.profiles where role = 'nivel_1' and status = 'ativo') into primeiro;
  insert into public.profiles (id, nome_guerra, nome_completo, email, role, status)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'nome_guerra'), ''), split_part(new.email, '@', 1)),
    coalesce(nullif(trim(new.raw_user_meta_data->>'nome_completo'), ''), split_part(new.email, '@', 1)),
    lower(new.email),
    case when primeiro then 'nivel_1' else 'nivel_3' end,
    case when primeiro then 'ativo' else 'pendente' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists depois_cadastro_cria_perfil on auth.users;
create trigger depois_cadastro_cria_perfil
  after insert on auth.users for each row execute function public.criar_perfil();

-- ---------------------------------------------------------------------
-- 4. AÇÕES DOS CHAMADOS (todas as escritas passam por estas funções)
-- ---------------------------------------------------------------------

create or replace function public.criar_chamado(p_descricao text, p_local text, p_especializada boolean, p_fotos text[])
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  perform public.exigir_nivel(3);
  if coalesce(trim(p_descricao), '') = '' or coalesce(trim(p_local), '') = '' then
    raise exception 'Informe a descrição e o local do problema.';
  end if;
  if coalesce(array_length(p_fotos, 1), 0) > 12 then raise exception 'Máximo de 12 fotos por chamado.'; end if;
  insert into public.chamados (descricao, localizacao, especializada, status, criado_por, fotos_antes)
  values (trim(p_descricao), trim(p_local), coalesce(p_especializada, false),
          public.calc_status(false, coalesce(p_especializada, false), null), auth.uid(), coalesce(p_fotos, '{}'))
  returning id into v_id;
  perform public.registrar_historico(v_id, 'criado',
    case when p_especializada then 'Chamado aberto — status Roxo (necessita de especializada)' else 'Chamado aberto' end);
  return v_id;
end $$;

create or replace function public.atribuir_chamado(p_chamado uuid, p_responsavel uuid)
returns void language plpgsql security definer set search_path = public as $$
declare n int := public.exigir_nivel(3); c public.chamados; alvo public.profiles;
begin
  select * into c from public.chamados where id = p_chamado for update;
  if not found then raise exception 'Chamado não encontrado.'; end if;
  if c.status = 'realizado' then raise exception 'Chamado já realizado. Reabra antes de reatribuir.'; end if;
  if p_responsavel is not null then
    select * into alvo from public.profiles where id = p_responsavel and status = 'ativo';
    if not found then raise exception 'Selecione um cadete ativo.'; end if;
  end if;
  if n = 3 and (p_responsavel is distinct from auth.uid() or c.responsavel_id is not null) then
    raise exception 'Sem permissão para esta atribuição.';
  end if;
  if n = 2 and p_responsavel is not null and alvo.role <> 'nivel_3' then
    raise exception 'O Nível 2 atribui apenas executores (Nível 3).';
  end if;
  update public.chamados set responsavel_id = p_responsavel,
         status = public.calc_status(false, c.especializada, p_responsavel)
   where id = p_chamado;
  perform public.registrar_historico(p_chamado, 'atribuido',
    case when p_responsavel is null then 'Atribuição removida'
         when n = 3 then 'Assumido por ' || alvo.nome_guerra
         else 'Atribuído a ' || alvo.nome_guerra end);
end $$;

create or replace function public.definir_especializada(p_chamado uuid, p_valor boolean)
returns void language plpgsql security definer set search_path = public as $$
declare n int := public.exigir_nivel(3); c public.chamados; v_status text;
begin
  select * into c from public.chamados where id = p_chamado for update;
  if not found then raise exception 'Chamado não encontrado.'; end if;
  if n = 3 and c.responsavel_id is distinct from auth.uid() then
    raise exception 'Somente o responsável ou um Gerente/Admin pode alterar.';
  end if;
  if c.status = 'realizado' then raise exception 'Chamado já realizado. Reabra antes de alterar.'; end if;
  v_status := public.calc_status(false, p_valor, c.responsavel_id);
  update public.chamados set especializada = p_valor, status = v_status where id = p_chamado;
  perform public.registrar_historico(p_chamado, 'especializada',
    case when p_valor then 'Marcado: necessita de especializada — status Roxo'
         when v_status = 'pendente' then 'Desmarcado: não necessita de especializada — status Amarelo'
         else 'Desmarcado: não necessita de especializada — status Vermelho' end);
end $$;

-- Salva a ficha do reparo e dá baixa no estoque (tudo ou nada: se faltar material, nada é gravado)
create or replace function public.salvar_reparo(p_chamado uuid, p_obs text, p_fotos text[], p_materiais jsonb, p_concluir boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  n int := public.exigir_nivel(3);
  c public.chamados;
  m public.materiais;
  item record;
  v_obs text := nullif(trim(coalesce(p_obs, '')), '');
  v_nfotos int := coalesce(array_length(p_fotos, 1), 0);
  v_lista text := '';
  v_now timestamptz := now();
begin
  select * into c from public.chamados where id = p_chamado for update;
  if not found then raise exception 'Chamado não encontrado.'; end if;
  if n = 3 and c.responsavel_id is distinct from auth.uid() then
    raise exception 'Somente o responsável pode atualizar este reparo.';
  end if;
  if c.responsavel_id is null and not (c.especializada and n <= 2) then
    raise exception 'Atribua um responsável antes de registrar o reparo.';
  end if;
  if c.status = 'realizado' then raise exception 'Este chamado já foi concluído.'; end if;
  if p_concluir and c.especializada and v_obs is null and v_nfotos = 0 then
    raise exception 'Para concluir um reparo especializado, registre a observação ou a foto final do serviço.';
  end if;

  for item in
    select (e->>'material_id')::uuid as material_id, sum((e->>'qtd')::int) as qtd
      from jsonb_array_elements(coalesce(p_materiais, '[]'::jsonb)) e
     group by 1
  loop
    if item.qtd is null or item.qtd <= 0 then raise exception 'Informe quantidades inteiras maiores que zero.'; end if;
    select * into m from public.materiais where id = item.material_id for update;
    if not found then raise exception 'Material não encontrado no estoque.'; end if;
    if m.qtd < item.qtd then
      raise exception 'Estoque insuficiente: % (saldo %, pedido %)', m.nome, m.qtd, item.qtd;
    end if;
    update public.materiais set qtd = qtd - item.qtd where id = m.id;
    insert into public.materiais_usados (chamado_id, material_id, nome, qtd, autor_id, em)
      values (c.id, m.id, m.nome, item.qtd, auth.uid(), v_now);
    insert into public.movimentos (material_id, nome, delta, motivo, autor_id)
      values (m.id, m.nome, -item.qtd, 'Baixa no chamado ' || c.localizacao, auth.uid());
    v_lista := v_lista || case when v_lista = '' then '' else ', ' end || item.qtd || '× ' || m.nome;
  end loop;

  if v_lista <> '' then perform public.registrar_historico(c.id, 'material', 'Baixa de materiais: ' || v_lista); end if;
  if v_nfotos > 0 then perform public.registrar_historico(c.id, 'foto', v_nfotos || ' foto(s) do reparo adicionada(s)'); end if;
  perform public.registrar_historico(c.id,
    case when p_concluir then 'realizado' else 'obs' end,
    case when p_concluir and c.especializada then trim('Reparo especializado concluído. ' || coalesce(v_obs, ''))
         when p_concluir then coalesce(v_obs, 'Reparo concluído')
         else coalesce(v_obs, 'Ficha atualizada — reparo pendente') end);

  update public.chamados
     set fotos_depois = fotos_depois || coalesce(p_fotos, '{}'),
         status       = public.calc_status(p_concluir, c.especializada, c.responsavel_id),
         concluido_em = case when p_concluir then v_now else null end
   where id = c.id;
end $$;

create or replace function public.reabrir_chamado(p_chamado uuid)
returns void language plpgsql security definer set search_path = public as $$
declare c public.chamados;
begin
  perform public.exigir_nivel(2);
  select * into c from public.chamados where id = p_chamado for update;
  if not found then raise exception 'Chamado não encontrado.'; end if;
  update public.chamados set status = public.calc_status(false, c.especializada, c.responsavel_id), concluido_em = null
   where id = p_chamado;
  perform public.registrar_historico(p_chamado, 'reaberto', 'Chamado reaberto');
end $$;

-- Exclusão definitiva (Nível 1). Devolve os caminhos das fotos para o app apagá-las do Storage.
create or replace function public.excluir_chamado(p_chamado uuid)
returns text[] language plpgsql security definer set search_path = public as $$
declare v_fotos text[];
begin
  perform public.exigir_nivel(1);
  delete from public.chamados where id = p_chamado returning fotos_antes || fotos_depois into v_fotos;
  if not found then raise exception 'Chamado não encontrado.'; end if;
  return coalesce(v_fotos, '{}');
end $$;

-- ---------------------------------------------------------------------
-- 5. AÇÕES DO ESTOQUE
-- ---------------------------------------------------------------------

create or replace function public.material_criar(p_nome text, p_unidade text, p_qtd int)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  perform public.exigir_nivel(2);
  if coalesce(trim(p_nome), '') = '' then raise exception 'Informe o nome do material.'; end if;
  if p_qtd is null or p_qtd < 0 then raise exception 'Quantidade inicial inválida.'; end if;
  begin
    insert into public.materiais (nome, unidade, qtd)
    values (trim(p_nome), coalesce(nullif(trim(p_unidade), ''), 'un'), p_qtd) returning id into v_id;
  exception when unique_violation then
    raise exception 'Já existe um material com esse nome.';
  end;
  if p_qtd > 0 then
    insert into public.movimentos (material_id, nome, delta, motivo, autor_id) values (v_id, trim(p_nome), p_qtd, 'Cadastro inicial', auth.uid());
  end if;
  return v_id;
end $$;

create or replace function public.material_entrada(p_id uuid, p_qtd int)
returns void language plpgsql security definer set search_path = public as $$
declare m public.materiais;
begin
  perform public.exigir_nivel(2);
  if p_qtd is null or p_qtd <= 0 then raise exception 'Informe uma quantidade inteira maior que zero.'; end if;
  update public.materiais set qtd = qtd + p_qtd where id = p_id returning * into m;
  if not found then raise exception 'Material não encontrado.'; end if;
  insert into public.movimentos (material_id, nome, delta, motivo, autor_id) values (m.id, m.nome, p_qtd, 'Entrada de estoque', auth.uid());
end $$;

create or replace function public.material_ajustar(p_id uuid, p_nome text, p_unidade text, p_qtd int)
returns void language plpgsql security definer set search_path = public as $$
declare n int := public.exigir_nivel(2); m public.materiais; v_nome text := trim(p_nome); v_un text := coalesce(nullif(trim(p_unidade), ''), 'un');
begin
  select * into m from public.materiais where id = p_id for update;
  if not found then raise exception 'Material não encontrado.'; end if;
  if v_nome = '' then raise exception 'Informe o nome.'; end if;
  if p_qtd is null or p_qtd < 0 then raise exception 'A quantidade não pode ser negativa.'; end if;
  if n = 2 and (v_nome <> m.nome or v_un <> m.unidade) then
    raise exception 'Somente o Nível 1 altera nome e unidade do material.';
  end if;
  begin
    update public.materiais set nome = v_nome, unidade = v_un, qtd = p_qtd where id = p_id;
  exception when unique_violation then
    raise exception 'Já existe um material com esse nome.';
  end;
  if p_qtd <> m.qtd then
    insert into public.movimentos (material_id, nome, delta, motivo, autor_id) values (m.id, v_nome, p_qtd - m.qtd, 'Ajuste de inventário', auth.uid());
  end if;
end $$;

create or replace function public.material_excluir(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.exigir_nivel(1);
  delete from public.materiais where id = p_id;
end $$;

-- ---------------------------------------------------------------------
-- 6. GESTÃO DE USUÁRIOS (Níveis 1 e 2)
-- ---------------------------------------------------------------------

create or replace function public.atualizar_usuario(p_id uuid, p_nome_guerra text default null, p_nome_completo text default null,
                                                    p_role text default null, p_status text default null)
returns void language plpgsql security definer set search_path = public as $$
declare n int := public.exigir_nivel(2); alvo public.profiles;
begin
  select * into alvo from public.profiles where id = p_id for update;
  if not found then raise exception 'Usuário não encontrado.'; end if;
  if n = 2 and alvo.role <> 'nivel_3' then
    raise exception 'Sem permissão: o Nível 2 gerencia apenas usuários de Nível 3.';
  end if;
  if p_role is not null and p_role <> alvo.role and n <> 1 then
    raise exception 'Somente o Nível 1 altera níveis de acesso.';
  end if;
  if p_role is not null and p_role not in ('nivel_1','nivel_2','nivel_3') then raise exception 'Nível de acesso inválido.'; end if;
  if p_status is not null and p_status not in ('pendente','ativo') then raise exception 'Status inválido.'; end if;
  if alvo.role = 'nivel_1' and coalesce(p_role, alvo.role) <> 'nivel_1'
     and not exists (select 1 from public.profiles where role = 'nivel_1' and status = 'ativo' and id <> alvo.id) then
    raise exception 'Deve existir pelo menos um usuário Nível 1 ativo.';
  end if;
  update public.profiles
     set nome_guerra   = coalesce(nullif(trim(p_nome_guerra), ''), nome_guerra),
         nome_completo = coalesce(nullif(trim(p_nome_completo), ''), nome_completo),
         role          = coalesce(p_role, role),
         status        = coalesce(p_status, status)
   where id = p_id;
end $$;

-- Remove o usuário por completo (login + perfil). Chamados em aberto dele voltam para "sem atribuição".
create or replace function public.remover_usuario(p_id uuid)
returns void language plpgsql security definer set search_path = public, auth as $$
declare n int := public.exigir_nivel(2); alvo public.profiles; c record;
begin
  if p_id = auth.uid() then raise exception 'Você não pode remover a si mesmo.'; end if;
  select * into alvo from public.profiles where id = p_id;
  if not found then raise exception 'Usuário não encontrado.'; end if;
  if n = 2 and alvo.role <> 'nivel_3' then
    raise exception 'Sem permissão: o Nível 2 gerencia apenas usuários de Nível 3.';
  end if;
  if alvo.role = 'nivel_1' and alvo.status = 'ativo'
     and not exists (select 1 from public.profiles where role = 'nivel_1' and status = 'ativo' and id <> alvo.id) then
    raise exception 'Deve existir pelo menos um usuário Nível 1 ativo.';
  end if;
  for c in select id, especializada from public.chamados where responsavel_id = p_id and status <> 'realizado' loop
    update public.chamados set responsavel_id = null, status = public.calc_status(false, c.especializada, null) where id = c.id;
    perform public.registrar_historico(c.id, 'atribuido', 'Responsável ' || alvo.nome_guerra || ' removido do sistema — chamado sem atribuição');
  end loop;
  delete from auth.users where id = p_id;   -- apaga também o perfil (on delete cascade)
end $$;

-- ---------------------------------------------------------------------
-- 7. CONFIGURAÇÕES (somente Nível 1)
-- ---------------------------------------------------------------------

create or replace function public.salvar_configuracoes(p_app_title text, p_app_subtitle text, p_logo_url text,
                                                       p_email_domains text[], p_low_stock int, p_locais text[])
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.exigir_nivel(1);
  if coalesce(trim(p_app_title), '') = '' then raise exception 'Informe o título do app.'; end if;
  if coalesce(array_length(p_email_domains, 1), 0) = 0 then raise exception 'Mantenha pelo menos um domínio de e-mail permitido.'; end if;
  if p_low_stock is null or p_low_stock < 0 or p_low_stock > 9999 then raise exception 'Limite de estoque baixo inválido.'; end if;
  update public.app_settings
     set app_title = trim(p_app_title), app_subtitle = trim(coalesce(p_app_subtitle, '')), logo_url = trim(coalesce(p_logo_url, '')),
         email_domains = (select array_agg(distinct lower(trim(d))) from unnest(p_email_domains) d where trim(d) <> ''),
         low_stock = p_low_stock, locais = coalesce(p_locais, '{}'), updated_at = now()
   where id = 1;
end $$;

-- ---------------------------------------------------------------------
-- 8. SEGURANÇA (RLS): leitura só para usuários aprovados;
--    nenhuma escrita direta — tudo passa pelas funções acima.
-- ---------------------------------------------------------------------

alter table public.app_settings      enable row level security;
alter table public.profiles          enable row level security;
alter table public.materiais         enable row level security;
alter table public.chamados          enable row level security;
alter table public.chamado_historico enable row level security;
alter table public.materiais_usados  enable row level security;
alter table public.movimentos        enable row level security;

drop policy if exists "configuracoes: leitura publica" on public.app_settings;
create policy "configuracoes: leitura publica" on public.app_settings for select to anon, authenticated using (true);

drop policy if exists "perfis: leitura" on public.profiles;
create policy "perfis: leitura" on public.profiles for select to authenticated
  using (id = auth.uid() or public.usuario_ativo());

drop policy if exists "materiais: leitura" on public.materiais;
create policy "materiais: leitura" on public.materiais for select to authenticated using (public.usuario_ativo());

drop policy if exists "chamados: leitura" on public.chamados;
create policy "chamados: leitura" on public.chamados for select to authenticated using (public.usuario_ativo());

drop policy if exists "historico: leitura" on public.chamado_historico;
create policy "historico: leitura" on public.chamado_historico for select to authenticated using (public.usuario_ativo());

drop policy if exists "usados: leitura" on public.materiais_usados;
create policy "usados: leitura" on public.materiais_usados for select to authenticated using (public.usuario_ativo());

drop policy if exists "movimentos: leitura" on public.movimentos;
create policy "movimentos: leitura" on public.movimentos for select to authenticated using (public.usuario_ativo());

-- ---------------------------------------------------------------------
-- 9. STORAGE: bucket privado "fotos" (máx. 5 MB por foto)
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
                               allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "fotos: leitura" on storage.objects;
create policy "fotos: leitura" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and public.usuario_ativo());

drop policy if exists "fotos: envio" on storage.objects;
create policy "fotos: envio" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and public.usuario_ativo());

drop policy if exists "fotos: exclusao" on storage.objects;
create policy "fotos: exclusao" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and public.meu_nivel() = 1);

-- ---------------------------------------------------------------------
-- 10. TEMPO REAL: atualiza a tela de todos quando algo muda
-- ---------------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['chamados','chamado_historico','materiais','movimentos','profiles','app_settings'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 11. (OPCIONAL) MATERIAIS INICIAIS — apague este bloco se não quiser
-- ---------------------------------------------------------------------

insert into public.materiais (nome, unidade, qtd) values
  ('Fita veda rosca 18mm', 'rolo', 0),
  ('Registro de gaveta 3/4"', 'un', 0),
  ('Sifão sanfonado universal', 'un', 0),
  ('Reparo de válvula Hydra', 'kit', 0),
  ('Engate flexível 40cm', 'un', 0)
on conflict do nothing;

-- Pronto! Agora cadastre-se no app: o PRIMEIRO cadastro vira Nível 1 (Admin).
