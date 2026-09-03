# Buguei na Aula

Portal educacional desenvolvido com Next.js 16, React 19, Tailwind CSS 4 e Supabase.

## Rodar localmente

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Crie o arquivo `.env.local` a partir de `.env.example` e informe as credenciais do seu projeto Supabase:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   ```

3. Inicie o projeto:

   ```bash
   npm run dev
   ```

4. Abra `http://localhost:3000`.

## Recuperação de senha

O projeto possui o fluxo completo de **Esqueci minha senha**:

1. O usuário acessa `/esqueci-senha` a partir da tela de login.
2. O Supabase envia o e-mail de recuperação.
3. O link retorna para `/auth/callback`, onde o código de autenticação é trocado por uma sessão.
4. O usuário é direcionado para `/redefinir-senha` e informa a nova senha.
5. Depois da alteração, a sessão de recuperação é encerrada e o usuário volta a entrar normalmente pelo login.

### URLs obrigatórias no Supabase

Em **Authentication > URL Configuration**, configure:

- **Site URL (produção):** `https://SEU-DOMINIO.vercel.app`
- **Redirect URLs:**
  - `http://localhost:3000/auth/callback`
  - `https://SEU-DOMINIO.vercel.app/auth/callback`

Se você também quiser testar recuperação de senha em URLs de Preview da Vercel, adicione os domínios de preview apropriados à lista de Redirect URLs do Supabase.

## Deploy na Vercel

O projeto não precisa de configuração especial de build: a Vercel detecta Next.js automaticamente.

1. Envie o código para um repositório GitHub, GitLab ou Bitbucket.
2. Na Vercel, crie um novo projeto e importe o repositório.
3. Em **Settings > Environment Variables**, cadastre:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Faça o deploy.
5. No Supabase, confirme a **Site URL** e as **Redirect URLs** descritas acima.

> `.env.local` está ignorado pelo Git. Nunca dependa dele no deploy: as variáveis devem ser cadastradas também no painel da Vercel.

## Autenticação

A integração usa `@supabase/ssr`. O arquivo `src/proxy.ts` renova a sessão para manter os cookies de autenticação sincronizados entre navegador e Server Components.

O logout está disponível nas telas autenticadas e encerra a sessão no Supabase antes de redirecionar para `/login`.

## Perfil e alteração de senha

A rota autenticada `/perfil` exibe nome, e-mail, perfil de acesso, RA (quando disponível) e data de criação da conta.

A alteração de senha exige a **senha atual**. O formulário primeiro reautentica o usuário com `signInWithPassword` e somente depois chama `updateUser` para salvar a nova senha.

## Conteúdos por semana e código-fonte (v5)

A v5 adiciona três campos à tabela `contents`:

- `semana`: número da semana usada para agrupar o mural da disciplina;
- `codigo_fonte`: trecho de código opcional;
- `linguagem_codigo`: linguagem exibida junto do código.

Antes de usar a publicação de conteúdos da v5 em produção, abra **Supabase > SQL Editor** e execute o arquivo:

```text
supabase/migrations/20260903_contents_week_and_source_code.sql
```

A migração é segura para ser executada uma vez e mantém os conteúdos antigos na **Semana 1**. Depois dela, professores podem escolher a semana ao publicar e selecionar a categoria **Código fonte**, informando também a linguagem e o código.
