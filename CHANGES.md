# Alterações realizadas

## Versão atual

- Revisão global de proporções do layout.
- Títulos grandes reduzidos em Dashboard, disciplinas, Jukebox e telas de autenticação.
- Containers principais reduzidos para melhorar leitura em notebooks e desktops comuns.
- Cards com menos padding, menos arredondamento e menor altura visual.
- Botões, ícones, campos e navegações compactados de forma consistente.
- Espaçamentos verticais excessivos removidos.
- Home refinada novamente para acompanhar a mesma escala visual do restante do sistema.
- Login e cadastro redesenhados em uma escala mais compacta.
- Adicionado link **Esqueci minha senha** no login.
- Nova tela `/esqueci-senha` para solicitar recuperação por e-mail.
- Novo callback `/auth/callback` para concluir o fluxo PKCE do Supabase SSR.
- Nova tela protegida `/redefinir-senha` para informar e confirmar a nova senha.
- Após atualizar a senha, a sessão de recuperação é encerrada para que o usuário faça login novamente.
- Mensagem de solicitação de recuperação não confirma se o e-mail existe, evitando enumeração de usuários.
- README atualizado com as Redirect URLs necessárias no Supabase para localhost e Vercel.

## Melhorias anteriores

- Home pública redesenhada com layout limpo e responsivo.
- CTA da Home adapta-se quando já existe uma sessão autenticada.
- Logout disponível nas principais telas autenticadas.
- Corrigida a leitura de conteúdos sem depender de join aninhado do Supabase.
- Conteúdo validado por `conteudoId` + `class_subject_id`.
- Professor do conteúdo buscado separadamente.
- `src/proxy.ts` configurado para Next.js 16 e renovação de sessão do Supabase SSR.
- `/dashboard` e `/jukebox` protegidos antecipadamente no Proxy.
- Endpoint de inclusão da Jukebox usa o usuário autenticado.
- Corrigida inconsistência do status do histórico da Jukebox (`tocada`).
- Metadata global atualizada.
