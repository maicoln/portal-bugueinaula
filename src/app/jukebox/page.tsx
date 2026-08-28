"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Music, History, Sparkles, Plus, Loader2, Timer } from "lucide-react";
import SearchForm from "./SearchForm";
import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";

export default function JukeboxPage({ searchParams }: any) {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  
  // Estados de UI e Dados
  const [videos, setVideos] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [loadingAdd, setLoadingAdd] = useState<string | null>(null);
  
  // Estados do Banco
  const [fila, setFila] = useState<any[]>([]);
  const [historico, setHistorico] = useState<any[]>([]);
  const [infoTurma, setInfoTurma] = useState<any>(null);
  const [userData, setUserData] = useState<{id: string, isProfessor: boolean} | null>(null);
  const [classId, setClassId] = useState<string | null>(null);

  // Estado do Cooldown (10 minutos)
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(0);

  // Função para buscar dados do banco sem recarregar a página
  const refreshData = useCallback(async (cId: string) => {
    const [filaRes, histRes] = await Promise.all([
      supabase.from("jukebox_queue").select("*, profiles(nome)").eq("class_id", cId).eq("status", "pendente").order("created_at", { ascending: true }),
      supabase.from("jukebox_queue").select("*, profiles(nome)").eq("class_id", cId).eq("status", "tocada").order("created_at", { ascending: false }).limit(6)
    ]);
    if (filaRes.data) setFila(filaRes.data);
    if (histRes.data) setHistorico(histRes.data);
  }, [supabase]);

  // Lógica de Cooldown: Verifica a última música do usuário
  const checkCooldown = useCallback(async (uId: string, cId: string) => {
    const { data } = await supabase
      .from("jukebox_queue")
      .select("created_at")
      .eq("requested_by", uId)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (data) {
      const lastPost = new Date(data.created_at).getTime();
      const now = new Date().getTime();
      const diff = now - lastPost;
      const tenMinutes = 10 * 60 * 1000;

      if (diff < tenMinutes) {
        setCooldownSeconds(Math.floor((tenMinutes - diff) / 1000));
      } else {
        setCooldownSeconds(0);
      }
    }
  }, [supabase]);

  // Carregamento Inicial
  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push("/login");

      const resParams = await searchParams;
      let cId = resParams.class;

      const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      const isProf = profile?.role === "professor";

      if (!cId) {
        if (isProf) {
          const { data: classes } = await supabase.from("class_subjects").select("class_id").eq("teacher_id", user.id).limit(1).single();
          cId = (classes as any)?.class_id;
        } else {
          const { data: enroll } = await supabase.from("enrollments").select("class_id").eq("student_id", user.id).single();
          cId = enroll?.class_id;
        }
      }

      if (!cId) return router.push("/dashboard");

      setClassId(cId);
      setUserData({ id: user.id, isProfessor: isProf });
      
      const { data: tInfo } = await supabase.from("classes").select("nome").eq("id", cId).single();
      setInfoTurma(tInfo);

      refreshData(cId);
      checkCooldown(user.id, cId);
    }
    init();
  }, [searchParams, supabase, router, refreshData, checkCooldown]);

  // Timer regressivo do Cooldown
  useEffect(() => {
    if (cooldownSeconds > 0) {
      const timer = setInterval(() => setCooldownSeconds(prev => prev - 1), 1000);
      return () => clearInterval(timer);
    }
  }, [cooldownSeconds]);

  // Adicionar Música
  async function handleAddMusic(video: any) {
    if (cooldownSeconds > 0 && !userData?.isProfessor) return; // Professor não tem trava
    if (!classId || !userData) return;

    setLoadingAdd(video.id);
    const { error } = await supabase.from("jukebox_queue").insert([{
      class_id: classId,
      requested_by: userData.id,
      titulo: video.title,
      link_youtube: `https://www.youtube.com/watch?v=${video.id}`,
      status: "pendente"
    }]);

    if (!error) {
      setVideos([]);
      await refreshData(classId);
      await checkCooldown(userData.id, classId);
    } else {
      alert("Erro: " + error.message);
    }
    setLoadingAdd(null);
  }

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-[#0b0b0d] text-white font-sans pb-12 selection:bg-purple-500/30">
      <div className="max-w-5xl mx-auto px-5 sm:px-6">
        
        <header className="flex justify-between items-center py-6 mb-7 border-b border-white/[0.05]">
          <Link href="/dashboard" className="group flex items-center gap-2 text-[9px] font-black tracking-[0.3em] text-gray-500 hover:text-white uppercase transition-all">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Painel
          </Link>
          <div className="flex items-center gap-3">
            {userData?.isProfessor && (
              <Link href={`/jukebox/player?class=${classId}`}>
                <button className="bg-white text-black px-4 py-2 rounded-xl text-[9px] font-black tracking-widest hover:bg-purple-500 hover:text-white transition-all shadow-xl">
                  ABRIR PLAYER
                </button>
              </Link>
            )}
            <LogoutButton compact />
          </div>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7">
            <div className="mb-7">
              <div className="flex items-center gap-2 text-purple-500 mb-2.5">
                <Sparkles className="w-4 h-4" />
                <span className="text-[10px] font-black uppercase tracking-[0.4em]">{infoTurma?.nome || "Carregando..."}</span>
              </div>
              <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-[0.95] mb-5">
                JUKE<br/><span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-400">BOX.</span>
              </h1>
            </div>

            {/* BARRA DE BUSCA E TRAVA DE TEMPO */}
            <div className="relative z-50">
              {cooldownSeconds > 0 && !userData?.isProfessor ? (
                <div className="bg-purple-500/10 border border-purple-500/20 p-4 rounded-xl flex items-center gap-4 animate-in fade-in zoom-in duration-500">
                  <div className="w-9 h-9 bg-purple-500/20 rounded-full flex items-center justify-center">
                    <Timer className="w-6 h-6 text-purple-500 animate-pulse" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-purple-400">Intervalo de segurança</p>
                    <p className="text-lg font-black tabular-nums">Aguarde {formatTime(cooldownSeconds)}</p>
                  </div>
                </div>
              ) : (
                <SearchForm 
                  onResultsFound={(data) => setVideos(data)} 
                  onLoading={(loading) => setIsSearching(loading)}
                />
              )}
            </div>

            {/* RESULTADOS DA BUSCA */}
            {videos.length > 0 && (
              <div className="mt-5 grid grid-cols-1 gap-3 animate-in fade-in slide-in-from-top-4">
                {videos.map((video, idx) => (
                  <div key={`${video.id}-${idx}`} className="flex items-center gap-4 p-3 bg-white/[0.03] border border-white/[0.05] rounded-2xl group hover:bg-white/[0.06] transition-all">
                    <img src={video.thumbnail} className="w-20 aspect-video object-cover rounded-xl bg-black" alt="" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold truncate text-gray-200 group-hover:text-white">{video.title}</p>
                    </div>
                    <button 
                      onClick={() => handleAddMusic(video)}
                      disabled={loadingAdd !== null}
                      className="bg-white text-black p-2.5 rounded-lg hover:bg-purple-500 hover:text-white transition-all shadow-xl active:scale-95 disabled:opacity-50"
                    >
                      {loadingAdd === video.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {isSearching && (
              <div className="mt-7 flex flex-col items-center gap-4 py-7 opacity-50">
                <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Buscando no YouTube...</p>
              </div>
            )}

            {/* HISTÓRICO */}
            <div className="mt-10">
              <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-gray-500 mb-4 flex items-center gap-3">
                <History className="w-4 h-4" /> Tocadas Recentemente
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {historico.map((m: any) => (
                  <div key={m.id} className="group">
                    <div className="relative aspect-video rounded-lg overflow-hidden mb-2 border border-white/[0.05] bg-white/[0.02]">
                      <img src={`https://img.youtube.com/vi/${m.link_youtube.split('v=')[1]}/mqdefault.jpg`} className="object-cover w-full h-full opacity-40 grayscale group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-700" alt="" />
                    </div>
                    <p className="text-[11px] font-bold text-gray-400 truncate group-hover:text-purple-400">{m.titulo}</p>
                    <p className="text-[9px] text-gray-600 font-black uppercase mt-1">{m.profiles?.nome}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* FILA DE REPRODUÇÃO */}
          <div className="lg:col-span-5">
            <div className="bg-[#121215] rounded-2xl p-5 shadow-2xl sticky top-20 border border-white/[0.05]">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse shadow-[0_0_12px_rgba(168,85,247,0.6)]" />
                  <h3 className="text-[11px] font-black uppercase tracking-[0.3em] text-white">Fila de Reprodução</h3>
                </div>
                <span className="text-[10px] font-black text-gray-600 uppercase tracking-widest">{fila.length} tracks</span>
              </div>

              <div className="space-y-3 max-h-[390px] overflow-y-auto pr-2 custom-scrollbar">
                {fila.length > 0 ? (
                  fila.map((musica: any, index: number) => (
                    <div key={musica.id} className="flex gap-3 items-center group transition-all">
                      <div className="relative h-11 w-16 flex-shrink-0 rounded-lg overflow-hidden bg-white/[0.03] border border-white/[0.05]">
                         <img src={`https://img.youtube.com/vi/${musica.link_youtube.split('v=')[1]}/mqdefault.jpg`} className="object-cover w-full h-full opacity-60 group-hover:opacity-100 transition-all duration-500" alt="" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold truncate text-gray-400 group-hover:text-white transition-colors">{musica.titulo}</p>
                        <p className="text-[10px] text-gray-600 font-black uppercase tracking-[0.1em] mt-1">
                          Por: <span className="text-purple-500">{musica.profiles?.nome}</span>
                        </p>
                      </div>
                      <span className="text-xs font-black text-white/10 italic">#0{index + 1}</span>
                    </div>
                  ))
                ) : (
                  <div className="py-12 text-center flex flex-col items-center">
                    <Music className="w-8 h-8 text-white/[0.03] mb-4" />
                    <p className="text-[10px] text-gray-700 font-black uppercase tracking-[0.3em] italic">Aguardando pedidos...</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}