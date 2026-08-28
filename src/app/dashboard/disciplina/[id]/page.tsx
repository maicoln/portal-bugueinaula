import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, PlusCircle, BookOpen, FileText, Megaphone, Lightbulb, Sparkles, ChevronRight, Calendar } from "lucide-react";
import LogoutButton from "@/components/LogoutButton";

export default async function DisciplinaPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const classSubjectId = resolvedParams.id;
  
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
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

  const { data: conteudos } = await supabase
    .from("contents")
    .select("id, titulo, tipo, created_at")
    .eq("class_subject_id", classSubjectId)
    .order("created_at", { ascending: false });

  // Ícones padronizados com as cores do tema dark
  const getIcone = (tipo: string) => {
    const baseClass = "w-4 h-4";
    switch (tipo) {
      case "teoria": return <BookOpen className={`${baseClass} text-blue-400`} />;
      case "exemplo": return <Lightbulb className={`${baseClass} text-yellow-400`} />;
      case "exercicio": return <FileText className={`${baseClass} text-green-400`} />;
      case "aviso": return <Megaphone className={`${baseClass} text-red-400`} />;
      default: return <BookOpen className={`${baseClass} text-purple-400`} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0d] text-white font-sans selection:bg-purple-500/30 pb-12">
      
      {/* Background Glow */}
      <div className="fixed top-0 left-1/4 w-[320px] h-[320px] bg-purple-600/[0.04] blur-[100px] pointer-events-none" />

      <div className="max-w-5xl mx-auto px-5 sm:px-6">
        
        {/* Navegação Superior */}
        <header className="py-6 flex justify-between items-center">
          <Link 
            href="/dashboard" 
            className="group flex items-center gap-2 text-[9px] font-black tracking-[0.3em] text-gray-500 hover:text-white uppercase transition-all"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> 
            Voltar ao Dashboard
          </Link>

          <div className="flex items-center gap-3">
            {isProfessor && (
              <Link href={`/dashboard/disciplina/${classSubjectId}/novo`}>
                <button className="bg-white text-black px-4 py-2 rounded-xl text-[9px] font-black tracking-widest hover:bg-purple-500 hover:text-white transition-all shadow-xl flex items-center gap-2">
                  <PlusCircle className="w-4 h-4" /> NOVO CONTEÚDO
                </button>
              </Link>
            )}
            <LogoutButton compact />
          </div>
        </header>

        {/* Cabeçalho da Disciplina (Estilo Hero) */}
        <section className="mb-9">
          <div className="flex items-center gap-2 text-purple-500 mb-2.5">
            <Sparkles className="w-4 h-4" />
            <span className="text-[10px] font-black uppercase tracking-[0.4em]">Mural da Disciplina</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-tight mb-2.5">
            {nomeDisciplina}
          </h1>
          <p className="text-gray-500 font-bold uppercase tracking-wider text-[10px]">
            Lecionado por <span className="text-white">Prof. {nomeProfessor}</span>
          </p>
        </section>

        {/* Mural de Conteúdos */}
        <div className="grid grid-cols-1 gap-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[11px] font-black uppercase tracking-[0.4em] text-gray-500 flex items-center gap-3">
              Materiais de Estudo
            </h3>
            <div className="h-px flex-1 bg-white/[0.05] ml-6" />
          </div>

          {conteudos && conteudos.length > 0 ? (
            conteudos.map((conteudo) => (
              <Link 
                href={`/dashboard/disciplina/${classSubjectId}/conteudo/${conteudo.id}`} 
                key={conteudo.id}
                className="group block no-underline"
              >
                <div className="bg-white/[0.02] border border-white/[0.05] p-4 rounded-2xl hover:bg-white/[0.04] hover:border-purple-500/30 transition-all duration-300 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    {getIcone(conteudo.tipo)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base sm:text-lg font-black truncate group-hover:text-purple-400 transition-colors">
                      {conteudo.titulo}
                    </h3>
                    <div className="flex items-center gap-4 mt-1">
                       <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-white/5 text-gray-400">
                        {conteudo.tipo}
                      </span>
                      <span className="flex items-center gap-1 text-[10px] font-bold text-gray-600 uppercase tracking-tighter">
                        <Calendar className="w-3 h-3" />
                        {new Date(conteudo.created_at).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  </div>

                  <div className="w-8 h-8 rounded-lg border border-white/5 flex items-center justify-center group-hover:bg-white group-hover:border-white transition-all">
                    <ChevronRight className="w-4 h-4 text-gray-500 group-hover:text-black" />
                  </div>
                </div>
              </Link>
            ))
          ) : (
            <div className="py-12 text-center border border-dashed border-white/5 rounded-2xl">
              <p className="text-gray-600 font-bold uppercase tracking-widest text-[10px]">Aguardando publicações do professor...</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}