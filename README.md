# MeuConsultório — Ginecologia

Prontuário eletrônico para consultório de ginecologia. Site estático (React + Vite) publicado no **GitHub Pages**, com banco de dados, login e arquivos no **Supabase**.

## Funcionalidades

- **Login** do(a) médico(a) (e-mail e senha), com recuperação de senha
- **Pacientes**: cadastro, edição, foto, busca por nome ou CPF no topo, ativa/inativa
- **Prontuário** com abas:
  - **Consulta**: data, motivo, queixa principal, anamnese, exame físico (PA, IMC), exames solicitados (Papanicolau, USG transvaginal, mamografia, laboratoriais…), conduta/plano
  - **Exames**: solicitação e lançamento de resultados
  - **Antecedentes**: menarca, ciclo, DUM, G/P/A, método contraceptivo, comorbidades, cirurgias, medicamentos, histórico familiar
  - **Prescrições**: receitas e atestados emitidos (reimpressão)
  - **Evoluções**: linha do tempo das consultas e notas de evolução
- **Histórico rápido**: última consulta, último exame, alergias
- **Anexos** (PDF, imagens de USG…) guardados em armazenamento privado
- **Emitir receita / atestado** com cabeçalho do(a) médico(a), pronto para imprimir
- **Salvar rascunho**, **Imprimir prontuário**, **Finalizar consulta** (os exames marcados viram pendências)
- **Agenda** diária, com status (agendado, confirmado, atendido, faltou, cancelado)
- **Notificações**: agendamentos do dia e exames sem resultado
- **Relatórios**: consultas por mês e por motivo, novas pacientes, faltas
- **Configurações**: nome, CRM, endereço e telefone que aparecem nos documentos impressos

## Como publicar (passo a passo)

### 1. Supabase (banco de dados)
1. Crie uma conta em https://supabase.com e clique em **New project** (escolha a região *South America (São Paulo)*).
2. No projeto, abra **SQL Editor → New query**, cole todo o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) e clique em **Run**.
3. Vá em **Project Settings → API** e copie:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public key** → `VITE_SUPABASE_ANON_KEY`
4. Em **Authentication → URL Configuration**, coloque em *Site URL* o endereço do GitHub Pages (ex.: `https://SEU-USUARIO.github.io/meuconsultorio/`).

### 2. GitHub (site)
1. Envie este código para um repositório no GitHub (branch `main`).
2. A URL e a chave pública do Supabase já estão em `src/lib.ts`. Para usar outro projeto, troque-as ali ou crie os *secrets* `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (**Settings → Secrets and variables → Actions**).
3. **Settings → Pages → Source: GitHub Actions**.
4. Vá em **Actions** e rode o workflow *Publicar no GitHub Pages* (ou faça um novo push). O endereço aparece ao final.

### 3. Primeiro acesso
Abra o site, clique em **Criar conta**, confirme o e-mail e entre. Depois vá em **Configurações** e preencha nome e CRM.

> **Dica de segurança:** depois de criar sua conta, desative novos cadastros em **Supabase → Authentication → Sign In / Providers → Allow new users to sign up** (desligado). Assim ninguém mais consegue criar conta no seu sistema.

## Rodar no computador

```bash
cp .env.example .env   # preencha com os dados do Supabase
npm install
npm run dev
```

## Segurança e LGPD

- Cada médico(a) só acessa os próprios dados (Row Level Security em todas as tabelas).
- Anexos e fotos ficam em bucket **privado**; os links gerados expiram em 10 minutos.
- A chave `anon` é pública por natureza; a proteção vem do login + RLS. **Nunca** coloque a chave `service_role` no site.
- Dados de saúde são dados sensíveis pela LGPD: use senha forte, ative backups no Supabase (plano pago tem backups diários) e mantenha o termo de consentimento das pacientes.
- O prontuário eletrônico com validade jurídica plena (sem papel) exige assinatura digital ICP-Brasil (NGS2, Resolução CFM 1.821/2007). Este sistema não faz assinatura digital: imprima e assine os documentos ou integre um serviço de assinatura.
