# 03 UI Review

## Status

- Phase: 3
- Scope: trading workstation chart-first
- Audit basis:
  - implementacao atual da workstation
  - contrato visual em `03-UI-SPEC.md`
  - estado e resumo da fase 3
- Code changed: no

## Score

| Pillar | Score | Notes |
|-------|-------|-------|
| Copywriting | 2/4 | PT-BR consistente, mas o bot ainda soa mecanico e explica demais antes de orientar |
| Visuals | 2/4 | A estrutura chart-first existe, porem o topo ainda pesa e o rail lateral acumula blocos demais |
| Color | 3/4 | A paleta dark/gold/demo/real esta coerente e legivel |
| Typography | 3/4 | Boa base tipografica, mas ha excesso de labels em uppercase competindo com a leitura principal |
| Spacing | 2/4 | O header cresce demais por causa da faixa de mensagem e da duplicacao de chips/cards |
| Experience Design | 2/4 | O fluxo de entrada em ouro existe, mas ainda pede decodificacao em vez de entregar decisao rapida |

**Overall:** 14/24

## Primary Findings

### 1. O bot ainda fala como sistema, nao como operador parceiro

**Where seen**
- `apps/web/components/trade-workstation.tsx`

**What is happening**
- O bloco principal usa rotulos frios como `Bot de entrada`, `Opiniao do robo`, `Veredito do bot`, `Comite ao vivo` e `Memoria viva`.
- O texto operacional central fica preso a um paragrafo explicativo (`tacticalPlan`) em vez de entregar uma orientacao curta, humana e acionavel.
- A home mistura opiniao de entrada com explicacoes de mecanismo da IA, o que dilui a utilidade imediata.

**Impact**
- A leitura parece tecnica demais para um momento que deveria ser de decisao rapida.
- O usuario precisa traduzir a linguagem do sistema antes de entender o que fazer.

**Recommendation**
- O bloco principal deve usar um tom de parceiro de mesa:
  - `Minha leitura agora`
  - `Eu esperaria`
  - `Eu compraria so acima de...`
  - `Se perder ..., eu cancelo a ideia`
- Limitar a copy principal a 3 linhas:
  - direcao
  - gatilho
  - invalidacao
- Mover explicacoes sobre memoria/comite para uma camada secundaria (`Ver por que`) e nao para a decisao primaria.

**Suggested copy contract**
- Heading: `Leitura da IA para o ouro`
- Summary line: `Agora eu esperaria a volta compradora na faixa de US$ X. Se perder US$ Y, cancelo a entrada.`
- Supporting line: `Confianca media. Mercado ainda pede paciencia.`

### 2. O topo esta pesado e a faixa de mensagem quebra o ritmo da tela

**Where seen**
- `apps/web/components/platform-shell.tsx`

**What is happening**
- O topo acumula:
  - bloco de marca
  - navegacao
  - `Back to Live`
  - `Emergency Stop`
  - toggle DEMO/REAL
  - chips de ambiente, conexao e saldo
  - chips de estado
  - faixa textual de `platformMessage`
- Isso contradiz o contrato da fase 3, que pedia top bar compacta e sem descricao longa.

**Impact**
- O first fold perde densidade operacional.
- O grafico comeca tarde demais.
- A faixa de mensagem rouba altura de uma area que precisa priorizar feed e decisao.

**Recommendation**
- Reduzir o topo para uma unica linha operacional.
- Manter apenas:
  - marca curta
  - ativo atual
  - toggle DEMO/REAL
  - conexao
  - saldo
  - `Emergency Stop`
- Tratar `platformMessage` como:
  - toast temporario
  - pill discreto ao lado da conexao
  - ou drawer/log de sessao
- `Back to Live` nao precisa ficar sempre no mesmo peso visual do `Emergency Stop`; pode virar acao secundaria contextual.

### 3. A leitura principal ainda esta fragmentada para entrada em ouro

**Where seen**
- `apps/web/components/trade-workstation.tsx`
- `apps/web/components/hero-chart.tsx`

**What is happening**
- O rail lateral tenta resolver decisao, metricas, stop/alvo, botoes de lado, comite e memoria no mesmo fluxo.
- O grafico nao comunica estados de carregamento/falha com clareza. Quando o embed falha, sobra um retangulo preto sem orientacao.
- A toolbar lateral do TradingView segue habilitada, apesar do contrato pedir uma experiencia mais enxuta.

**Impact**
- O usuario precisa escanear muitos subblocos para chegar a uma resposta simples.
- O grafico perde cara de superficie confiavel quando o embed demora ou falha.
- A hierarquia da entrada fica menos clara do que deveria.

**Recommendation**
- O rail lateral deve virar um stack de decisao simples:
  1. `O que eu faria agora`
  2. `Faixa de entrada`
  3. `Stop`
  4. `Alvo`
  5. `Quando eu desisto`
  6. `Por que agora`
- O comite e a memoria devem sair do fluxo principal e virar acordeon/drawer `Ver analise completa`.
- O header do grafico deve mostrar:
  - `XAU/USD`
  - preco
  - variacao
  - timeframe
  - ultima atualizacao
  - fonte
- O grafico precisa de 3 estados explicitos:
  - carregando
  - ao vivo
  - indisponivel

## Contract Adjustments For Next Pass

### Friendly bot voice

- Evitar: `veredito`, `robo`, `comite ao vivo`, `memoria viva`
- Preferir:
  - `Minha leitura`
  - `O que eu faria`
  - `Por que estou vendo compra`
  - `Se isso acontecer, eu desisto`
  - `Ver analise completa`

### Top bar

- Maximo de 72px de altura util
- Sem faixa textual persistente abaixo
- Sem cards duplicando ambiente/conexao/saldo quando esses dados ja estiverem no topo

### Main gold read

- Um unico card de decisao primario
- No maximo 5 numeros principais:
  - preco
  - entrada
  - stop
  - alvo
  - confianca
- Detalhes de mecanismo ficam fora do caminho principal

## File Evidence

- `apps/web/components/platform-shell.tsx`
- `apps/web/components/trade-workstation.tsx`
- `apps/web/components/hero-chart.tsx`
- `.planning/phases/3/03-UI-SPEC.md`
- `.planning/phases/3/SUMMARY.md`
- `.planning/STATE.md`

## Top Fixes

1. Transformar a copy do bot em orientacao humana, curta e acionavel.
2. Remover a faixa longa de mensagem do topo e condensar o header para uma linha.
3. Reorganizar a lateral para um unico fluxo de entrada e empurrar comite/memoria para detalhes secundarios.

## Next Recommended GSD Step

- Revisar a implementacao da fase 3 contra este review antes de qualquer novo refinamento visual ou funcional da workstation.
