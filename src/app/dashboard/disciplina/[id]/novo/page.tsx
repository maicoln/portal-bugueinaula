"use client";

import { useEffect, useMemo, useState, use } from "react";
import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";
import {
  Loader2,
  ArrowLeft,
  Send,
  Sparkles,
  Type,
  Layers,
  AlertCircle,
  CalendarRange,
  Code2,
  Braces,
} from "lucide-react";
import Link from "next/link";
import dynamic from "next/dynamic";
import LogoutButton from "@/components/LogoutButton";

const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false }) as any;
import "react-quill-new/dist/quill.snow.css";

const linguagens = [
  "JavaScript",
  "TypeScript",
  "Python",
  "Java",
  "C",
  "C++",
  "C#",
  "HTML",
  "CSS",
  "SQL",
  "PHP",
  "Shell",
  "Outra",
];

export default function NovoConteudoPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const classSubjectId = resolvedParams.id;

  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [titulo, setTitulo] = useState("");
  const [tipo, setTipo] = useState("teoria");
  const [semana, setSemana] = useState(1);
  const [corpoTexto, setCorpoTexto] = useState("");
  const [codigoFonte, setCodigoFonte] = useState("");
  const [linguagem, setLinguagem] = useState("JavaScript");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const ehCodigo = tipo === "codigo";

  useEffect(() => {
    let ativo = true;

    async function carregarSemanaAtual() {
      const { data, error } = await supabase
        .from("contents")
        .select("semana")
        .eq("class_subject_id", classSubjectId)
        .order("semana", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!ativo || error || !data?.semana) return;
      setSemana(Number(data.semana) || 1);
    }

    carregarSemanaAtual();
    return () => {
      ativo = false;
    };
  }, [classSubjectId, supabase]);

  const handleSalvarConteudo = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const editorVazio = !corpoTexto || corpoTexto === "<p><br></p>";

    if (!ehCodigo && editorVazio) {
      setError("O conteúdo não pode ficar vazio.");
      setLoading(false);
      return;
    }

    if (ehCodigo && !codigoFonte.trim()) {
      setError("Cole ou digite o código-fonte antes de publicar.");
      setLoading(false);
      return;
    }

    if (!Number.isInteger(semana) || semana < 1 || semana > 52) {
      setError("Informe uma semana entre 1 e 52.");
      setLoading(false);
      return;
    }

    try {
      const corpoFinal = ehCodigo && editorVazio
        ? "<p>Consulte o código-fonte publicado abaixo.</p>"
        : corpoTexto;

      const { error: insertError } = await supabase.from("contents").insert({
        class_subject_id: classSubjectId,
        titulo: titulo.trim(),
        tipo,
        corpo_texto: corpoFinal,
        semana,
        codigo_fonte: ehCodigo ? codigoFonte : null,
        linguagem_codigo: ehCodigo ? linguagem : null,
      });

      if (insertError) {
        if (insertError.code === "PGRST204" || insertError.code === "42703") {
          throw new Error(
            "O banco ainda não recebeu a atualização de semanas e código-fonte. Execute a migração SQL da v5 no Supabase.",
          );
        }
        throw new Error(insertError.message);
      }

      router.push(`/dashboard/disciplina/${classSubjectId}`);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao salvar o conteúdo.");
    } finally {
      setLoading(false);
    }
  };

  const modulosEditor = {
    toolbar: [
      [{ header: [1, 2, 3, false] }],
      ["bold", "italic", "underline", "strike"],
      [{ list: "ordered" }, { list: "bullet" }],
      ["link", "video"],
      ["clean"],
    ],
  };

  return (
    <div className="min-h-screen bg-[#0b0b0d] pb-12 font-sans text-white selection:bg-purple-500/30">
      <div className="pointer-events-none fixed right-0 top-0 h-[320px] w-[320px] bg-purple-600/[0.04] blur-[100px]" />

      <div className="mx-auto max-w-3xl px-5 sm:px-6">
        <header className="flex items-center justify-between gap-4 py-6">
          <Link
            href={`/dashboard/disciplina/${classSubjectId}`}
            className="group inline-flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.3em] text-gray-500 transition-all hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            Cancelar e Voltar
          </Link>
          <LogoutButton compact />
        </header>

        <section className="mb-7">
          <div className="mb-2.5 flex items-center gap-2 text-purple-500">
            <Sparkles className="h-4 w-4" />
            <span className="text-[10px] font-black uppercase tracking-[0.35em]">Novo material</span>
          </div>
          <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-4xl">
            Publicar conteúdo
          </h1>
        </section>

        <div className="relative overflow-hidden rounded-2xl border border-white/[0.05] bg-white/[0.02] p-5 shadow-2xl sm:p-6">
          {error && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs font-bold leading-5 text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
            </div>
          )}

          <form onSubmit={handleSalvarConteudo} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-[1.2fr_0.8fr]">
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-gray-500">
                  <Type className="h-3 w-3" /> Título do conteúdo
                </label>
                <input
                  type="text"
                  required
                  className="h-10 w-full rounded-xl border border-white/10 bg-white/5 px-3.5 text-sm text-white outline-none transition-all placeholder:text-gray-600 focus:border-purple-500/50 focus:bg-white/[0.08]"
                  placeholder="Ex: Teorema de Pitágoras"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-gray-500">
                  <CalendarRange className="h-3 w-3" /> Semana
                </label>
                <input
                  type="number"
                  min={1}
                  max={52}
                  required
                  className="h-10 w-full rounded-xl border border-white/10 bg-white/5 px-3.5 text-sm text-white outline-none transition-all focus:border-purple-500/50 focus:bg-white/[0.08]"
                  value={semana}
                  onChange={(e) => setSemana(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-gray-500">
                <Layers className="h-3 w-3" /> Categoria
              </label>
              <select
                className="h-10 w-full cursor-pointer appearance-none rounded-xl border border-white/10 bg-white/5 px-3.5 text-sm text-white outline-none transition-all focus:border-purple-500/50 focus:bg-white/[0.08]"
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
              >
                <option value="teoria" className="bg-[#121215]">Material teórico</option>
                <option value="exemplo" className="bg-[#121215]">Exemplo prático</option>
                <option value="exercicio" className="bg-[#121215]">Lista de exercícios</option>
                <option value="aviso" className="bg-[#121215]">Aviso importante</option>
                <option value="codigo" className="bg-[#121215]">Código fonte</option>
              </select>
            </div>

            <div className="space-y-2.5">
              <label className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-gray-500">
                {ehCodigo ? "Descrição ou explicação (opcional)" : "Corpo do material"}
              </label>

              <div className="overflow-hidden rounded-xl border border-white/10 bg-white">
                <ReactQuill
                  theme="snow"
                  value={corpoTexto}
                  onChange={setCorpoTexto}
                  modules={modulosEditor}
                  className="mb-11 h-56 text-black"
                  placeholder={ehCodigo ? "Explique o objetivo do código, se quiser..." : "Comece a digitar o conteúdo aqui..."}
                />
              </div>
            </div>

            {ehCodigo && (
              <section className="rounded-2xl border border-purple-500/15 bg-purple-500/[0.05] p-4">
                <div className="mb-3 flex items-center gap-2 text-purple-300">
                  <Code2 className="h-4 w-4" />
                  <h2 className="text-[10px] font-black uppercase tracking-[0.2em]">Código fonte</h2>
                </div>

                <div className="mb-3 space-y-2">
                  <label className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-gray-500">
                    <Braces className="h-3 w-3" /> Linguagem
                  </label>
                  <select
                    value={linguagem}
                    onChange={(e) => setLinguagem(e.target.value)}
                    className="h-10 w-full rounded-xl border border-white/10 bg-[#111116] px-3.5 text-sm text-white outline-none transition focus:border-purple-500/50 sm:max-w-xs"
                  >
                    {linguagens.map((item) => (
                      <option key={item} value={item} className="bg-[#111116]">{item}</option>
                    ))}
                  </select>
                </div>

                <textarea
                  required
                  spellCheck={false}
                  value={codigoFonte}
                  onChange={(e) => setCodigoFonte(e.target.value)}
                  placeholder="Cole ou digite o código aqui..."
                  className="min-h-64 w-full resize-y rounded-xl border border-white/10 bg-[#09090b] p-4 font-mono text-[13px] leading-6 text-gray-200 outline-none transition placeholder:text-gray-700 focus:border-purple-500/50"
                />
              </section>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl bg-white px-4 text-[10px] font-black uppercase tracking-wider text-black shadow-xl transition-all hover:bg-purple-500 hover:text-white active:scale-[0.99] disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Publicar para a turma
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
