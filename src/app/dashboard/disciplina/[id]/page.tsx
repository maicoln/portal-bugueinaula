import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  PlusCircle,
  BookOpen,
  FileText,
  Megaphone,
  Lightbulb,
  Sparkles,
  ChevronRight,
  Calendar,
  Code2,
} from "lucide-react";
import LogoutButton from "@/components/LogoutButton";

type ConteudoResumo = {
  id: string;
  titulo: string;
  tipo: string;
  created_at: string;
  semana: number;
};

export default async function DisciplinaPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const classSubjectId = resolvedParams.id;

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const isProfessor = profile?.role === "professor";

  const { data: classSubject } = await supabase
    .from("class_subjects")
    .select("subjects(nome), profiles(nome)")
    .eq("id", classSubjectId)
    .single();

  const dados = classSubject as any;
  const nomeDisciplina = Array.isArray(dados?.subjects) ? dados.subjects[0]?.nome : dados?.subjects?.nome;
  const nomeProfessor = Array.isArray(dados?.profiles) ? dados.profiles[0]?.nome : dados?.profiles?.nome;

  // A v5 usa a coluna `semana`. O fallback mantém o mural legível caso a
  // aplicação seja publicada alguns minutos antes da migração do Supabase.
  const { data: conteudosComSemana, error: semanaError } = await supabase
    .from("contents")
    .select("id, titulo, tipo, created_at, semana")
    .eq("class_subject_id", classSubjectId)
    .order("semana", { ascending: true })
    .order("created_at", { ascending: false });

  let conteudos: ConteudoResumo[] = [];

  if (!semanaError && conteudosComSemana) {
    conteudos = conteudosComSemana.map((conteudo: any) => ({
      ...conteudo,
      semana: Number(conteudo.semana) || 1,
    }));
  } else {
    if (semanaError) {
      console.warn("Coluna de semana ainda não disponível. Usando fallback:", semanaError.message);
    }

    const { data: conteudosLegados } = await supabase
      .from("contents")
      .select("id, titulo, tipo, created_at")
      .eq("class_subject_id", classSubjectId)
      .order("created_at", { ascending: false });

    conteudos = (conteudosLegados || []).map((conteudo: any) => ({
      ...conteudo,
      semana: 1,
    }));
  }

  const conteudosPorSemana = conteudos.reduce<Record<number, ConteudoResumo[]>>((grupos, conteudo) => {
    const semana = Math.max(1, Number(conteudo.semana) || 1);
    if (!grupos[semana]) grupos[semana] = [];
    grupos[semana].push(conteudo);
    return grupos;
  }, {});

  const semanas = Object.entries(conteudosPorSemana)
    .map(([semana, itens]) => ({ semana: Number(semana), itens }))
    .sort((a, b) => a.semana - b.semana);

  const getIcone = (tipo: string) => {
    const baseClass = "h-4 w-4";
    switch (tipo) {
      case "teoria":
        return <BookOpen className={`${baseClass} text-blue-400`} />;
      case "exemplo":
        return <Lightbulb className={`${baseClass} text-yellow-400`} />;
      case "exercicio":
        return <FileText className={`${baseClass} text-green-400`} />;
      case "aviso":
        return <Megaphone className={`${baseClass} text-red-400`} />;
      case "codigo":
        return <Code2 className={`${baseClass} text-purple-300`} />;
      default:
        return <BookOpen className={`${baseClass} text-purple-400`} />;
    }
  };

  const nomeTipo = (tipo: string) => (tipo === "codigo" ? "código fonte" : tipo);

  return (
    <div className="min-h-screen bg-[#0b0b0d] pb-12 font-sans text-white selection:bg-purple-500/30">
      <div className="pointer-events-none fixed left-1/4 top-0 h-[320px] w-[320px] bg-purple-600/[0.04] blur-[100px]" />

      <div className="mx-auto max-w-5xl px-5 sm:px-6">
        <header className="flex items-center justify-between gap-4 py-6">
          <Link
            href="/dashboard"
            className="group flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.3em] text-gray-500 transition-all hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            Voltar ao Dashboard
          </Link>

          <div className="flex items-center gap-3">
            {isProfessor && (
              <Link
                href={`/dashboard/disciplina/${classSubjectId}/novo`}
                className="flex h-9 items-center gap-2 rounded-xl bg-white px-3.5 text-[9px] font-black tracking-widest !text-black shadow-xl transition hover:bg-purple-500 hover:!text-white"
              >
                <PlusCircle className="h-4 w-4" /> NOVO CONTEÚDO
              </Link>
            )}
            <LogoutButton compact />
          </div>
        </header>

        <section className="mb-8">
          <div className="mb-2.5 flex items-center gap-2 text-purple-500">
            <Sparkles className="h-4 w-4" />
            <span className="text-[10px] font-black uppercase tracking-[0.35em]">Mural da Disciplina</span>
          </div>
          <h1 className="mb-2.5 text-3xl font-black leading-tight tracking-tight sm:text-4xl">
            {nomeDisciplina}
          </h1>
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
            Lecionado por <span className="text-white">Prof. {nomeProfessor}</span>
          </p>
        </section>

        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-[10px] font-black uppercase tracking-[0.32em] text-gray-500">Materiais por semana</h2>
          <div className="ml-5 h-px flex-1 bg-white/[0.05]" />
        </div>

        {semanas.length > 0 ? (
          <div className="space-y-7">
            {semanas.map(({ semana, itens }) => (
              <section key={semana} aria-labelledby={`semana-${semana}`}>
                <div className="mb-3 flex items-center gap-3">
                  <div>
                    <p className="text-[8px] font-black uppercase tracking-[0.2em] text-gray-600">Cronograma</p>
                    <h3 id={`semana-${semana}`} className="mt-0.5 text-base font-black">
                      Semana {String(semana).padStart(2, "0")}
                    </h3>
                  </div>
                  <span className="rounded-full border border-white/[0.06] bg-white/[0.03] px-2.5 py-1 text-[8px] font-black uppercase tracking-wider text-gray-500">
                    {itens.length} {itens.length === 1 ? "conteúdo" : "conteúdos"}
                  </span>
                  <div className="h-px flex-1 bg-white/[0.05]" />
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  {itens.map((conteudo) => (
                    <Link
                      href={`/dashboard/disciplina/${classSubjectId}/conteudo/${conteudo.id}`}
                      key={conteudo.id}
                      className="group block no-underline"
                    >
                      <article className="flex items-center gap-3.5 rounded-2xl border border-white/[0.05] bg-white/[0.02] p-3.5 transition-all duration-300 hover:border-purple-500/30 hover:bg-white/[0.04]">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/5 transition-transform duration-300 group-hover:scale-105">
                          {getIcone(conteudo.tipo)}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h4 className="truncate text-sm font-black transition-colors group-hover:text-purple-300 sm:text-base">
                            {conteudo.titulo}
                          </h4>
                          <div className="mt-1 flex flex-wrap items-center gap-3">
                            <span className="rounded bg-white/5 px-2 py-0.5 text-[8px] font-black uppercase tracking-widest text-gray-400">
                              {nomeTipo(conteudo.tipo)}
                            </span>
                            <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-tight text-gray-600">
                              <Calendar className="h-3 w-3" />
                              {new Date(conteudo.created_at).toLocaleDateString("pt-BR")}
                            </span>
                          </div>
                        </div>

                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/5 transition-all group-hover:border-white group-hover:bg-white">
                          <ChevronRight className="h-4 w-4 text-gray-500 group-hover:text-black" />
                        </div>
                      </article>
                    </Link>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-white/5 py-12 text-center">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600">
              Aguardando publicações do professor...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
