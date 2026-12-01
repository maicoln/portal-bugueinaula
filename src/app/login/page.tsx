"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Loader2, AlertCircle, Sparkles, Mail, Lock, ArrowRight, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: senha,
      });

      if (signInError) {
        if (signInError.message === "Invalid login credentials") {
          throw new Error("E-mail ou senha incorretos.");
        }
        if (signInError.message === "Email not confirmed") {
          throw new Error("Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.");
        }
        throw new Error("Erro ao fazer login. Tente novamente.");
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao fazer login.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0d] px-5 py-8 text-white selection:bg-purple-500/30 sm:py-10">
      <div className="mx-auto w-full max-w-sm">
        <Link href="/" className="mb-7 inline-flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.2em] text-gray-600 transition-colors hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" /> Voltar para a home
        </Link>

        <div className="mb-7 text-center">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600">
            <Sparkles className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-black tracking-tight">
            BUGUE<span className="text-purple-400">INAULA</span>
          </h1>
          <p className="mt-2 text-[9px] font-black uppercase tracking-[0.24em] text-gray-600">Acesso ao portal</p>
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5 shadow-xl sm:p-6">
          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="flex items-center gap-2.5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs font-bold text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-[9px] font-black uppercase tracking-wider text-gray-500">
                <Mail className="h-3 w-3 text-purple-400" /> E-mail
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="seu@email.com"
                className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm text-white outline-none transition focus:border-purple-500/50 focus:bg-white/[0.06] placeholder:text-gray-700"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="flex items-center gap-2 text-[9px] font-black uppercase tracking-wider text-gray-500">
                <Lock className="h-3 w-3 text-purple-400" /> Senha
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm text-white outline-none transition focus:border-purple-500/50 focus:bg-white/[0.06] placeholder:text-gray-700"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
              <div className="flex justify-end pt-1">
                <Link href="/esqueci-senha" className="text-[10px] font-bold text-purple-400 transition hover:text-purple-300">
                  Esqueci minha senha
                </Link>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="relative mt-1 flex h-10 w-full items-center justify-center rounded-lg bg-white px-10 text-[10px] font-black uppercase tracking-[0.12em] text-black transition hover:bg-purple-500 hover:text-white disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Entrar <ArrowRight className="absolute right-3.5 h-4 w-4" /></>}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-[10px] font-bold text-gray-600">
          Ainda não tem acesso?{" "}
          <Link href="/cadastro" className="text-purple-400 transition hover:text-white">Criar conta</Link>
        </p>
      </div>
    </div>
  );
}
