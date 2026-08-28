"use client";

import { useState, use } from "react";
import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";
import { Loader2, ArrowLeft, Send, Sparkles, Type, Layers, AlertCircle } from "lucide-react";
import Link from "next/link";
import dynamic from "next/dynamic";
import LogoutButton from "@/components/LogoutButton";

// Carrega o editor apenas no navegador
const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false }) as any;
import "react-quill-new/dist/quill.snow.css";

export default function NovoConteudoPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const classSubjectId = resolvedParams.id;
  
  const router = useRouter();
  const supabase = createClient();

  const [titulo, setTitulo] = useState("");
  const [tipo, setTipo] = useState("teoria");
  const [corpoTexto, setCorpoTexto] = useState(""); 
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSalvarConteudo = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (!corpoTexto || corpoTexto === "<p><br></p>") {
        setError("O conteúdo não pode ficar vazio.");
        setLoading(false);
        return;
    }

    try {
      const { error: insertError } = await supabase
        .from("contents")
        .insert({
          class_subject_id: classSubjectId,
          titulo: titulo,
          tipo: tipo,
          corpo_texto: corpoTexto,
        });

      if (insertError) throw new Error(insertError.message);

      router.push(`/dashboard/disciplina/${classSubjectId}`);
      router.refresh();
      
    } catch (err: any) {
      setError(err.message || "Erro ao salvar o conteúdo.");
    } finally {
      setLoading(false);
    }
  };

  const modulosEditor = {
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      ['link', 'video'],
      ['clean']
    ],
  };

  return (
    <div className="min-h-screen bg-[#0b0b0d] text-white font-sans selection:bg-purple-500/30 pb-12">
      
      {/* Background Decor */}
      <div className="fixed top-0 right-0 w-[320px] h-[320px] bg-purple-600/[0.04] blur-[100px] pointer-events-none" />

      <div className="max-w-3xl mx-auto px-5 sm:px-6">
        
        {/* Header */}
        <header className="py-6 flex items-center justify-between gap-4">
          <Link 
            href={`/dashboard/disciplina/${classSubjectId}`} 
            className="group inline-flex items-center gap-2 text-[9px] font-black tracking-[0.3em] text-gray-500 hover:text-white uppercase transition-all"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> 
            Cancelar e Voltar
          </Link>
          <LogoutButton compact />
        </header>

        {/* Título da Página */}
        <section className="mb-7">
          <div className="flex items-center gap-2 text-purple-500 mb-2.5">
            <Sparkles className="w-4 h-4" />
            <span className="text-[10px] font-black uppercase tracking-[0.4em]">Criador de Matéria</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
            PUBLICAR NO<br/><span className="text-purple-500">MURAL.</span>
          </h1>
        </section>

        {/* Formulário */}
        <div className="bg-white/[0.02] border border-white/[0.05] rounded-2xl p-5 sm:p-6 shadow-2xl relative overflow-hidden">
          
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl mb-5 flex items-center gap-3 text-sm font-bold">
              <AlertCircle className="w-4 h-4" /> {error}
            </div>
          )}

          <form onSubmit={handleSalvarConteudo} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-500">
                  <Type className="w-3 h-3" /> Título do Conteúdo
                </label>
                <input
                  type="text"
                  required
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-gray-600 outline-none focus:border-purple-500/50 focus:bg-white/[0.08] transition-all"
                  placeholder="Ex: Teorema de Pitágoras"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-500">
                  <Layers className="w-3 h-3" /> Categoria
                </label>
                <select
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-purple-500/50 focus:bg-white/[0.08] transition-all appearance-none cursor-pointer"
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value)}
                >
                  <option value="teoria" className="bg-[#121215]">📖 Material Teórico</option>
                  <option value="exemplo" className="bg-[#121215]">💡 Exemplo Prático</option>
                  <option value="exercicio" className="bg-[#121215]">📝 Lista de Exercícios</option>
                  <option value="aviso" className="bg-[#121215]">📢 Aviso Importante</option>
                </select>
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-500">
                Corpo do Material
              </label>
              
              {/* Container do Editor com adaptação para Dark Mode */}
              <div className="rounded-xl overflow-hidden border border-white/10 bg-white">
                <ReactQuill 
                  theme="snow"
                  value={corpoTexto}
                  onChange={setCorpoTexto}
                  modules={modulosEditor}
                  className="h-64 mb-11 text-black"
                  placeholder="Comece a digitar o conhecimento aqui..."
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-white text-black font-black py-3.5 rounded-xl hover:bg-purple-500 hover:text-white transition-all active:scale-[0.98] shadow-xl flex justify-center items-center gap-3 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  DISPARAR PARA A TURMA
                </>
              )}
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}