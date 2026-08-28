import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q");

    if (!q) return NextResponse.json([]);

    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=EgIQAQ%253D%253D`,
      { 
        headers: { 
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36" 
        } 
      }
    );
    const html = await res.text();

    // Captura o bloco de dados do vídeo (ID e Thumbnail juntos para não desalinharem)
    const videoDataMatch = [...html.matchAll(/"videoRenderer":\{"videoId":"([^"]+)","thumbnail":\{"thumbnails":\[\{"url":"([^"]+)"/g)];
    const titlesMatch = [...html.matchAll(/"title":\{"runs":\[\{"text":"([^"]+)"\}\],"accessibility"/g)];

    const results: any[] = [];
    const seenIds = new Set();

    videoDataMatch.forEach((match, index) => {
      const id = match[1];
      const thumb = match[2].split('?')[0]; // Limpa lixo da URL da imagem
      const title = titlesMatch[index] ? titlesMatch[index][1] : "Vídeo sem título";

      // Filtra duplicados que o YouTube envia no HTML
      if (!seenIds.has(id) && results.length < 10) {
        seenIds.add(id);
        results.push({
          id: id,
          title: title,
          thumbnail: thumb
        });
      }
    });

    return NextResponse.json(results);
  } catch (error) {
    console.error("Erro na busca:", error);
    return NextResponse.json([]);
  }
}