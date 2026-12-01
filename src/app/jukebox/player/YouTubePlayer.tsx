"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatTime, shouldSkipStalled, videoError } from "./playback";

type Player = {
  destroy(): void;
  loadVideoById(id: string): void;
  cueVideoById(id: string): void;
  playVideo(): void;
  pauseVideo(): void;
  stopVideo(): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  getVideoData(): { video_id?: string };
};
type PlayerEvent = { target: Player; data: number };
type YouTubeAPI = { Player: new (element: HTMLElement, options: {
  width: string; height: string;
  playerVars: Record<string, string | number>;
  events: {
    onReady(event: PlayerEvent): void;
    onStateChange(event: PlayerEvent): void;
    onError(event: PlayerEvent): void;
    onAutoplayBlocked(event: PlayerEvent): void;
  };
}) => Player };

declare global {
  interface Window { YT?: YouTubeAPI; }
}

let apiPromise: Promise<YouTubeAPI> | null = null;
function loadYouTubeAPI(): Promise<YouTubeAPI> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiPromise) {
    apiPromise = new Promise<YouTubeAPI>((resolve, reject) => {
      let script = document.querySelector<HTMLScriptElement>('script[src="https://www.youtube.com/iframe_api"]');
      if (!script) {
        script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        document.head.appendChild(script);
      }
      const finish = () => {
        clearInterval(poll);
        clearTimeout(timeout);
        script?.removeEventListener('error', fail);
      };
      const fail = () => {
        finish();
        script?.remove();
        reject(new Error('Não foi possível carregar o YouTube.'));
      };
      const poll = setInterval(() => {
        if (window.YT?.Player) { finish(); resolve(window.YT); }
      }, 100);
      const timeout = setTimeout(fail, 15_000);
      script.addEventListener('error', fail);
    }).catch((error: unknown) => { apiPromise = null; throw error; });
  }
  return apiPromise;
}

type Track = { id: string; videoId: string | null };
type Options = {
  track: Track | null;
  wantsPlayback: boolean;
  onPlaybackChange: (playing: boolean) => void;
  onEnded: (id: string) => void;
  onUnavailable: (id: string, reason: string) => void;
  onNotice: (message: string) => void;
};
const EMPTY_PROGRESS = { progress: 0, currentTime: '0:00', duration: '0:00' };

