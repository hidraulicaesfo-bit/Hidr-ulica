[README.md](https://github.com/user-attachments/files/35895263/README.md)
# Gestão Hidráulica — Bloco EsFO / PMPR

Aplicativo web (celular e computador) para abrir, acompanhar e concluir chamados hidráulicos do alojamento, com controle de estoque, 3 níveis de acesso e relatórios.

**Arquitetura 100% gratuita:** Supabase (login, banco PostgreSQL e fotos) + Vercel (hospedagem) + GitHub (guarda o código).

---

## O que você vai precisar

- Uma conta no **GitHub** → https://github.com/signup
- Uma conta no **Supabase** → https://supabase.com (entre com o GitHub)
- Uma conta na **Vercel** → https://vercel.com (entre com o GitHub)
- Os arquivos deste projeto (a pasta `gestao-hidraulica-esfo`, descompactada)

Não é preciso instalar nada no computador para publicar. A Vercel monta o app sozinha.

---

## PASSO 1 — Criar o banco de dados no Supabase (≈10 min)

1. No Supabase, clique em **New project**.
   - **Name:** `gestao-hidraulica-esfo`
   - **Database Password:** crie uma senha forte e **guarde-a**.
   - **Region:** *South America (São Paulo)*.
   - Clique em **Create new project** e aguarde 1–2 minutos.
2. No menu da esquerda, abra **SQL Editor** → **New query**.
3. Abra o arquivo **`supabase/schema.sql`** deste projeto, copie **todo** o conteúdo, cole no editor e clique em **Run**.
   - Deve aparecer *Success. No rows returned*.
   - O script cria as tabelas, as regras de segurança, o bucket de fotos e o tempo real. Pode rodar de novo sem perder dados.
4. Desligue a confirmação por e-mail (recomendado):
   - Abra **Authentication → Sign In / Providers → Email**.
   - Desmarque **Confirm email** e salve.
   - *Por quê?* O serviço de e-mail gratuito do Supabase só entrega mensagens para os membros da sua equipe no Supabase. Sem SMTP próprio, os cadetes nunca receberiam o link de confirmação. A segurança continua garantida porque **todo cadastro precisa ser aprovado** por um Gerente ou Admin dentro do app.
5. Copie as duas chaves de acesso:
   - Abra **Project Settings → API Keys** (ou **Data API**, conforme a versão do painel).
   - Copie a **Project URL**. Ela tem o formato `https://xxxx.supabase.co`.
   - Copie a chave **anon / publishable**, que é a chave pública.
   - ⚠️ **Nunca** use a chave `service_role` / `secret` no app.

---

## PASSO 2 — Colocar o código no GitHub (≈5 min)

1. No GitHub, clique em **+ → New repository**.
   - **Repository name:** `gestao-hidraulica-esfo`
   - Marque **Private**.
   - Clique em **Create repository**.
2. Na página do repositório vazio, clique no link **uploading an existing file**.
3. Abra a pasta do projeto no seu computador, selecione **todo o conteúdo de dentro dela** e arraste para a página do GitHub:
   - pastas `public`, `src`, `supabase`;
   - arquivos `index.html`, `package.json`, `vite.config.js`, `tailwind.config.js`, `postcss.config.js`, `README.md` etc.
4. Clique em **Commit changes**.

> Não envie nenhum arquivo `.env` com chaves. As chaves ficam guardadas na Vercel (passo 3).

---

## PASSO 3 — Publicar na Vercel e gerar o link (≈5 min)

1. Na Vercel, clique em **Add New… → Project**.
2. Em **Import Git Repository**, escolha `gestao-hidraulica-esfo` e clique em **Import**.
   - Se o repositório não aparecer, clique em *Adjust GitHub App Permissions* e libere o acesso a ele.
3. Confira as configurações:
   - **Framework Preset:** *Vite* (detectado automaticamente).
   - **Build Command:** `npm run build`.
   - **Output Directory:** `dist`.
4. Abra **Environment Variables** e adicione as duas variáveis abaixo:

   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | a Project URL do passo 1.5 |
   | `VITE_SUPABASE_ANON_KEY` | a chave anon/publishable do passo 1.5 |

5. Clique em **Deploy**. Em 1–2 minutos aparece o link, por exemplo `https://gestao-hidraulica-esfo.vercel.app`. 🎉

---

## PASSO 4 — Avisar o Supabase sobre o endereço do app (2 min)

Abra **Authentication → URL Configuration** no Supabase e preencha:

- **Site URL:** o link da Vercel, por exemplo `https://gestao-hidraulica-esfo.vercel.app`
- **Redirect URLs:** clique em *Add URL* e cole `https://gestao-hidraulica-esfo.vercel.app/**`

Clique em **Save**. Isso faz os links de "Esqueci minha senha" voltarem para o app.

---

## PASSO 5 — Primeiro acesso

1. Abra o link do app e toque em **Cadastrar**.
2. Faça o cadastro com **o seu** e-mail institucional.
3. O **primeiro cadastro** vira automaticamente **Nível 1 (Admin)** e já entra aprovado.
4. Envie o link para os cadetes. Eles se cadastram e ficam **aguardando aprovação**.
5. Para aprovar, abra a aba **Cadetes** e toque em **Aprovar**. Na mesma aba você define quem é Nível 2 (Gerente).
6. Na aba **Config.**, ajuste o título, o domínio de e-mail, os locais padrão e o limite de estoque baixo.
7. No celular, abra o link e use **Adicionar à tela inicial** para ter um ícone de app.

---

## Como atualizar o app depois

Edite ou reenvie os arquivos no GitHub (botão **Add file → Upload files**). A Vercel publica a nova versão sozinha em 1–2 minutos, no mesmo link.

---

## Rodar no computador (opcional, para desenvolver)

1. Instale o **Node.js LTS** → https://nodejs.org
2. Na pasta do projeto, copie `.env.example` para `.env` e preencha as duas chaves.
3. No terminal, rode:
   ```bash
   npm install
   npm run dev
   ```
4. Abra o endereço que aparecer, por exemplo `http://localhost:5173`.

---

## Limites do plano gratuito (e como lidar)

| Recurso | Limite grátis | Na prática |
|---|---|---|
| Banco de dados | 500 MB | Dezenas de milhares de chamados |
| Fotos (Storage) | 1 GB | ≈ 6.000 fotos (o app reduz cada foto para ~150 KB) |
| Usuários | 50.000/mês | Muito acima do necessário |
| **Pausa por inatividade** | Projeto pausa após **1 semana sem uso** | Basta usar o app toda semana. Se pausar, entre no painel do Supabase e clique em **Restore project** |
| E-mails | Só para membros da equipe do Supabase | Veja abaixo |

**Recuperação de senha por e-mail:** para os cadetes receberem o link de "Esqueci minha senha", configure um SMTP gratuito em **Authentication → Emails → SMTP Settings** (Brevo e Resend têm planos grátis). Sem SMTP, há uma alternativa: o Admin remove o usuário na aba **Cadetes** e o cadete se cadastra de novo. Quem lembra a senha pode trocá-la em **Perfil → Alterar minha senha**.

---

## Problemas comuns

| Sintoma | Solução |
|---|---|
| Tela "Configuração do Supabase não encontrada" | Faltam as variáveis na Vercel (passo 3.4). Depois de adicionar, abra **Deployments → ⋯ → Redeploy** |
| "Cadastro recusado. Use seu e-mail institucional." | O domínio do e-mail não está na lista. O Admin pode incluir outros domínios em **Config.** |
| Cadastro feito, mas fica "aguardando aprovação" | Normal. Um Nível 1 ou 2 precisa aprovar na aba **Cadetes** |
| "Confirme seu e-mail…" ao entrar | A opção **Confirm email** está ligada (passo 1.4). Desligue-a ou configure SMTP |
| Fotos não aparecem ou erro ao enviar foto | Rode novamente o `schema.sql` (ele recria o bucket `fotos` e suas regras) |
| "Sem permissão para esta ação." | A ação não é permitida para o seu nível. As regras valem também no servidor |

---

## Estrutura do projeto

```
gestao-hidraulica-esfo/
├── index.html                ← página base (fontes, ícone)
├── package.json              ← dependências (React, Vite, Tailwind, Supabase)
├── tailwind.config.js        ← cores institucionais (azul-marinho e dourado)
├── public/
│   ├── logo-esfo.png         ← brasão
│   └── manifest.webmanifest  ← "Adicionar à tela inicial"
├── supabase/
│   └── schema.sql            ← banco, segurança (RLS), fotos e tempo real
└── src/
    ├── main.jsx              ← ponto de entrada
    ├── App.jsx               ← sessão, dados, tempo real, avisos
    ├── index.css             ← estilos globais e impressão do relatório
    ├── context.js · ui.jsx · icons.jsx
    ├── lib/
    │   ├── supabase.js       ← conexão com o Supabase
    │   ├── api.js            ← todas as operações (login, chamados, estoque, fotos…)
    │   ├── config.js         ← níveis de acesso e permissões
    │   ├── status.js         ← regras e cores dos status
    │   └── utils.js
    └── screens/              ← telas: Login, Chamados, Detalhe, Novo, Estoque,
                                 Cadetes, Configurações, Relatório, Perfil, Shell
```

### Segurança

- Toda gravação passa por funções do banco que conferem **quem** está pedindo e **o que** o nível dele permite. Por isso as regras não podem ser burladas pelo navegador.
- Usuários **não aprovados** não leem nada além do próprio perfil.
- As fotos ficam em um bucket **privado**. O app usa links temporários de 1 hora e os renova sozinho.
- O estoque nunca fica negativo. A baixa de materiais é feita "tudo ou nada": se faltar um item, nada é gravado.
