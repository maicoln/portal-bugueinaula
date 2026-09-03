"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, Mail, Send, Sparkles, AlertCircle } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { getAuthEmailErrorMessage } from "@/utils/supabase/auth-errors";

export default function EsqueciSenhaPage() {
  const supabase = useMemo(() => createClient(), []);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const redirectTo = `${window.location.origin}/auth/callback?next=/redefinir-senha`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
      if (resetError) {
        throw new Error(
          getAuthEmailErrorMessage(resetError, "Não foi possível enviar o e-mail de recuperação."),
        );
      }
      setSent(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar o e-mail de recuperação.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0b0b0d] px-5 py-8 text-white selection:bg-purple-500/30 sm:py-10">
      <div className="mx-auto w-full max-w-sm">
        <Link href="/login" className="mb-7 inline-flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.2em] text-gray-600 transition hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" /> Voltar ao login
        </Link>

        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600"><Sparkles className="h-5 w-5" /></div>
          <h1 className="text-2xl font-black tracking-tight">Recuperar senha</h1>
          <p className="mt-2 text-sm leading-5 text-gray-500">Informe seu e-mail para receber o link de redefinição.</p>
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5 shadow-xl sm:p-6">
          {sent ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-green-500/20 bg-green-500/10"><CheckCircle2 className="h-6 w-6 text-green-400" /></div>
              <h2 className="text-lg font-black">Confira seu e-mail</h2>
              <p className="mt-2 text-sm leading-6 text-gray-500">Se existir uma conta para <span className="text-gray-300">{email}</span>, você receberá um link para criar uma nova senha.</p>
              <button type="button" onClick={() => { setSent(false); setEmail(""); }} className="mt-5 h-10 w-full rounded-xl border border-white/10 bg-white/[0.03] text-[10px] font-black uppercase tracking-wider text-gray-300 transition hover:bg-white/[0.06]">Enviar para outro e-mail</button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <div className="flex items-center gap-2.5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs font-bold text-red-400"><AlertCircle className="h-4 w-4 shrink-0" /><p>{error}</p></div>}
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-[9px] font-black uppercase tracking-wider text-gray-500"><Mail className="h-3 w-3 text-purple-400" /> E-mail da conta</label>
                <input type="email" required autoComplete="email" placeholder="seu@email.com" className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm outline-none transition focus:border-purple-500/50 focus:bg-white/[0.06] placeholder:text-gray-700" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <button type="submit" disabled={loading} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-[10px] font-black uppercase tracking-wider text-black transition hover:bg-purple-500 hover:text-white disabled:opacity-50">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Send className="h-4 w-4" /> Enviar link</>}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
