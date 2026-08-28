import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Calendar,
  Sparkles,
  User,
} from "lucide-react";
import LogoutButton from "@/components/LogoutButton";
import "react-quill-new/dist/quill.snow.css";

type PageProps = {
  params: Promise<{ id: string; conteudoId: string }>;
};

export default async function VisualizarConteudoPage({ params }: PageProps) {
  const { id: classSubjectId, conteudoId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Carregamos o conteúdo sem joins aninhados. Assim, um problema no
  // relacionamento de class_subjects/profiles não faz um conteúdo válido
  // aparecer como "não encontrado".
  const { data: conteudo, error: conteudoError } = await supabase
    .from("contents")
    .select("id, class_subject_id, titulo, tipo, corpo_texto, created_at")
    .eq("id", conteudoId)
    .eq("class_subject_id", classSubjectId)
    .maybeSingle();

  if (conteudoError) {
    console.error("Erro ao carregar conteúdo:", conteudoError.message);
  }

  if (!conteudo) {
    return (
      <div className="min-h-screen bg-[#0b0b0d] px-6 text-white">
        <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center text-center">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/15 bg-red-500/10">
            <AlertCircle className="h-6 w-6 text-red-400" />
          </div>
          <h1 className="text-2xl font-black tracking-tight">Conteúdo não encontrado</h1>
          <p className="mt-3 max-w-md text-sm leading-6 text-gray-500">
            Não foi possível localizar este material nessa disciplina. Ele pode ter sido removido ou o link pode estar incorreto.
          </p>
          <Link
            href={`/dashboard/disciplina/${classSubjectId}`}
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-[10px] font-black uppercase tracking-widest !text-black transition hover:bg-purple-500 hover:!text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao mural
          </Link>
        </div>
      </div>
    );
  }

  // O nome do professor é informação complementar e é consultado à parte.
  // Se essa consulta falhar, o conteúdo continua sendo exibido normalmente.
  const { data: classSubject } = await supabase
    .from("class_subjects")
    .select("teacher_id")
    .eq("id", classSubjectId)
    .maybeSingle();

  let nomeProfessor = "Professor";

  if (classSubject?.teacher_id) {
    const { data: professor } = await supabase
      .from("profiles")
      .select("nome")
      .eq("id", classSubject.teacher_id)
      .maybeSingle();

    if (professor?.nome) nomeProfessor = professor.nome;
  }

  return (
    <div className="min-h-screen bg-[#0b0b0d] pb-16 text-white selection:bg-purple-500/30">
      <div className="mx-auto max-w-3xl px-5 sm:px-6">
        <header className="flex items-center justify-between gap-4 py-5 sm:py-6">
          <Link
            href={`/dashboard/disciplina/${classSubjectId}`}
            className="group inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-gray-500 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            Voltar ao mural
          </Link>
          <LogoutButton compact />
        </header>

        <article className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.025] shadow-2xl shadow-black/20">
          <div className="border-b border-white/[0.06] px-5 py-6 sm:px-7 sm:py-7">
            <div className="mb-4 flex items-center gap-2 text-purple-400">
              <Sparkles className="h-4 w-4" />
              <span className="text-[9px] font-black uppercase tracking-[0.28em]">
                {conteudo.tipo}
              </span>
            </div>

            <h1 className="max-w-3xl text-2xl font-black leading-tight tracking-tight sm:text-3xl md:text-4xl">
              {conteudo.titulo}
            </h1>

            <div className="mt-4 flex flex-wrap gap-3 text-[10px] font-bold uppercase tracking-wider text-gray-500">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.06] bg-white/[0.03] px-3 py-2">
                <User className="h-3.5 w-3.5 text-purple-400" />
                Prof. {nomeProfessor}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.06] bg-white/[0.03] px-3 py-2">
                <Calendar className="h-3.5 w-3.5 text-purple-400" />
                {new Date(conteudo.created_at).toLocaleDateString("pt-BR")}
              </span>
            </div>
          </div>

          <div className="ql-snow px-5 py-5 sm:px-7 sm:py-6">
            <div
              className="ql-editor !p-0 text-[15px] leading-7 text-gray-300 sm:text-base"
              dangerouslySetInnerHTML={{ __html: conteudo.corpo_texto }}
            />
          </div>
        </article>

        <footer className="mt-6 flex justify-center text-gray-800">
          <BookOpen className="h-5 w-5" />
        </footer>
      </div>
    </div>
  );
}
