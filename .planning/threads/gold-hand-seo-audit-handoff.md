# Thread: Gold Hand SEO audit handoff

## Status: OPEN

## Goal

Retomar o projeto exatamente do ponto em que a auditoria SEO e a reforca da homepage pararam, sem perder o contexto do produto nem das decisoes de indexacao.

## Context

*Created from conversation on 2026-04-14.*

- Produto: Gold Hand, mesa premium de trading em pt-BR com DEMO como padrao e REAL como ambiente protegido.
- Guardrails de marketing/SEO: reforcar DEMO-first, nao prometer lucro, nao soar afiliado oficial da Binance, tratar apenas `/` como pagina indexavel.
- Skill usada: `seo-audit`, com leitura previa de `.agents/product-marketing-context.md`.
- Achados principais da auditoria:
  - a homepage estava forte como workstation, mas fraca como pagina de descoberta organica;
  - a rota dinamica `[section]` aceitava slugs invalidos e criava risco de soft 404 / conteudo duplicado;
  - rotas internas e operacionais precisavam de bloqueio mais explicito em `robots.txt`.
- Mudancas implementadas nesta sessao:
  - criada a base de copy SEO da home em `apps/web/lib/home-copy.ts`;
  - metadata da home fortalecida em `apps/web/lib/server/seo.ts` com keywords expandidas e schema `WebPage` + `FAQPage`;
  - `apps/web/app/page.tsx` passou a usar metadata especifica da home e injetar JSON-LD da homepage;
  - `apps/web/app/[section]/page.tsx` agora devolve `notFound()` para slugs invalidos;
  - `apps/web/app/robots.ts` agora bloqueia `/api`, `/dashboard` e as rotas internas;
  - `apps/web/components/trade-workstation.tsx` ganhou H1/copy mais alinhados a discovery, bloco textual indexavel, fluxo DEMO-first e FAQ visivel.
- Verificacao executada:
  - `npm --prefix apps/web run build` passou com sucesso;
  - houve warnings de cache do webpack no build, mas sem falha funcional.

## References

- `.agents/product-marketing-context.md`
- `apps/web/lib/home-copy.ts`
- `apps/web/lib/server/seo.ts`
- `apps/web/app/page.tsx`
- `apps/web/app/[section]/page.tsx`
- `apps/web/app/robots.ts`
- `apps/web/components/trade-workstation.tsx`

## Next Steps

- Confirmar `NEXT_PUBLIC_SITE_URL` com o dominio real antes do deploy para evitar canonical e sitemap apontando para localhost.
- Depois do deploy, validar schema e rich results com a URL publica.
- Rodar uma auditoria SEO em ambiente publicado para checar indexacao real, resposta HTTP, titles, canonicals e noindex das areas internas.
- Se a retomada for no Codex, abrir primeiro este arquivo e depois continuar pelos arquivos alterados nesta sessao.
