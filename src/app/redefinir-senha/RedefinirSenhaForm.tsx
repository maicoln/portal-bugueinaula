"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, KeyRound, Loader2, Lock, Sparkles } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

export default function RedefinirSenhaForm() {
  const supabase = useMemo(() => createClient(), []);
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (senha.length < 6) {
      setError("A nova senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (senha !== confirmacao) {
      setError("As senhas informadas não são iguais.");
      return;
    }

    setLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password: senha });
      if (updateError) throw updateError;
      await supabase.auth.signOut();
      setSuccess(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Não foi possível atualizar sua senha.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0b0b0d] px-5 py-10 text-white selection:bg-purple-500/30">
      <div className="mx-auto w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600"><Sparkles className="h-5 w-5" /></div>
          <h1 className="text-2xl font-black tracking-tight">Criar nova senha</h1>
          <p className="mt-2 text-sm leading-5 text-gray-500">Escolha uma nova senha para sua conta.</p>
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5 shadow-xl sm:p-6">
          {success ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-green-500/20 bg-green-500/10"><CheckCircle2 className="h-6 w-6 text-green-400" /></div>
              <h2 className="text-lg font-black">Senha atualizada</h2>
              <p className="mt-2 text-sm leading-6 text-gray-500">Sua senha foi alterada. Entre novamente usando a nova senha.</p>
              <Link href="/login" className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-xl bg-white text-[10px] font-black uppercase tracking-wider !text-black transition hover:bg-purple-500 hover:!text-white">Ir para o login</Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <div className="flex items-center gap-2.5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs font-bold text-red-400"><AlertCircle className="h-4 w-4 shrink-0" /><p>{error}</p></div>}

              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-[9px] font-black uppercase tracking-wider text-gray-500"><KeyRound className="h-3 w-3 text-purple-400" /> Nova senha</label>
                <input type="password" required minLength={6} autoComplete="new-password" placeholder="Mínimo de 6 caracteres" className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm outline-none transition focus:border-purple-500/50 focus:bg-white/[0.06] placeholder:text-gray-700" value={senha} onChange={(e) => setSenha(e.target.value)} />
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-[9px] font-black uppercase tracking-wider text-gray-500"><Lock className="h-3 w-3 text-purple-400" /> Confirmar nova senha</label>
                <input type="password" required minLength={6} autoComplete="new-password" placeholder="Repita a nova senha" className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm outline-none transition focus:border-purple-500/50 focus:bg-white/[0.06] placeholder:text-gray-700" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} />
              </div>

              <button type="submit" disabled={loading} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-[10px] font-black uppercase tracking-wider text-black transition hover:bg-purple-500 hover:text-white disabled:opacity-50">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><KeyRound className="h-4 w-4" /> Salvar nova senha</>}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
