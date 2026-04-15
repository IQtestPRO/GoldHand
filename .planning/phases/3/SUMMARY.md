# Phase 3 Summary

## Entrega

A home foi consolidada como uma trading workstation chart-first com bot lateral de entrada, grafico ao vivo e memoria persistente de estudo.

## O que mudou

- O bot agora rele aproximadamente 7 dias de candles antes de emitir opiniao.
- Cada opiniao direcional vira uma observacao salva em `.runtime/study-memory.json`.
- Observacoes antigas sao reavaliadas com os candles novos para marcar win, loss, neutral ou mixed.
- A memoria influencia a confianca do sinal atual e pode vetar entrada quando setups parecidos estiverem fracos.
- A UI passou a mostrar `Memoria viva`, `bias 7 dias`, amostra estudada e a ultima licao aprendida.
- A workstation foi polida com voz mais humana para o bot, topo mais leve e rail lateral focado em decisao rapida.
- O grafico principal agora usa iframe oficial do TradingView para `OANDA:XAUUSD` e fallback local de candles da mesa quando o embed nao carregar.
- Comite e memoria sairam do caminho principal e foram movidos para camadas secundarias de detalhe.

## Contrato principal

O endpoint `/api/signals/latest` agora devolve:

- leitura atual do mercado
- niveis operacionais
- comite
- bloco `study` com memoria persistente, win rate, volume estudado e licões recentes

## Observacoes

- O mecanismo atual e um loop de estudo continuo, nao um treino autonomo de pesos de modelo.
- O historico persiste entre reinicios porque fica salvo em disco.
- O foco segue em DEMO-first com execucao protegida.
