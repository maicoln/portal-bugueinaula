import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Headphones,
  LayoutDashboard,
  Radio,
  Sparkles,
  Users,
  UserRound,
} from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import LogoutButton from "@/components/LogoutButton";

const recursos = [
  {
    icon: BookOpen,
    title: "Materiais organizados",
    description: "Conteúdos, avisos e exercícios separados por disciplina.",
  },
  {
    icon: Radio,
    title: "Jukebox da turma",
    description: "Pedidos de música em uma fila compartilhada durante a aula.",
  },
  {
    icon: Users,
    title: "Feito para a turma",
    description: "Áreas próprias para alunos e professores, sem complicação.",
  },
];

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const primaryHref = user ? "/dashboard" : "/login";
  const primaryLabel = user ? "Ir para o painel" : "Entrar no portal";

  return (
    <div className="min-h-screen bg-[#0b0b0d] text-white selection:bg-purple-500/30">
      <nav className="border-b border-white/[0.06] bg-[#0b0b0d]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Buguei na Aula - início">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-600">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-sm font-black tracking-tight">
              BUGUE<span className="text-purple-400">INAULA</span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {!user && (
              <Link
                href="/cadastro"
                className="hidden px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-gray-400 transition hover:text-white sm:inline-flex"
              >
                Criar conta
              </Link>
            )}

            <Link
              href={primaryHref}
              className="inline-flex h-8 items-center gap-2 rounded-lg bg-white px-4 text-[10px] font-black uppercase tracking-wider !text-black transition hover:bg-purple-500 hover:!text-white"
            >
              {user && <LayoutDashboard className="h-3.5 w-3.5" />}
              {user ? "Painel" : "Entrar"}
            </Link>

            {user && (
              <>
                <Link
                  href="/perfil"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-gray-400 transition hover:border-purple-500/30 hover:text-purple-300"
                  aria-label="Abrir perfil"
                  title="Meu perfil"
                >
                  <UserRound className="h-3.5 w-3.5" />
                </Link>
                <LogoutButton compact className="!h-8 !w-8 !rounded-lg" />
              </>
            )}
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-5xl px-5 py-9 sm:px-6 sm:py-11 lg:py-12">
        <section className="grid items-center gap-7 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-purple-500/20 bg-purple-500/[0.08] px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.2em] text-purple-300">
              <Sparkles className="h-3 w-3" />
              Portal da turma
            </div>

            <h1 className="text-3xl font-black leading-[1.05] tracking-[-0.035em] sm:text-4xl lg:text-[2.8rem]">
              Conteúdo da aula e a rotina da turma em um só lugar.
            </h1>

            <p className="mt-4 max-w-xl text-sm font-medium leading-7 text-gray-400 sm:text-base">
              Acesse materiais das disciplinas, acompanhe os avisos e participe da jukebox coletiva de forma simples.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href={primaryHref}
                className="group inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-[11px] font-black uppercase tracking-wider text-white transition hover:bg-purple-500"
              >
                {primaryLabel}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>

              {!user && (
                <Link
                  href="/cadastro"
                  className="inline-flex items-center rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-[10px] font-black uppercase tracking-wider text-gray-200 transition hover:bg-white/[0.06]"
                >
                  Criar uma conta
                </Link>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.22em] text-purple-400">Hoje na turma</p>
                <h2 className="mt-1.5 text-lg font-black">Visão rápida</h2>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500/10">
                <LayoutDashboard className="h-4 w-4 text-purple-300" />
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-black/20 px-3.5 py-3">
                <div>
                  <p className="text-sm font-bold">Matemática</p>
                  <p className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-gray-600">3 materiais recentes</p>
                </div>
                <BookOpen className="h-4 w-4 text-gray-600" />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-black/20 px-3.5 py-3">
                <div>
                  <p className="text-sm font-bold">Programação</p>
                  <p className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-gray-600">Mural atualizado</p>
                </div>
                <ArrowRight className="h-4 w-4 text-gray-600" />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-purple-500/15 bg-purple-500/[0.07] px-3.5 py-3">
                <div>
                  <p className="text-sm font-bold">Jukebox coletiva</p>
                  <p className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-purple-300/70">Fila da turma</p>
                </div>
                <Headphones className="h-4 w-4 text-purple-300" />
              </div>
            </div>
          </div>
        </section>

        <section className="mt-10 border-t border-white/[0.06] pt-6 sm:mt-12">
          <div className="grid gap-3 md:grid-cols-3">
            {recursos.map(({ icon: Icon, title, description }) => (
              <article key={title} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
                <div className="mb-3 flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.04]">
                  <Icon className="h-4 w-4 text-purple-300" />
                </div>
                <h3 className="text-sm font-black">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-gray-500">{description}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.06] px-5 py-5 text-center text-[9px] font-bold uppercase tracking-[0.2em] text-gray-700">
        Buguei na Aula • Portal educacional
      </footer>
    </div>
  );
}
