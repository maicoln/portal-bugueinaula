// Funções puras da jukebox, compartilhadas pelo player e pelos testes.
export const STALL_TIMEOUT_MS = 30_000;

export function getYouTubeId(value?: string | null): string | null {
  const input = value?.trim();
  if (!input) return null;
  const valid = (id: string | null | undefined) => id && /^[\w-]{11}$/.test(id) ? id : null;
  if (valid(input)) return input;
  try {
    const url = new URL(input);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    const host = url.hostname.toLowerCase();
    const parts = url.pathname.split('/').filter(Boolean);
    if (host === 'youtu.be') return valid(parts[0]);
    if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'www.youtube-nocookie.com', 'youtube-nocookie.com'].includes(host)) {
      if (parts[0] === 'watch') return valid(url.searchParams.get('v'));
      if (['embed', 'shorts', 'live', 'v'].includes(parts[0])) return valid(parts[1]);
    }
  } catch { /* URL inválida */ }
  return null;
}

export function formatTime(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  return `${Math.floor(safe / 60)}:${(safe % 60).toString().padStart(2, '0')}`;
}

export function videoError(code: number): { message: string; skip: boolean } {
  switch (code) {
    case 2: return { message: 'Link do YouTube inválido.', skip: true };
    case 5: return { message: 'O YouTube não conseguiu reproduzir este vídeo.', skip: true };
    case 100: return { message: 'Vídeo removido, privado ou indisponível.', skip: true };
    case 101:
    case 150: return { message: 'O proprietário não permite reproduzir este vídeo fora do YouTube.', skip: true };
    case 153: return { message: 'O YouTube não reconheceu a origem do player. Recarregue a página.', skip: false };
    default: return { message: `Erro do YouTube (${code}). Tente novamente.`, skip: false };
  }
}

export function shouldSkipStalled(wantsPlayback: boolean, online: boolean, lastMovement: number, now: number): boolean {
  return wantsPlayback && online && now - lastMovement >= STALL_TIMEOUT_MS;
}
