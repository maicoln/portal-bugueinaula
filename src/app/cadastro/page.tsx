"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Loader2, AlertCircle, CheckCircle2, Sparkles, UserPlus, Mail, Lock, Fingerprint, ArrowRight, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { getAuthEmailErrorMessage } from "@/utils/supabase/auth-errors";

export default function CadastroPage() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [ra, setRa] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const supabase = useMemo(() => createClient(), []);

  const handleCadastro = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess(false);

    try {
      const { data: raData, error: raError } = await supabase.from("alunos_ra").select("em_uso").eq("ra", ra).single();
      if (raError || !raData) throw new Error("RA não encontrado no sistema. Procure a secretaria.");
      if (raData.em_uso) throw new Error("Este RA já está vinculado a uma conta.");

      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password: senha,
        options: { data: { nome, role: "estudante", ra } },
      });
      if (signUpError) {
        throw new Error(
          getAuthEmailErrorMessage(signUpError, "Não foi possível concluir o cadastro. Tente novamente."),
        );
      }
      setSuccess(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro ao tentar cadastrar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0d] px-5 py-8 text-white selection:bg-purple-500/30 sm:py-10">
      <div className="mx-auto w-full max-w-md">
        <Link href="/" className="mb-6 inline-flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.2em] text-gray-600 transition hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" /> Voltar para a home
        </Link>

        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600"><Sparkles className="h-5 w-5" /></div>
          <h1 className="text-2xl font-black tracking-tight">BUGUE<span className="text-purple-400">INAULA</span></h1>
          <p className="mt-2 text-[9px] font-black uppercase tracking-[0.24em] text-gray-600">Cadastro estudantil</p>
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5 shadow-xl sm:p-6">
          {success ? (
            <div className="py-3 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-green-500/20 bg-green-500/10"><CheckCircle2 className="h-6 w-6 text-green-400" /></div>
              <h3 className="text-xl font-black">Cadastro realizado</h3>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500">Enviamos um link de confirmação para <strong className="text-gray-300">{email}</strong>.</p>
              <Link href="/login" className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-xl bg-white text-[10px] font-black uppercase tracking-wider !text-black transition hover:bg-purple-500 hover:!text-white">Ir para o login</Link>
            </div>
          ) : (
            <form onSubmit={handleCadastro} className="space-y-3.5">
              {error && <div className="flex items-center gap-2.5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs font-bold text-red-400"><AlertCircle className="h-4 w-4 shrink-0" /><p>{error}</p></div>}

              {[
                { label: "Nome completo", icon: UserPlus, type: "text", placeholder: "Seu nome", value: nome, set: setNome, auto: "name" },
                { label: "Registro do aluno (RA)", icon: Fingerprint, type: "text", placeholder: "0000000", value: ra, set: setRa, auto: "off" },
                { label: "E-mail", icon: Mail, type: "email", placeholder: "exemplo@email.com", value: email, set: setEmail, auto: "email" },
              ].map(({ label, icon: Icon, type, placeholder, value, set, auto }) => (
                <div className="space-y-1.5" key={label}>
                  <label className="flex items-center gap-2 text-[9px] font-black uppercase tracking-wider text-gray-500"><Icon className="h-3 w-3 text-purple-400" /> {label}</label>
                  <input type={type} required autoComplete={auto} placeholder={placeholder} className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm outline-none transition focus:border-purple-500/50 focus:bg-white/[0.06] placeholder:text-gray-700" value={value} onChange={(e) => set(e.target.value)} />
                </div>
              ))}

              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-[9px] font-black uppercase tracking-wider text-gray-500"><Lock className="h-3 w-3 text-purple-400" /> Senha</label>
                <input type="password" required minLength={6} autoComplete="new-password" placeholder="Mínimo de 6 caracteres" className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm outline-none transition focus:border-purple-500/50 focus:bg-white/[0.06] placeholder:text-gray-700" value={senha} onChange={(e) => setSenha(e.target.value)} />
              </div>

              <button type="submit" disabled={loading} className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-[10px] font-black uppercase tracking-wider text-black transition hover:bg-purple-500 hover:text-white disabled:opacity-50">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Criar minha conta <ArrowRight className="h-4 w-4" /></>}
              </button>
            </form>
          )}
        </div>

        <p className="mt-5 text-center text-[10px] font-bold text-gray-600">Já faz parte da turma? <Link href="/login" className="text-purple-400 transition hover:text-white">Fazer login</Link></p>
      </div>
    </div>
  );
}
