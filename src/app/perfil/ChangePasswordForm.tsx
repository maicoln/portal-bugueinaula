"use client";

import { FormEvent, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

type ChangePasswordFormProps = {
  email: string;
};

export default function ChangePasswordForm({ email }: ChangePasswordFormProps) {
  const supabase = useMemo(() => createClient(), []);
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [mostrarSenhas, setMostrarSenhas] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (novaSenha.length < 6) {
      setError("A nova senha precisa ter pelo menos 6 caracteres.");
      return;
    }

    if (novaSenha !== confirmacao) {
      setError("A confirmação não corresponde à nova senha.");
      return;
    }

    if (senhaAtual === novaSenha) {
      setError("Escolha uma senha diferente da senha atual.");
      return;
    }

    setLoading(true);

    try {
      // Reautentica o usuário com a senha informada. Assim a alteração só
      // acontece depois que a senha atual for confirmada pelo Supabase.
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: senhaAtual,
      });

      if (signInError) {
        if (signInError.message.toLowerCase().includes("invalid login credentials")) {
          throw new Error("A senha atual está incorreta.");
        }
        throw new Error("Não foi possível confirmar sua senha atual. Tente novamente.");
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: novaSenha,
      });

      if (updateError) {
        const message = updateError.message.toLowerCase();
        if (message.includes("same password")) {
          throw new Error("A nova senha precisa ser diferente da senha atual.");
        }
        if (message.includes("weak") || message.includes("password")) {
          throw new Error("A nova senha não atende aos requisitos de segurança.");
        }
        throw new Error("Não foi possível atualizar sua senha. Tente novamente.");
      }

      setSenhaAtual("");
      setNovaSenha("");
      setConfirmacao("");
      setSuccess("Senha alterada com sucesso.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao alterar a senha.");
    } finally {
      setLoading(false);
    }
  }

  const inputType = mostrarSenhas ? "text" : "password";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[9px] font-black uppercase tracking-[0.22em] text-purple-400">Segurança</p>
          <h2 className="mt-1.5 text-lg font-black tracking-tight">Alterar senha</h2>
          <p className="mt-1 text-xs leading-5 text-gray-500">
            Confirme sua senha atual antes de definir uma nova.
          </p>
        </div>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/10">
          <KeyRound className="h-4 w-4 text-purple-300" />
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2.5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs font-bold text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2.5 rounded-xl border border-green-500/20 bg-green-500/10 p-3 text-xs font-bold text-green-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <p>{success}</p>
        </div>
      )}

      <div className="space-y-3">
        <label className="block space-y-1.5">
          <span className="text-[9px] font-black uppercase tracking-wider text-gray-500">Senha atual</span>
          <input
            type={inputType}
            required
            autoComplete="current-password"
            value={senhaAtual}
            onChange={(event) => setSenhaAtual(event.target.value)}
            className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-sm text-white outline-none transition focus:border-purple-500/50 focus:bg-white/[0.06]"
            placeholder="Digite sua senha atual"
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-[9px] font-black uppercase tracking-wider text-gray-500">Nova senha</span>
            <input
              type={inputType}
              required
              minLength={6}
              autoComplete="new-password"
              value={novaSenha}
              onChange={(event) => setNovaSenha(event.target.value)}
              className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-sm text-white outline-none transition focus:border-purple-500/50 focus:bg-white/[0.06]"
              placeholder="Mínimo 6 caracteres"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-[9px] font-black uppercase tracking-wider text-gray-500">Confirmar nova senha</span>
            <input
              type={inputType}
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmacao}
              onChange={(event) => setConfirmacao(event.target.value)}
              className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-sm text-white outline-none transition focus:border-purple-500/50 focus:bg-white/[0.06]"
              placeholder="Repita a nova senha"
            />
          </label>
        </div>
      </div>

      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => setMostrarSenhas((value) => !value)}
          className="inline-flex h-9 items-center gap-2 self-start rounded-lg border border-white/10 bg-white/[0.03] px-3 text-[10px] font-bold text-gray-400 transition hover:bg-white/[0.06] hover:text-white"
        >
          {mostrarSenhas ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          {mostrarSenhas ? "Ocultar senhas" : "Mostrar senhas"}
        </button>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-white px-4 text-[10px] font-black uppercase tracking-wider text-black transition hover:bg-purple-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
          Salvar nova senha
        </button>
      </div>
    </form>
  );
}
