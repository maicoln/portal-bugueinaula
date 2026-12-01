"use client";

import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { createClient } from "@/utils/supabase/client";
import { Play, Pause, SkipForward, Music, ArrowLeft, ListMusic, History, Users, Clock, CheckCircle2, ChevronDown } from "lucide-react";
import Link from "next/link";
import LogoutButton from "@/components/LogoutButton";
import { getYouTubeId } from "./playback";
import { useYouTubePlayer } from "./YouTubePlayer";

type Track = { id: string; titulo: string; link_youtube: string; class_id: string };
type Turma = { id: string; nome: string };

export default function PlayerPage() {
  // Intenção de continuar a fila, independente dos estados de buffering do YouTube.
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [turmaSelecionada, setTurmaSelecionada] = useState("");
  const [musicaAtual, setMusicaAtual] = useState<Track | null>(null);
  const [proximasMusicas, setProximasMusicas] = useState<Track[]>([]);
  const [historico, setHistorico] = useState<Track[]>([]);
  const [notice, setNotice] = useState("");
  const [advancing, setAdvancing] = useState(false);
  const supabase = useMemo(() => createClient(), []);
  const classRef = useRef("");
  const currentRef = useRef<Track | null>(null);
  const requestRef = useRef(0);
  const transitionRef = useRef<{ classId: string; trackId: string } | null>(null);

  const carregarDadosTurma = useCallback(async (classId: string) => {
    const request = ++requestRef.current;
    try {
      const [fila, tocadas] = await Promise.all([
        supabase.from("jukebox_queue").select("*").eq("class_id", classId).eq("status", "pendente").order("created_at", { ascending: true }).order("id", { ascending: true }),
        supabase.from("jukebox_queue").select("*").eq("class_id", classId).eq("status", "tocada").order("created_at", { ascending: false }).limit(3),
      ]);
      // Ignora respostas atrasadas de uma turma anterior ou de uma consulta anterior.
      if (classRef.current !== classId || request !== requestRef.current) return false;
      if (fila.error) throw fila.error;
      const tracks = (fila.data ?? []) as Track[];
      currentRef.current = tracks[0] ?? null;
      setMusicaAtual(currentRef.current);
      if (!currentRef.current) setIsPlaying(false);
      setProximasMusicas(tracks.slice(1, 5));
      if (!tocadas.error) setHistorico((tocadas.data ?? []) as Track[]);
      return true;
    } catch (error) {
      if (classRef.current === classId && request === requestRef.current) {
        console.error("Erro ao carregar fila:", error);
        setNotice("Não foi possível atualizar a fila. Verifique a conexão.");
      }
      return false;
    }
  }, [supabase]);

  const selecionarTurma = useCallback((classId: string) => {
    if (classRef.current === classId) return;
    classRef.current = classId;
    currentRef.current = null;
    ++requestRef.current;
    transitionRef.current = null;
    setAdvancing(false);
    setIsPlaying(false);
    setMusicaAtual(null);
    setProximasMusicas([]);
    setHistorico([]);
    setNotice("");
    setTurmaSelecionada(classId);
  }, []);

  useEffect(() => {
    let active = true;
    async function carregarTurmas() {
      const { data, error } = await supabase.from("classes").select("*");
      if (!active) return;
      if (error) { setNotice("Não foi possível carregar as turmas."); return; }
      const classes = (data ?? []) as Turma[];
      setTurmas(classes);
      const requested = new URLSearchParams(window.location.search).get("class");
      if (classes.length) selecionarTurma(classes.find(t => t.id === requested)?.id ?? classes[0].id);
    }
    void carregarTurmas();
    return () => { active = false; };
  }, [supabase, selecionarTurma]);

  useEffect(() => {
    if (!turmaSelecionada) return;
    void carregarDadosTurma(turmaSelecionada);
    const channel = supabase.channel(`fila_${turmaSelecionada}`).on(
      "postgres_changes", { event: "*", schema: "public", table: "jukebox_queue", filter: `class_id=eq.${turmaSelecionada}` },
      () => { if (classRef.current === turmaSelecionada && !transitionRef.current) void carregarDadosTurma(turmaSelecionada); },
    ).subscribe(status => {
      if (status === "SUBSCRIBED" && classRef.current === turmaSelecionada && !transitionRef.current) void carregarDadosTurma(turmaSelecionada);
    });
    // Atualiza também sem Realtime (por exemplo, após reconexão).
    const poll = setInterval(() => {
      if (classRef.current === turmaSelecionada && !transitionRef.current) void carregarDadosTurma(turmaSelecionada);
    }, 10_000);
    return () => { clearInterval(poll); void supabase.removeChannel(channel); };
  }, [turmaSelecionada, carregarDadosTurma, supabase]);

  const proximaMusica = useCallback(async (trackId: string, reason?: string) => {
    const track = currentRef.current;
    const classId = classRef.current;
    if (!track || track.id !== trackId || transitionRef.current) return;
    const transition = { classId, trackId };
    transitionRef.current = transition;
    ++requestRef.current; // descarta leituras da fila iniciadas antes do avanço
    setAdvancing(true);
    if (reason) setNotice(`Faixa ignorada: ${track.titulo}. ${reason}`);
    try {
      // Mantém o status existente para não exigir alteração no banco.
      const { error } = await supabase.from("jukebox_queue").update({ status: "tocada" })
        .eq("id", trackId).eq("class_id", classId).eq("status", "pendente");
      if (error) throw error;
      if (transitionRef.current !== transition) return;
      const refreshed = await carregarDadosTurma(classId);
      if (transitionRef.current !== transition) return;
      if (!refreshed || currentRef.current?.id === trackId) throw new Error("A fila não avançou.");
      // Não desliga isPlaying: a próxima faixa começa automaticamente.
    } catch (error) {
      if (transitionRef.current === transition) {
        console.error("Erro ao avançar faixa:", error);
        setIsPlaying(false);
        setNotice("Não foi possível avançar a fila. Verifique a conexão e as permissões; pressione Próxima para tentar novamente.");
      }
    } finally {
      if (transitionRef.current === transition) {
        transitionRef.current = null;
        setAdvancing(false);
      }
    }
  }, [supabase, carregarDadosTurma]);

  const videoId = getYouTubeId(musicaAtual?.link_youtube);
  const { hostRef, ready, playing, progress, currentTime, duration, setPlayback, suspendCurrent, reconnect } = useYouTubePlayer({
    track: musicaAtual ? { id: musicaAtual.id, videoId } : null,
    wantsPlayback: isPlaying,
    onPlaybackChange: setIsPlaying,
    onEnded: proximaMusica,
    onUnavailable: proximaMusica,
    onNotice: setNotice,
  });

  function togglePlayback() {
    if (!musicaAtual || advancing) return;
    const next = !isPlaying;
    if (next) setNotice("");
    setIsPlaying(next);
    // Chamada síncrona dentro do clique para respeitar as políticas de autoplay.
    setPlayback(next);
  }

  function skipCurrent() {
    if (!musicaAtual || advancing) return;
    suspendCurrent(); // pausa apenas o vídeo atual, preserva a intenção de tocar a fila
    void proximaMusica(musicaAtual.id);
  }

  return (
    <div className="min-h-screen lg:h-screen bg-[#0b0b0d] text-white flex flex-col p-4 sm:p-5 relative">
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
                  onClick={() => { if (t.id !== turmaSelecionada) { suspendCurrent(); selecionarTurma(t.id); } setIsDropdownOpen(false); }}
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
            <div className="relative w-full min-w-[200px] h-[200px] shrink-0 mb-4 rounded-xl bg-black overflow-hidden">
              <div ref={hostRef} className="w-full h-full" />
              {!musicaAtual && <div className="absolute inset-0 bg-zinc-900 flex items-center justify-center"><Music className="w-9 h-9 text-white/10" /></div>}
            </div>

            <div className="space-y-2 mb-4 w-full px-4 text-white">
              <span className="text-purple-500 text-[9px] font-black uppercase tracking-[0.4em]">Tocando Agora</span>
              <h1 className="text-base font-black uppercase tracking-tight leading-tight line-clamp-2 italic drop-shadow-lg">
                {musicaAtual ? musicaAtual.titulo : "Fila Vazia"}
              </h1>
            </div>

            {notice && <p role="status" className="mb-3 text-xs text-amber-300">{notice}</p>}
            {!ready && <button type="button" onClick={() => { setNotice(""); reconnect(); }} className="mb-3 text-xs font-bold text-purple-400 hover:text-white">Reconectar YouTube</button>}
            {isPlaying && !playing && musicaAtual && <p className="mb-2 text-[10px] text-gray-400">{advancing ? "Avançando…" : "Carregando reprodução…"}</p>}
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
              <button onClick={togglePlayback} disabled={!musicaAtual || advancing || !ready} aria-label={isPlaying ? "Pausar" : "Reproduzir"} className="w-11 h-11 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-all shadow-xl active:scale-95">
                {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
              </button>
              <button onClick={skipCurrent} disabled={!musicaAtual || advancing} aria-label="Próxima faixa" className="w-11 h-11 bg-white/5 border border-white/10 rounded-full flex items-center justify-center hover:bg-white/10 transition-all">
                <SkipForward className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>
        </div>

        {/* Lado Direito: Listas */}
        <div className="flex-1 flex flex-col gap-4 min-h-0">
          <section className="min-h-[180px] flex-[2] bg-white/[0.03] border border-white/10 rounded-2xl p-4 flex flex-col min-h-0">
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

          <section className="min-h-[120px] flex-1 bg-black/40 border border-white/5 rounded-2xl p-4 flex flex-col min-h-0">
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

      
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 10px; }
      `}</style>
    </div>
  );
}