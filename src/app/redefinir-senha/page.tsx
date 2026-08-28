import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import RedefinirSenhaForm from "./RedefinirSenhaForm";

export default async function RedefinirSenhaPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/esqueci-senha");

  return <RedefinirSenhaForm />;
}
