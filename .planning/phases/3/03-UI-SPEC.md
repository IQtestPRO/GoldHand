---
phase: 3
slug: ouro-ao-vivo-graficos
status: draft
shadcn_initialized: true
preset: default / slate / css variables (inferido de apps/web/components.json em 2026-04-13)
created: 2026-04-13
---

# Phase 3 - UI Design Contract

> Contrato visual e de interacao para a home da fase 3. Foco: workstation de trade em ouro, dark, simples, premium, inspirada em exchange, com zero ambiguidade entre referencia real de mercado e execucao demo.

---

## Contexto Pre-Populado

- `PROJECT.md`: UX premium, dark, clara, em pt-BR, com DEMO como padrao e REAL protegido.
- `REQUIREMENTS.md`: `GOLD-01`, `GOLD-02`, `GOLD-03` exigem grafico principal de ouro, separacao clara entre referencia real e execucao demo, e saldo DEMO inicial de 10 mil USD.
- `ROADMAP.md`: a home da fase 3 precisa priorizar o dashboard principal com ouro ao vivo e contexto demo explicito.
- `.planning/research/SUMMARY.md`: XAU/USD deve ser tratado como referencia real de mercado; execucao continua separada em Binance Demo/paper flow.
- `apps/web/components.json`: `shadcn` ja inicializado com style `default`, `baseColor` `slate` e `cssVariables`.
- `apps/web/app/layout.tsx`: fontes ativas `Space Grotesk` e `IBM Plex Mono`.
- `apps/web/tailwind.config.ts` + `apps/web/app/globals.css`: tokens ja existentes para `background`, `card`, `gold`, `demo`, `real`.

---

## Design System

| Property | Value |
|----------|-------|
| Tool | shadcn |
| Preset | `default` + `slate` + `cssVariables` |
| Component library | shadcn sobre primitives Radix |
| Icon library | `lucide-react` |
| Font | `Space Grotesk` para interface + `IBM Plex Mono` para numeros, preco e timestamps |

---

## Component Inventory

| Area | Component | Contract |
|------|-----------|----------|
| Topo | `TopTradingBar` | Barra unica, compacta, fixa, com ambiente, saldo DEMO, status do feed/conector, kill switch e navegacao resumida |
| Centro | `GoldHeroChart` | Grafico principal dominante, minimo 65% da largura util em desktop |
| Lateral | `EntryAIPanel` | Painel de entrada/IA com tese curta, confianca, entrada, stop, alvo, invalidacao e CTA principal |
| Contexto | `MarketContextPills` | Pills pequenas para `XAU/USD`, `DEMO`, ultima atualizacao e heartbeat |
| Acao critica | `KillSwitchButton` | Visivel no topo, nunca escondido em menu |
| Navegacao | `CompactSectionNav` | Tabs ou links compactos no topo; nao usar sidebar larga na home |

---

## Layout Contract - Home

### Estrutura obrigatoria

- A home da fase 3 deve ler como uma trading workstation de uma tela, nao como um dashboard de widgets.
- A navegacao principal da home deve migrar para uma barra compacta no topo. A sidebar larga atual nao deve ser o elemento dominante desta tela.
- O primeiro fold em desktop deve ser dividido em duas colunas:
  - coluna principal com o grafico de ouro
  - coluna lateral com entrada/IA
- Proporcao alvo em desktop: `minmax(0, 1fr) 380px` ou equivalente visual entre `70/30` e `72/28`.
- O grafico precisa ocupar a maior massa visual da pagina. Altura minima: `560px` em desktop, `420px` em laptop.
- O painel lateral deve permanecer visivel sem exigir scroll excessivo e concentrar apenas decisao operacional imediata.
- O texto fixo obrigatorio na home e: `XAU/USD e referencia real de mercado. Execucao segue em DEMO.` Essa frase deve ficar perto do cabecalho do grafico ou do painel lateral.

### Top bar compacta

- Altura alvo: `64px` a `72px`.
- Conteudo obrigatorio, nesta ordem de prioridade:
  1. marca + ativo principal (`Gold Hand`, `XAU/USD`)
  2. badge de ambiente (`DEMO` ou `REAL`)
  3. saldo ativo (`USD 10.000` quando em demo inicial)
  4. status do feed/conector
  5. botao de `Emergency Stop`
  6. navegacao compacta das secoes
- Nao usar blocos com descricao longa dentro da top bar.
- Nao duplicar ambiente, saldo e conexao em cards separados abaixo se esses dados ja estiverem visiveis no topo.

### Grafico principal

- Cabecalho do grafico deve ter somente:
  - ativo
  - preco atual
  - variacao
  - timeframe
  - ultima atualizacao
  - origem do feed
- O grafico deve ser dark, limpo, com foco em leitura rapida e sem estudos secundarios por padrao.
- Toolbar lateral expandida do widget nao e parte do layout premium desta fase. Manter a experiencia enxuta.
- A cor de destaque do grafico deve ser ouro. Verde/vermelho entram apenas em delta e contexto de alta/queda.
- A mensagem de separacao entre mercado real e execucao demo deve aparecer dentro do frame do grafico ou imediatamente acima dele.

### Painel lateral de entrada/IA

- O painel lateral substitui o papel de varios widgets secundarios.
- Ordem do conteudo:
  1. vies atual da IA
  2. confianca
  3. entrada
  4. stop
  5. alvo
  6. invalidacao
  7. tese curta em no maximo 3 linhas
  8. CTA principal
  9. acao secundaria para abrir detalhes do comite
- O painel lateral nao deve virar um formulario grande.
- Mostrar no maximo um bloco adicional de contexto tecnico abaixo da tese.
- Se faltar espaco vertical, reduzir copy e esconder detalhes secundarios antes de empurrar o grafico para baixo.

