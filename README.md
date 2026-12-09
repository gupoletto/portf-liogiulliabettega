# Giullia Bettega — Portfólio

Portfólio de Giullia Bettega (Visual Creator, Curitiba), com painel de edição para a administradora.

- **Site público** — minimalista, com conceito de "câmara escura": a página escurece ao entrar nas galerias, como uma foto sendo revelada. Tem preloader, visor de câmera que se abre em tela cheia ao rolar, manifesto que acende palavra por palavra, trabalhos em grade ou lista (com prévia que segue o cursor), arquivo em película horizontal, visualizador em tela cheia, transições entre páginas e cursor personalizado. Respeita a preferência do sistema por menos movimento.
- **Painel `/admin`** — só a administradora entra. Dá para editar todos os textos, fotos, projetos, redes sociais e SEO, enviar mídia e restaurar versões anteriores. Os visitantes não conseguem alterar nada: só navegam e clicam nos botões de contato.

Stack: Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, Motion, Lenis e Vercel Blob.

---

## Publicar na Vercel (passo a passo)

1. **Envie o código para o GitHub** (repositório `gupoletto/portf-liogiulliabettega`).
2. Na [Vercel](https://vercel.com/new), clique em **Add New → Project** e importe o repositório. O framework (Next.js) é detectado sozinho.
3. **Crie o armazenamento:** no projeto, abra **Storage → Create → Blob**, escolha acesso **Public** e conecte o Blob ao projeto em todos os ambientes. Isso cria a variável `BLOB_READ_WRITE_TOKEN` automaticamente.
4. **Gere o hash da senha** no seu computador, com `npm run hash-password`. A senha é digitada sem aparecer na tela, e só o hash vai para a Vercel.
5. **Configure o login** em **Settings → Environment Variables**, marcando as variáveis como *Sensitive*:

   | Variável | Valor |
   | --- | --- |
   | `ADMIN_EMAIL` | e-mail que a Giullia vai usar para entrar |
   | `ADMIN_PASSWORD_HASH` | o hash gerado no passo anterior (começa com `scrypt:`) |
   | `SESSION_SECRET` | texto aleatório com 32 ou mais caracteres. Gere com `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` |
   | `NEXT_PUBLIC_SITE_URL` | *(opcional)* domínio final, ex.: `https://giulliabettega.com.br` |

6. Faça um novo deploy em **Deployments → … → Redeploy**, para as variáveis entrarem em vigor.
7. Acesse `seu-site.vercel.app/admin`, entre, revise o conteúdo e clique em **Salvar**. Esse primeiro salvamento publica a versão inicial.
8. *(Opcional)* Para usar domínio próprio, vá em **Settings → Domains**.

> **Trocar a senha:** gere um novo hash, substitua `ADMIN_PASSWORD_HASH` e faça um redeploy. **Desconectar todo mundo** (por exemplo, se suspeitar que alguém entrou): troque o `SESSION_SECRET` e faça um redeploy.

## Rodar no computador

```bash
npm install
cp .env.example .env.local   # preencha ADMIN_EMAIL, SESSION_SECRET e ADMIN_PASSWORD_HASH (ou ADMIN_PASSWORD só no dev)
npx vercel link              # opcional: liga a pasta ao projeto da Vercel…
npx vercel env pull .env.local   # …e baixa o BLOB_READ_WRITE_TOKEN
npm run dev
```

Sem o `BLOB_READ_WRITE_TOKEN` o site funciona com o conteúdo inicial e o painel abre, mas não salva nem envia arquivos.

---

## Guia do painel (para a Giullia)

- **Salvar:** use o botão no topo ou `Ctrl + S`. O site é atualizado na hora. O ponto vermelho indica alterações não salvas.
- **Itálico:** em títulos e frases, coloque o trecho entre asteriscos, por exemplo `Luz & *Sombra*`.
- **Parágrafos:** deixe uma linha em branco entre eles.
- **Fotos e vídeos:** arraste os arquivos para qualquer área de mídia. Fotos grandes são redimensionadas e otimizadas automaticamente. Para mudar a ordem, arraste as miniaturas ou use as setas. O ✎ abre a descrição (acessibilidade), a legenda e o tamanho na página.
- **Projetos:** em *Trabalhos*, arraste para reordenar. Um projeto novo começa como **rascunho** e só aparece no site depois de marcado como **Publicado** e salvo.
- **Biblioteca:** reúne todos os arquivos enviados. Os marcados como "Em uso" aparecem em alguma página.
- **Histórico:** guarda as 30 últimas versões salvas. Carregue uma versão antiga e salve para desfazer mudanças.
- **Atalho no site:** com o login feito, o site mostra o botão "Editar site" no canto da tela. Só você o vê.

## Como funciona por dentro

- O conteúdo completo do site é um único JSON validado (`src/lib/content/schema.ts`), guardado no Vercel Blob em `content/site.json`. Cada salvamento também guarda uma cópia em `content/history/`.
- As páginas são estáticas e cacheadas (`'use cache'` + `cacheTag`). Ao salvar, `updateTag('content')` invalida o cache e o site reflete a mudança na hora.
- As mídias vão direto do navegador para o Blob (`/api/upload`, que só gera tokens para a admin logada). As dimensões ficam no nome do arquivo, então a biblioteca não precisa de banco de dados.
- A autenticação usa uma sessão JWT de 7 dias em cookie `httpOnly` com prefixo `__Host-`. Ela é verificada em `src/proxy.ts` e de novo em cada Server Action e na rota de upload.

### Segurança

- **Senha:** só o hash scrypt fica guardado, e a comparação é feita em tempo constante. O login bloqueia depois de 8 tentativas erradas em 15 minutos.
- **Conteúdo:** o JSON do site e o histórico ficam em endereços aleatórios do Blob, que só o servidor descobre (com o token). Assim, rascunhos não ficam acessíveis ao público. O navegador dos visitantes recebe apenas projetos publicados.
- **Uploads:** apenas a admin logada recebe token de upload, e só para imagens e vídeos de até 250 MB nas pastas `media/` e `posters/`. A exclusão também se limita a essas pastas.
- **Validação:** tudo o que é salvo passa pelo schema (`zod`), com limites de tamanho por campo.
- **Cabeçalhos HTTP:** CSP restrita ao próprio site, ao Blob e ao Wix; bloqueio de iframe (anti-clickjacking); `nosniff`; `Referrer-Policy`; `Permissions-Policy`; e `noindex` no painel.
- **Segredos:** `.env*` fica fora do git (exceto o `.env.example`, sem valores). Na Vercel, marque as variáveis como *Sensitive*.
- **Extra recomendado:** na Vercel, em **Firewall → Rules**, crie uma regra de *rate limit* para `POST /admin/login`.

| Pasta | O que tem |
| --- | --- |
| `src/app/(site)` | páginas públicas (home e `/projetos/[slug]`) |
| `src/app/admin` | login, painel e Server Actions |
| `src/components/site` | componentes e animações do site |
| `src/components/admin` | interface do painel |
| `src/lib/content` | schema, conteúdo inicial e leitura/gravação |

## Conteúdo inicial

As fotos iniciais vêm do site antigo no Wix (`static.wixstatic.com`). Se o site do Wix for excluído, elas podem sair do ar, então **envie os originais pelo painel e substitua-as**. Os títulos e as descrições dos seis projetos iniciais foram escritos a partir das fotos e servem de ponto de partida: revise-os no painel.
