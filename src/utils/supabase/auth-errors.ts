export type SupabaseAuthErrorLike = {
  code?: string;
  message?: string;
};

export function getAuthEmailErrorMessage(
  error: SupabaseAuthErrorLike,
  fallback = "Não foi possível enviar o e-mail. Tente novamente.",
) {
  const code = error.code ?? "";
  const message = (error.message ?? "").toLowerCase();

  if (
    code === "over_email_send_rate_limit" ||
    message.includes("email rate limit") ||
    message.includes("rate limit exceeded")
  ) {
    return "O serviço de e-mail atingiu o limite temporário de envios. Aguarde um pouco e tente novamente. Se o problema continuar, contate o responsável pelo portal.";
  }

  if (
    code === "over_request_rate_limit" ||
    message.includes("too many requests")
  ) {
    return "Foram feitas muitas tentativas em pouco tempo. Aguarde alguns minutos antes de tentar novamente.";
  }

  if (
    message.includes("email address not authorized") ||
    message.includes("email not authorized")
  ) {
    return "O envio de e-mails ainda não está habilitado para endereços públicos. Contate o responsável pelo portal.";
  }

  return fallback;
}