### Comportamento responsivo

- Desktop: top bar fixa + grafico dominante + painel lateral sempre aparente.
- Tablet: painel lateral pode cair para baixo do grafico, mas continua antes de qualquer metrica secundaria.
- Mobile: top bar compacta, grafico primeiro, painel lateral em accordion/sheet. Nao empilhar grelhas de quatro cards.

---

## Itens Indispensaveis

- Grafico grande de ouro como superficie principal da home.
- Distincao visual simultanea entre `XAU/USD` e `DEMO`.
- Saldo DEMO de `USD 10.000` visivel no topo.
- Painel lateral de entrada/IA com tese curta e niveis de operacao.
- `Emergency Stop` visivel sem depender de scroll.
- Status compacto de feed/conector e ultima atualizacao.
- Navegacao reduzida e consistente com linguagem exchange premium.
- Baixa poluicao visual: poucas superficies, poucas cores ativas e quase nenhuma duplicacao de informacao.

---

## Remover do Layout

- Grid de quatro `StatCards` acima do grafico.
- Bloco longo de introducao com titulo, descricao extensa e badge separados do contexto operacional.
- Sidebar larga fixa como protagonista visual da home.
- Painel `Resumo da sessao` como card independente.
- Painel `Postura de execucao` como card independente se o topo ja cobre ambiente, conta, kill switch e status.
- Secao inferior com grafico de PnL intradiario na home.
- Donut do comite e lista de conviccoes na home.
- Qualquer duplicacao de ambiente, saldo, risco ou feed em mais de um lugar no primeiro fold.
- Excesso de glow, gradientes amplos, molduras repetidas e chips demais competindo com o grafico.
- Copy institucional ou explicativa em paragrafos longos no dashboard principal.

---

## Spacing Scale

Declared values (multiples of 4 only):

| Token | Value | Usage |
|-------|-------|-------|
| xs | 4px | Gap interno de chips, alinhamento de icones |
| sm | 8px | Espacamento compacto da top bar e pills |
| md | 16px | Padding padrao de blocos internos |
| lg | 24px | Padding de painel lateral e cabecalho do grafico |
| xl | 32px | Gap entre grafico e rail lateral |
| 2xl | 48px | Respiro vertical entre shell e conteudo principal |
| 3xl | 64px | Margem maxima externa em desktop largo |

Exceptions: controles compactos no topo podem usar altura visual de `40px` em desktop; alvos touch devem respeitar `44px` em tablet/mobile.

---

## Typography

| Role | Size | Weight | Line Height |
|------|------|--------|-------------|
| Body | 14px | 400 | 1.5 |
| Label | 12px | 600 | 1.2 |
| Heading | 20px | 600 | 1.2 |
| Display | 28px | 600 | 1.1 |

Regras adicionais:

- Numeros de preco, saldo e timestamps usam `IBM Plex Mono`.
- Titulos, labels e navegacao usam `Space Grotesk`.
- Evitar mais de dois pesos tipograficos nesta fase: `400` e `600`.

---

## Color

| Role | Value | Usage |
|------|-------|-------|
| Dominant (60%) | `#06070A` | Fundo da aplicacao, canvas do grafico, areas vazias |
| Secondary (30%) | `#0F131A` | Top bar, cards, rail lateral, superficies de apoio |
| Accent (10%) | `#F5C96A` | Linha/preco do ouro, item ativo, CTA primario, highlight de confianca e foco do grafico |
| Destructive | `#FF7B72` | `REAL`, `Emergency Stop`, bloqueios e risco critico |

Accent reserved for: preco do ouro, ativo selecionado, CTA `Simular entrada DEMO`, indicador de confianca da IA e micro-highlights do grafico. Nunca usar o accent para todos os botoes.

Cor semantica adicional obrigatoria:

- `#5ED0B1` para `DEMO`, saldo demo e estado saudavel do conector. Nao usar esse verde como destaque decorativo.

---

## Copywriting Contract

| Element | Copy |
|---------|------|
| Primary CTA | `Simular entrada DEMO` |
| Empty state heading | `Feed de ouro indisponivel` |
| Empty state body | `Nao ha dados novos de XAU/USD agora. Recarregue o feed ou valide a fonte antes de decidir a entrada.` |
| Error state | `Nao foi possivel atualizar o ouro ao vivo. Verifique o feed, mantenha a operacao em DEMO e tente novamente.` |
| Destructive confirmation | `Emergency Stop`: `Armar Emergency Stop e bloquear novas entradas agora?` |

Copy rules:

- A tese da IA deve caber em no maximo 140 caracteres quando exibida na home.
- O disclaimer sobre referencia real e execucao demo deve usar linguagem direta, sem jargao juridico.
- Evitar frases promocionais. A home deve soar operacional, nao institucional.

---

## Visual Tone

- Dark premium, seco, tecnico e confiante.
- Inspiracao de exchange: densidade controlada, informacao util, superficies retas, brilho contido.
- O visual deve lembrar terminal de decisao, nao landing page.
- Menos cartoes, menos copy, mais hierarquia clara.

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| shadcn official | `button`, `badge`, `dialog`, `tabs`, `sheet` se necessario | base local ja inicializada; sem nova vetorizacao exigida nesta fase em 2026-04-13 |
| third-party | none | not applicable |

---

## Checker Sign-Off

- [ ] Dimension 1 Copywriting: PASS
- [ ] Dimension 2 Visuals: PASS
- [ ] Dimension 3 Color: PASS
- [ ] Dimension 4 Typography: PASS
- [ ] Dimension 5 Spacing: PASS
- [ ] Dimension 6 Registry Safety: PASS

**Approval:** pending
