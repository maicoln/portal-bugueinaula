import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q");

    if (!q) {
      return NextResponse.json([]);
    }

    const res = await fetch(
      `https://suggestqueries.google.com/complete/search?client=youtube&ds=yt&q=${encodeURIComponent(q)}`
    );

    const text = await res.text();
    
    // Limpa o retorno do Google window.google.ac.h(...)
    const match = text.match(/\((.*)\)/);
    if (!match) return NextResponse.json([]);
    
    const data = JSON.parse(match[1]);
    const suggestions = data[1].map((s: any) => s[0]);
    
    // Garante o retorno como JSON válido
    return NextResponse.json(suggestions);
  } catch (error) {
    console.error("Erro na API de sugestões:", error);
    return NextResponse.json([]);
  }
}