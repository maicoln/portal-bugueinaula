"use client";

import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { createClient } from "@/utils/supabase/client";
import { 
  Play, Pause, SkipForward, Music, 
  Sparkles, ArrowLeft, ListMusic, 
  History, Users, Clock, CheckCircle2, ChevronDown 
} from "lucide-react";
import Link from "next/link";
import LogoutButton from "@/components/LogoutButton";

export default function PlayerPage() {
  const [mounted, setMounted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [turmas, setTurmas] = useState<any[]>([]);
  const [turmaSelecionada, setTurmaSelecionada] = useState("");
  const [musicaAtual, setMusicaAtual] = useState<any>(null);
  const [proximasMusicas, setProximasMusicas] = useState<any[]>([]);
  const [historico, setHistorico] = useState<any[]>([]);
  
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState("0:00");
  const [duration, setDuration] = useState("0:00");
  
  const supabase = useMemo(() => createClient(), []);
  const playerRef = useRef<any>(null);

  const getYouTubeId = (url: string) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // 1. Carregar Turmas Iniciais
  useEffect(() => {
    setMounted(true);
    const carregarTurmas = async () => {
      const { data } = await supabase.from("classes").select("*");
      if (data && data.length > 0) {
        setTurmas(data);
        setTurmaSelecionada(data[0].id);
      }
    };
    carregarTurmas();
  }, []);

  // 2. API do YouTube e Lógica de Progresso
  useEffect(() => {
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = "https://www.youtube.com/iframe_api";
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
    }

    const interval = setInterval(() => {
      if (playerRef.current && isPlaying && playerRef.current.getCurrentTime) {
        const current = playerRef.current.getCurrentTime();
        const total = playerRef.current.getDuration();
        if (total > 0) {
          setProgress((current / total) * 100);
          setCurrentTime(formatTime(current));
          setDuration(formatTime(total));
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isPlaying]);

  // 3. Função para carregar a fila
  const carregarDadosTurma = useCallback(async (classId: string) => {
    if (!classId) return;
    
    const { data: fila } = await supabase
      .from("jukebox_queue")
      .select("*")
      .eq("class_id", classId)
      .eq("status", "pendente")
      .order("created_at", { ascending: true });

    const { data: tocadas } = await supabase
      .from("jukebox_queue")
      .select("*")
      .eq("class_id", classId)
      .eq("status", "tocada")
      .order("created_at", { ascending: false })
      .limit(3);

    if (fila && fila.length > 0) {
      setMusicaAtual(fila[0]);
      setProximasMusicas(fila.slice(1, 5));
    } else {
      setMusicaAtual(null);
      setProximasMusicas([]);
    }
    if (tocadas) setHistorico(tocadas);
  }, []);

  // 4. REALTIME: Escutar pedidos de música ao vivo
  useEffect(() => {
    if (!turmaSelecionada) return;
    
    carregarDadosTurma(turmaSelecionada);

    const channel = supabase
      .channel(`fila_${turmaSelecionada}`)
      .on(
        "postgres_changes",
        { 
          event: "*", 
          schema: "public", 
          table: "jukebox_queue",
          filter: `class_id=eq.${turmaSelecionada}`
        },
        () => {
          carregarDadosTurma(turmaSelecionada);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [turmaSelecionada, carregarDadosTurma]);

  // 5. Gerenciar o Player de Vídeo
  useEffect(() => {
    const videoId = getYouTubeId(musicaAtual?.link_youtube);
    if (videoId && window.YT && window.YT.Player) {
      if (playerRef.current) playerRef.current.destroy();

      playerRef.current = new window.YT.Player('youtube-player', {
        height: '0', width: '0', videoId: videoId,
        playerVars: { 
          autoplay: isPlaying ? 1 : 0, 
          controls: 0,
          disablekb: 1
        },
        events: {
          onReady: (event: any) => { if (isPlaying) event.target.playVideo(); },
          onStateChange: (event: any) => {
            if (event.data === window.YT.PlayerState.ENDED) proximaMusica();
          }
        }
      });
    }
  }, [musicaAtual]);

  useEffect(() => {
    if (playerRef.current?.playVideo) {
      isPlaying ? playerRef.current.playVideo() : playerRef.current.pauseVideo();
    }
  }, [isPlaying]);

  const proximaMusica = async () => {
    if (!musicaAtual) return;
    setIsPlaying(false);
    setProgress(0);
    const { error } = await supabase.from("jukebox_queue").update({ status: "tocada" }).eq("id", musicaAtual.id);
    if (!error) setTimeout(() => carregarDadosTurma(turmaSelecionada), 400);
  };

  if (!mounted) return null;
  const videoId = getYouTubeId(musicaAtual?.link_youtube);

  return (
    <div className="h-screen bg-[#0b0b0d] text-white flex flex-col p-4 sm:p-5 overflow-hidden relative">
      <header className="flex justify-between items-center mb-4 z-50 shrink-0">
        <Link href="/dashboard" className="flex items-center gap-2 text-[9px] font-black tracking-[0.3em] text-gray-500 hover:text-white uppercase">
          <ArrowLeft className="w-4 h-4" /> Voltar
        </Link>

        <div className="flex items-center gap-3">
        {/* Dropdown Customizado */}
        <div className="relative">
          <button 
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-3 bg-zinc-900 border border-white/10 rounded-xl px-4 py-2 hover:border-purple-500/50 transition-all min-w-[160px] justify-between"
          >
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-500" />
              <span className="text-white text-[10px] font-bold uppercase tracking-widest">
                {turmas.find(t => t.id == turmaSelecionada)?.nome || "Selecionar Turma"}
              </span>
            </div>
            <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-full bg-[#18181b] border border-white/10 rounded-xl shadow-2xl z-[100] overflow-hidden backdrop-blur-xl">
              {turmas.map((t) => (
                <button
                  key={t.id}
                  onClick={() => { setTurmaSelecionada(t.id); setIsDropdownOpen(false); }}
                  className={`w-full text-left px-4 py-3 text-[10px] font-bold uppercase tracking-widest hover:bg-purple-600 hover:text-white transition-colors border-b border-white/5 last:border-none ${
                    turmaSelecionada == t.id ? 'text-purple-400 bg-white/5' : 'text-gray-300'
                  }`}
                >
                  {t.nome}
                </button>
              ))}
            </div>
          )}
        </div>
        <LogoutButton compact />
        </div>
      </header>

      <main className="flex-1 flex flex-col lg:flex-row gap-4 min-h-0 z-10">
        {/* Lado Esquerdo: Player */}
        <div className="lg:w-[360px] flex flex-col gap-4 shrink-0">
          <div className="flex-1 bg-white/[0.03] border border-white/[0.08] rounded-2xl flex flex-col items-center justify-center p-5 text-center backdrop-blur-md">
            <div className={`w-32 h-32 md:w-36 md:h-36 rounded-full overflow-hidden border-[6px] border-white/5 mb-4 shrink-0 ${isPlaying ? 'animate-spin-slow ring-4 ring-purple-500/5' : ''}`}>
              {videoId ? (
                <img src={`https://img.youtube.com/vi/${videoId}/mqdefault.jpg`} className="w-full h-full object-cover scale-110" alt="Capa" />
              ) : (
                <div className="w-full h-full bg-zinc-900 flex items-center justify-center"><Music className="w-9 h-9 text-white/5" /></div>
              )}
            </div>

            <div className="space-y-2 mb-4 w-full px-4 text-white">
              <span className="text-purple-500 text-[9px] font-black uppercase tracking-[0.4em]">Tocando Agora</span>
              <h1 className="text-base font-black uppercase tracking-tight leading-tight line-clamp-2 italic drop-shadow-lg">
                {musicaAtual ? musicaAtual.titulo : "Fila Vazia"}
              </h1>
            </div>

            {/* Progresso */}
            <div className="w-full px-3 mb-5 space-y-2">
              <div className="flex justify-between text-[10px] font-black tracking-widest text-gray-500 uppercase">
                <span>{currentTime}</span>
                <span>{duration}</span>
              </div>
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 transition-all duration-500 ease-linear"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button onClick={() => setIsPlaying(!isPlaying)} className="w-11 h-11 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-all shadow-xl active:scale-95">
                {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
              </button>
              <button onClick={proximaMusica} className="w-11 h-11 bg-white/5 border border-white/10 rounded-full flex items-center justify-center hover:bg-white/10 transition-all">
                <SkipForward className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>
        </div>

        {/* Lado Direito: Listas */}
        <div className="flex-1 flex flex-col gap-4 min-h-0">
          <section className="flex-[2] bg-white/[0.03] border border-white/10 rounded-2xl p-4 flex flex-col min-h-0">
            <div className="flex items-center gap-2 mb-3 shrink-0"><ListMusic className="w-4 h-4 text-purple-400" /><h2 className="text-[10px] font-black uppercase tracking-widest text-gray-400">Próximas na Fila</h2></div>
            <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
              {proximasMusicas.map((m, idx) => (
                <div key={m.id} className="flex items-center gap-3 p-2.5 bg-white/[0.02] border border-white/5 rounded-2xl shrink-0">
                  <span className="text-[10px] font-black text-gray-600">0{idx + 2}</span>
                  <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0"><img src={`https://img.youtube.com/vi/${getYouTubeId(m.link_youtube)}/mqdefault.jpg`} className="w-full h-full object-cover" alt="Thumb" /></div>
                  <p className="text-sm font-bold truncate flex-1 text-white">{m.titulo}</p>
                  <Clock className="w-3 h-3 text-gray-700 shrink-0" />
                </div>
              ))}
            </div>
          </section>

          <section className="flex-1 bg-black/40 border border-white/5 rounded-2xl p-4 flex flex-col min-h-0">
            <div className="flex items-center gap-2 mb-3 shrink-0 opacity-40"><History className="w-4 h-4" /><h2 className="text-[10px] font-black uppercase tracking-widest text-gray-500">Histórico</h2></div>
            <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar opacity-30">
              {historico.map((m) => (
                <div key={m.id} className="flex items-center gap-3 p-2 shrink-0 border-b border-white/5 last:border-none">
                  <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                  <p className="text-xs font-bold truncate flex-1 line-through text-gray-400">{m.titulo}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>

      <div id="youtube-player" className="hidden"></div>
      
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 10px; }
        @keyframes spin-slow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .animate-spin-slow { animation: spin-slow 12s linear infinite; }
      `}</style>
    </div>
  );
}