# AGENTS.md

## Gold Hand Workflow

Este repositorio usa uma camada GSD para evolucao estruturada do produto.

### Fontes de contexto

- `.planning/PROJECT.md`
- `.planning/REQUIREMENTS.md`
- `.planning/ROADMAP.md`
- `.planning/STATE.md`
- `.planning/research/`
- `.agents/prompt-master/PROMPT.md`
- `.agents/product-marketing-context.md`

### Regras para agentes

1. Preservar DEMO como padrao e REAL como ambiente protegido.
2. Nunca expor credenciais Binance no frontend.
3. Priorizar UX clara, premium e em pt-BR.
4. Sempre registrar ambiente ativo, risco e auditoria em qualquer fluxo operacional.
5. Ao mexer em integracao Binance, manter suporte a demo/testnet como caminho principal.
6. Antes de delegar subtarefas complexas, consultar o Prompt Master local para padronizar escopo, risco, validacao e criterio de entrega.
7. Ao mexer em SEO, metadata, indexacao, robots, sitemap ou copy de aquisicao, usar a skill `seo-audit` e ler `.agents/product-marketing-context.md` antes de propor mudancas.

### Orquestracao desejada

- market_data
- ai_committee
- risk_engine
- execution_engine
- audit_log
- environment_manager
- prompt_master

### Prompt Master

- Arquivo fonte: `.agents/prompt-master/PROMPT.md`
- Funcao: transformar pedidos vagos em delegacoes seguras, curtas e validaveis para agentes Codex e fluxos GSD.
- Uso recomendado: qualquer trabalho que toque Binance, DEMO/REAL, risco, execucao, orquestracao ou multiagentes.

### Proximos comandos GSD recomendados

- `$gsd-plan-phase 1`
- `$gsd-ui-phase 1`
- `$gsd-plan-phase 2`
- `$gsd-execute-phase 1`
