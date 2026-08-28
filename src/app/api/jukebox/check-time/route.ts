import { createClient } from "@/utils/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId");

  if (!userId) return NextResponse.json({ canPost: true });

  const supabase = await createClient();
  
  // Busca a última música desse usuário
  const { data, error } = await supabase
    .from("jukebox_queue")
    .select("created_at")
    .eq("requested_by", userId)
    .order("created_at", { ascending: false })
    .limit(1);

  if (!data || data.length === 0) {
    return NextResponse.json({ canPost: true });
  }

  const lastPost = new Date(data[0].created_at).getTime();
  const now = new Date().getTime();
  const diffMinutes = (now - lastPost) / (1000 * 60);
  const waitTime = 10; // 10 minutos de trava

  if (diffMinutes < waitTime) {
    const remainingSeconds = Math.floor((waitTime - diffMinutes) * 60);
    return NextResponse.json({ canPost: false, remainingSeconds });
  }

  return NextResponse.json({ canPost: true });
}