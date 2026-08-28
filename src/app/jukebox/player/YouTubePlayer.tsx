"use client";

import { useEffect, useRef } from "react";

interface YouTubePlayerProps {
  videoId: string;
  onEnded: () => void;
}

export default function YouTubePlayer({ videoId, onEnded }: YouTubePlayerProps) {
  const playerRef = useRef<any>(null);

  useEffect(() => {
    const loadPlayer = () => {
      if (playerRef.current) {
        playerRef.current.destroy();
      }
      playerRef.current = new window.YT.Player("youtube-player", {
        videoId: videoId,
        playerVars: {
          autoplay: 1,
          controls: 1,
          modestbranding: 1,
        },
        events: {
          onStateChange: (event: any) => {
            if (event.data === 0) onEnded();
          },
        },
      });
    };

    if (!window.YT) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      window.onYouTubeIframeAPIReady = loadPlayer;
      document.body.appendChild(tag);
    } else if (window.YT.Player) {
      loadPlayer();
    }

    return () => {
      if (playerRef.current && typeof playerRef.current.destroy === 'function') {
        playerRef.current.destroy();
      }
    };
  }, [videoId, onEnded]); // Adicionado onEnded nas dependências

  return (
    <div className="aspect-video w-full rounded-xl overflow-hidden shadow-lg border border-gray-700 bg-black">
      <div id="youtube-player" className="w-full h-full"></div>
    </div>
  );
}

// Declaração para o TypeScript não reclamar do objeto global YT
declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}