// O iframe pertence a um contêiner estável do React e só é destruído ao sair da tela.
export function useYouTubePlayer(options: Options) {
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<Player | null>(null);
  const readyRef = useRef(false);
  const optionsRef = useRef(options);
  const loadedRef = useRef<Track | null>(null);
  const finishedRef = useRef(false);
  const startedRef = useRef(false);
  const failedRef = useRef<string | null>(null);
  const wantsRef = useRef(options.wantsPlayback);
  const movementRef = useRef({ time: 0, at: Date.now() });
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(EMPTY_PROGRESS);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => { optionsRef.current = options; }, [options]);

  const finishTrack = useCallback((reason?: string) => {
    const track = loadedRef.current;
    if (!track || finishedRef.current) return;
    finishedRef.current = true;
    setPlaying(false);
    if (reason) playerRef.current?.pauseVideo();
    if (reason) optionsRef.current.onUnavailable(track.id, reason);
    else optionsRef.current.onEnded(track.id);
  }, []);

  const stopWithNotice = useCallback((message: string) => {
    wantsRef.current = false;
    setPlaying(false);
    if (readyRef.current) playerRef.current?.pauseVideo();
    optionsRef.current.onPlaybackChange(false);
    optionsRef.current.onNotice(message);
  }, []);

  const syncTrack = useCallback(() => {
    const player = playerRef.current;
    const track = optionsRef.current.track;
    if (!readyRef.current || !player) return;
    if (loadedRef.current?.id === track?.id && loadedRef.current?.videoId === track?.videoId) return;
    loadedRef.current = track;
    finishedRef.current = false;
    startedRef.current = false;
    failedRef.current = null;
    movementRef.current = { time: 0, at: Date.now() };
    setPlaying(false);
    setProgress(EMPTY_PROGRESS);
    if (!track) { player.stopVideo(); return; }
    if (!track.videoId) {
      player.stopVideo();
      failedRef.current = 'Link do YouTube inválido.';
      if (wantsRef.current) finishTrack(failedRef.current);
      else optionsRef.current.onNotice('Link inválido. Pressione Play ou Próxima para avançar.');
      return;
    }
    if (wantsRef.current) player.loadVideoById(track.videoId);
    else player.cueVideoById(track.videoId);
  }, [finishTrack]);

  const setPlayback = useCallback((value: boolean) => {
    wantsRef.current = value;
    movementRef.current.at = Date.now();
    if (!readyRef.current || !playerRef.current || finishedRef.current) return;
    if (value) {
      if (failedRef.current) finishTrack(failedRef.current);
      else if (loadedRef.current?.videoId) playerRef.current.playVideo();
    } else {
      setPlaying(false);
      playerRef.current.pauseVideo();
    }
  }, [finishTrack]);

  // Atualizações da fila com o mesmo ID não reiniciam o vídeo.
  useEffect(() => {
    wantsRef.current = options.wantsPlayback;
    syncTrack();
  }, [options.track?.id, options.track?.videoId, options.wantsPlayback, syncTrack]);

  useEffect(() => {
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const host = hostRef.current;
    if (!host) return;
    const target = document.createElement('div');
    host.appendChild(target);
    const currentEvent = (event: PlayerEvent) => {
      if (disposed || !readyRef.current || event.target !== playerRef.current || !loadedRef.current?.videoId || finishedRef.current) return false;
      const videoId = event.target.getVideoData()?.video_id;
      return !videoId || videoId === loadedRef.current.videoId;
    };
    loadYouTubeAPI().then((api) => {
      if (disposed) return;
      playerRef.current = new api.Player(target, {
        width: '100%', height: '100%',
        playerVars: { autoplay: 0, controls: 1, playsinline: 1, origin: window.location.origin },
        events: {
          onReady: (event) => {
            if (disposed) return;
            clearTimeout(timer);
            playerRef.current = event.target;
            readyRef.current = true;
            setReady(true);
            syncTrack();
          },
          onStateChange: (event) => {
            if (!currentEvent(event)) return;
            switch (event.data) {
              case 1: // PLAYING
                startedRef.current = true;
                failedRef.current = null;
                wantsRef.current = true;
                movementRef.current = { time: event.target.getCurrentTime(), at: Date.now() };
                setPlaying(true);
                optionsRef.current.onPlaybackChange(true);
                break;
              case 2: // PAUSED (inclui o controle nativo)
                setPlaying(false);
                if (startedRef.current) {
                  wantsRef.current = false;
                  optionsRef.current.onPlaybackChange(false);
                }
                break;
              case 0: // ENDED
                if (startedRef.current) finishTrack();
                break;
              case 3: // BUFFERING
                setPlaying(false);
                break;
            }
          },
          onError: (event) => {
            if (!currentEvent(event)) return;
            const { message, skip } = videoError(event.data);
            if (!skip) { stopWithNotice(message); return; }
            failedRef.current = message;
            if (wantsRef.current) finishTrack(message);
            else optionsRef.current.onNotice(`${message} Pressione Play ou Próxima para avançar.`);
          },
          onAutoplayBlocked: (event) => {
            if (currentEvent(event) && wantsRef.current) {
              stopWithNotice('O navegador bloqueou a reprodução automática. Pressione Play para continuar.');
            }
          },
        },
      });
      timer = setTimeout(() => {
        if (!disposed && !readyRef.current) stopWithNotice('O player não respondeu. Clique em Reconectar.');
      }, 15_000);
    }).catch(() => {
      if (!disposed) stopWithNotice('Não foi possível carregar o YouTube. Clique em Reconectar.');
    });
    const interval = setInterval(() => {
      const player = playerRef.current;
      if (!readyRef.current || !player || !loadedRef.current?.videoId || finishedRef.current) return;
      const state = player.getPlayerState();
      const current = player.getCurrentTime() || 0;
      const total = player.getDuration() || 0;
      setProgress({ progress: total > 0 ? Math.min(100, Math.max(0, current / total * 100)) : 0, currentTime: formatTime(current), duration: formatTime(total) });
      if (Math.abs(current - movementRef.current.time) > 0.1) movementRef.current = { time: current, at: Date.now() };
      if (!wantsRef.current) { movementRef.current.at = Date.now(); return; }
      if (state === 0 && startedRef.current) { finishTrack(); return; }
      if (!navigator.onLine) { stopWithNotice('Sem conexão. Pressione Play quando a internet voltar.'); return; }
      // Não confundir uma pausa manual com travamento. O autoplay bloqueado tem evento próprio.
      if (shouldSkipStalled(wantsRef.current, navigator.onLine, movementRef.current.at, Date.now())) {
        finishTrack('A reprodução ficou sem progresso por 30 segundos.');
      }
    }, 1000);
    return () => {
      disposed = true;
      clearTimeout(timer);
      clearInterval(interval);
      readyRef.current = false;
      playerRef.current?.destroy();
      playerRef.current = null;
      loadedRef.current = null;
      host.replaceChildren();
    };
  }, [attempt, finishTrack, stopWithNotice, syncTrack]);

  // Ignora eventos atrasados da faixa que está sendo retirada da fila.
  const suspendCurrent = useCallback(() => {
    finishedRef.current = true;
    setPlaying(false);
    if (readyRef.current) playerRef.current?.pauseVideo();
  }, []);

  const reconnect = useCallback(() => {
    setReady(false);
    setAttempt((value) => value + 1);
  }, []);

  return { hostRef, ready, playing, ...progress, setPlayback, suspendCurrent, reconnect };
}
