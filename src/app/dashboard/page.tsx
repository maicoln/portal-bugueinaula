import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Music, PlayCircle, BookOpen, GraduationCap, ChevronRight, Sparkles, UserRound } from "lucide-react";
import LogoutButton from "@/components/LogoutButton";

export default async function DashboardPage() {
  const supabase = await createClient();

  // 1. Verificação de Autenticação
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // 2. Busca Perfil do Usuário
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const isProfessor = profile?.role === "professor";

  // 3. Lógica de Busca de Disciplinas (Diferenciada por Role)
  let disciplinas = [];
  
  if (isProfessor) {
    // Professor vê as matérias que ele leciona
    const { data } = await supabase
      .from("class_subjects")
      .select(`
        *, 
        classes:class_id(nome), 
        subjects:subject_id(nome)
      `)
      .eq("teacher_id", user.id);
    disciplinas = data || [];
  } else {
    // Aluno vê as matérias da turma onde está matriculado
    const { data: enrollment } = await supabase
      .from("enrollments")
      .select("class_id")
      .eq("student_id", user.id)
      .maybeSingle();

    if (enrollment?.class_id) {
      const { data: dataDisciplinas } = await supabase
        .from("class_subjects")
        .select(`
          *, 
          classes:class_id(nome), 
          subjects:subject_id(nome),
          teacher:teacher_id(nome)
        `)
        .eq("class_id", enrollment.class_id);
      
      disciplinas = dataDisciplinas || [];
    }
  }

  return (
    <div className="min-h-screen bg-[#0b0b0d] text-white font-sans selection:bg-purple-500/30 pb-12">
      
      {/* Navbar */}
      <nav className="border-b border-white/[0.05] bg-[#0b0b0d]/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-5 py-3.5 sm:px-6 flex justify-between items-center">
          <Link href="/" className="flex items-center gap-3" aria-label="Voltar para a home">
            <div className="w-8 h-8 bg-gradient-to-tr from-purple-600 to-indigo-500 rounded-lg flex items-center justify-center shadow-purple-500/20">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <h2 className="text-base font-black tracking-tighter uppercase leading-none">
              BUGUE<span className="text-purple-500">INAULA</span>
            </h2>
          </Link>
          
          <div className="flex items-center gap-3">
            <Link
              href="/perfil"
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-2.5 text-[10px] font-bold text-gray-300 transition hover:border-purple-500/30 hover:bg-purple-500/10 hover:text-white"
              title="Abrir meu perfil"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-purple-500/15">
                <UserRound className="h-3.5 w-3.5 text-purple-300" />
              </span>
              <span className="hidden sm:inline">{profile?.nome?.split(' ')[0] || "Perfil"}</span>
            </Link>
            <LogoutButton compact />
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-5 py-10 sm:px-6 sm:py-12">
        
        {/* Hero Section */}
        <section className="mb-10">
          <p className="text-purple-500 font-bold text-[10px] uppercase tracking-[0.5em] mb-2.5">Painel de Controle</p>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-[1.02] mb-4">
            Olá, {profile?.nome?.split(' ')[0]}!
          </h1>
          <div className="flex items-center gap-3 text-gray-400 text-xs font-medium">
            <GraduationCap className="w-4 h-4 text-purple-500/50" />
            <span>{isProfessor ? "Lecionando para" : "Estudante do"}</span>
            <span className="text-white font-bold bg-white/5 px-2.5 py-1 rounded-lg border border-white/10">
              {disciplinas[0]?.classes?.nome || "Sem Turma"}
            </span>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Coluna de Disciplinas */}
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[11px] font-black uppercase tracking-[0.4em] text-gray-500 flex items-center gap-3">
                <BookOpen className="w-4 h-4" /> Suas Disciplinas
              </h3>
              <div className="h-px flex-1 bg-white/[0.05] ml-6" />
            </div>
            
            <div className="grid gap-4">
              {disciplinas.length > 0 ? disciplinas.map((disc: any) => (
                <Link 
                  key={disc.id} 
                  href={`/dashboard/disciplina/${disc.id}`} 
                  className="block group no-underline"
                >
                  <div className="relative bg-white/[0.02] border border-white/[0.05] p-5 rounded-2xl hover:bg-white/[0.04] hover:border-purple-500/30 transition-all duration-500">
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="text-xl font-black mb-1 group-hover:translate-x-1 transition-transform duration-300">
                          {disc.subjects?.nome || "Disciplina"}
                        </h4>
                        <p className="text-gray-500 text-[10px] font-black uppercase tracking-[0.2em]">
                          {disc.classes?.nome} • {isProfessor ? "Sua aula" : `Prof. ${disc.teacher?.nome || 'Não definido'}`}
                        </p>
                      </div>
                      <div className="w-9 h-9 rounded-xl border border-white/5 flex items-center justify-center group-hover:bg-purple-600 group-hover:border-purple-600 transition-all duration-300">
                        <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-white" />
                      </div>
                    </div>
                  </div>
                </Link>
              )) : (
                <div className="p-7 text-center border border-dashed border-white/10 rounded-2xl">
                  <p className="text-gray-600 text-sm italic">Nenhuma disciplina encontrada.</p>
                </div>
              )}
            </div>
          </div>

          {/* Coluna Jukebox */}
          <div className="lg:col-span-5">
            <div className="relative p-[1px] rounded-2xl bg-gradient-to-b from-white/10 to-transparent overflow-hidden shadow-2xl">
              <div className="bg-[#121215] rounded-[15px] p-5 relative z-10">
                <div className="flex items-center justify-between mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-purple-900/40">
                    <Music className="w-6 h-6 text-white" />
                  </div>
                  <div className="px-2.5 py-1 rounded-lg bg-green-500/10 border border-green-500/20">
                    <span className="text-[9px] font-black text-green-500 uppercase tracking-widest">Ativo Agora</span>
                  </div>
                </div>

                <h3 className="text-2xl font-black mb-3 leading-none tracking-tight">Jukebox<br/><span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-300">Coletiva.</span></h3>
                <p className="text-gray-500 text-sm mb-6 leading-relaxed font-medium">
                  Transforme a sala de aula com a trilha sonora perfeita. Peça músicas agora.
                </p>
                
                <div className="space-y-3">
                  <Link href="/jukebox" className="no-underline block">
                    <button className="w-full bg-white text-black font-black py-3 rounded-xl hover:bg-purple-500 hover:text-white transition-all active:scale-95 shadow-xl">
                      PEDIR MÚSICA
                    </button>
                  </Link>

                  {isProfessor && (
                    <Link href="/jukebox/player" className="no-underline block">
                      <button className="w-full bg-white/5 border border-white/10 text-white font-bold py-3 rounded-xl hover:bg-white/10 transition-all flex items-center justify-center gap-3">
                        <PlayCircle className="w-4 h-4 text-purple-500" /> ABRIR PLAYER
                      </button>
                    </Link>
                  )}
                </div>
              </div>
              
              <div className="absolute top-0 right-0 w-24 h-24 bg-purple-600/20 blur-[100px] pointer-events-none" />
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}