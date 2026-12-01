-- Organização dos conteúdos por semana + suporte a código-fonte.
-- Execute este arquivo no SQL Editor do Supabase antes de publicar a v5.

alter table public.contents
  add column if not exists semana integer not null default 1,
  add column if not exists codigo_fonte text,
  add column if not exists linguagem_codigo text;

-- Evita semanas inválidas sem limitar o projeto a um semestre específico.
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'contents_semana_valida'
      and conrelid = 'public.contents'::regclass
  ) then
    alter table public.contents
      add constraint contents_semana_valida check (semana between 1 and 52);
  end if;
end $$;

create index if not exists contents_class_subject_semana_idx
  on public.contents (class_subject_id, semana, created_at desc);
