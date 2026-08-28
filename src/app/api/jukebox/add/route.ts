import { createClient } from "@/utils/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const body = await request.json();
    const { titulo, link_youtube, class_id } = body;

    if (!titulo || !link_youtube || !class_id) {
      return NextResponse.json({ error: "Dados incompletos" }, { status: 400 });
    }

    const { error } = await supabase.from("jukebox_queue").insert([
      {
        titulo,
        link_youtube,
        class_id,
        requested_by: user.id,
        status: "pendente",
      },
    ]);

    if (error) {
      console.error("Erro Supabase:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro interno";
    console.error("Erro na API Add:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
