import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, Fingerprint, Mail, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import LogoutButton from "@/components/LogoutButton";
import ChangePasswordForm from "./ChangePasswordForm";

function roleLabel(role?: string | null) {
  if (role === "professor") return "Professor";
  if (role === "estudante") return "Estudante";
  return role || "Usuário";
}

export default async function PerfilPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("nome, role")
    .eq("id", user.id)
    .maybeSingle();

  const nome = profile?.nome || user.user_metadata?.nome || "Usuário";
  const role = profile?.role || user.user_metadata?.role || null;
  const ra = user.user_metadata?.ra as string | undefined;
  const criadoEm = user.created_at
    ? new Date(user.created_at).toLocaleDateString("pt-BR")
    : "Não informado";

  return (
    <div className="min-h-screen bg-[#0b0b0d] pb-12 text-white selection:bg-purple-500/30">
      <div className="mx-auto max-w-4xl px-5 sm:px-6">
        <header className="flex items-center justify-between gap-4 py-5 sm:py-6">
          <Link
            href="/dashboard"
            className="group inline-flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.22em] text-gray-500 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            Voltar ao painel
          </Link>
          <LogoutButton compact />
        </header>

        <section className="mb-6">
          <div className="mb-2 flex items-center gap-2 text-purple-400">
            <Sparkles className="h-3.5 w-3.5" />
            <span className="text-[9px] font-black uppercase tracking-[0.24em]">Minha conta</span>
          </div>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Perfil</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-gray-500">
            Consulte seus dados de acesso e gerencie a segurança da sua conta.
          </p>
        </section>

        <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-500/10">
                <UserRound className="h-5 w-5 text-purple-300" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-black">{nome}</h2>
                <p className="mt-0.5 text-[9px] font-black uppercase tracking-[0.18em] text-purple-400">
                  {roleLabel(role)}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <InfoRow icon={Mail} label="E-mail" value={user.email || "Não informado"} />
              <InfoRow icon={ShieldCheck} label="Perfil" value={roleLabel(role)} />
              {ra && <InfoRow icon={Fingerprint} label="RA" value={ra} />}
              <InfoRow icon={CalendarDays} label="Conta criada em" value={criadoEm} />
            </div>
          </section>

          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5 sm:p-6">
            {user.email ? (
              <ChangePasswordForm email={user.email} />
            ) : (
              <p className="text-sm text-gray-500">Sua conta não possui um e-mail disponível para reautenticação.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

type InfoRowProps = {
  icon: typeof Mail;
  label: string;
  value: string;
};

function InfoRow({ icon: Icon, label, value }: InfoRowProps) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/[0.05] bg-black/20 px-3.5 py-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.04]">
        <Icon className="h-3.5 w-3.5 text-gray-500" />
      </div>
      <div className="min-w-0">
        <p className="text-[8px] font-black uppercase tracking-[0.18em] text-gray-600">{label}</p>
        <p className="mt-0.5 truncate text-sm font-bold text-gray-200">{value}</p>
      </div>
    </div>
  );
}
