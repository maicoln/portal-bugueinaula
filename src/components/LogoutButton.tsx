"use client";

import { useState } from "react";
import { LogOut, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

type LogoutButtonProps = { compact?: boolean; className?: string };

export default function LogoutButton({ compact = false, className = "" }: LogoutButtonProps) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleLogout() {
    setLoading(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.replace("/login");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      aria-label="Sair da conta"
      title="Sair da conta"
      className={`inline-flex items-center justify-center gap-2 border border-white/10 bg-white/[0.03] text-gray-400 transition hover:border-red-400/30 hover:bg-red-500/10 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-50 ${compact ? "h-9 w-9 rounded-xl p-0" : "h-9 rounded-xl px-3 text-[9px] font-black uppercase tracking-wider"} ${className}`}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogOut className="h-3.5 w-3.5" />}
      {!compact && <span>Sair</span>}
    </button>
  );
}
