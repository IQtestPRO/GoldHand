# Gold Hand

Plataforma web premium de AI trading com foco inicial em ouro e ativos relacionados, desenhada para operar primeiro em `DEMO` e depois habilitar `REAL` com confirmacao extra, guardrails e trilha de auditoria.

## Arquitetura

```text
apps/
  web/             Next.js + TypeScript + Tailwind + UI premium
  api/             FastAPI + adapter Binance Spot + environment manager
services/
  engine/          market_data, feature_engineering, ai_committee
  execution/       execution engine e regras de protecao
  backtester/      estrutura inicial de backtest
packages/
  ui/              primitives visuais compartilhadas
  shared/          tipos TypeScript compartilhados
infra/
  docker-compose.yml
  web.Dockerfile
  api.Dockerfile
```

## Binance Demo e Real

A integracao principal agora vive no fallback local em Next.js e suporta **Spot** e **USDⓈ-M Futures** por inferencia do endpoint ou por variavel de ambiente:

- Spot docs: https://developers.binance.com/docs/binance-spot-api-docs
- Spot demo/testnet: https://developers.binance.com/docs/binance-spot-api-docs/faqs/testnet
- Spot demo mode: https://developers.binance.com/docs/binance-spot-api-docs/demo-mode/general-info
- Derivatives docs: https://developers.binance.com/docs/derivatives/
- USDⓈ-M Futures general info: https://developers.binance.com/docs/derivatives/usds-margined-futures/general-info

Arquivo principal do adapter local:

- `apps/web/lib/server/binance.ts`

Capacidades atuais:

- leitura de credenciais diretamente do `.env`
- diagnostico seguro mostrando apenas se key/secret foram detectadas e os ultimos caracteres mascarados
- inferencia de produto por endpoint (`spot` ou `futures`)
- protecao contra ambiente incoerente, por exemplo `DEMO` apontando para endpoint real
- leitura de:
  - horario do servidor
  - exchange info
  - symbol info
  - ticker price
  - klines
  - conta/saldo
  - posicoes ou holdings
  - ordens abertas
- envio/cancelamento de ordens com bloqueio de `REAL` quando `ENABLE_REAL_TRADING=false`

## Fluxo DEMO e REAL

- A plataforma inicia sempre em `DEMO`.
- O modo `REAL` existe na mesma UI, mas vem desabilitado por padrao.
- O switch global fica no topo da plataforma.
- Ao trocar `DEMO -> REAL`, a UI abre um modal premium com conta conectada, ambiente atual, ambiente destino, aviso de risco e checkbox de ciencia.
- Ao trocar `REAL -> DEMO`, o retorno e imediato.
- `Emergency Stop`, auditoria e tags de ambiente continuam visiveis nos dois modos.

## Variaveis de ambiente

Copie `.env.example` para `.env`.

```powershell
Copy-Item .env.example .env
```

Variaveis principais exigidas:

- `BINANCE_ENV=demo`
- `BINANCE_PRODUCT=spot`
- `BINANCE_API_KEY=`
- `BINANCE_API_SECRET=`
- `BINANCE_BASE_URL=https://testnet.binance.vision/api`
- `BINANCE_WS_URL=wss://stream.testnet.binance.vision/stream`

Overrides opcionais por ambiente tambem estao preparados:

- `BINANCE_DEMO_API_KEY`
- `BINANCE_DEMO_API_SECRET`
- `BINANCE_DEMO_PRODUCT`
- `BINANCE_DEMO_BASE_URL`
- `BINANCE_DEMO_WS_URL`
- `BINANCE_REAL_API_KEY`
- `BINANCE_REAL_API_SECRET`
- `BINANCE_REAL_PRODUCT`
- `BINANCE_REAL_BASE_URL`
- `BINANCE_REAL_WS_URL`

Nenhuma credencial e hardcoded no codigo.

### Usando Spot Demo

```env
BINANCE_DEMO_PRODUCT=spot
BINANCE_DEMO_BASE_URL=https://testnet.binance.vision/api
BINANCE_DEMO_WS_URL=wss://stream.testnet.binance.vision/stream
DEFAULT_TRADING_SYMBOL=PAXGUSDT
```

### Usando USDⓈ-M Futures Demo

```env
BINANCE_DEMO_PRODUCT=futures
BINANCE_DEMO_BASE_URL=https://demo-fapi.binance.com
BINANCE_DEMO_WS_URL=wss://fstream.binancefuture.com
DEFAULT_TRADING_SYMBOL=BTCUSDT
```

## Subir localmente

### Frontend

```powershell
pnpm install
npm run web:build
npm run web:start
```

Acesse: [http://localhost:3000](http://localhost:3000)

### API

```powershell
python -m venv .venv
.\.venv\Scripts\activate
pip install -r apps/api/requirements.txt
Set-Location apps/api
uvicorn main:app --reload
```

API em: [http://localhost:8000](http://localhost:8000)

### Docker

```powershell
docker compose -f infra/docker-compose.yml up --build
```

## Endpoints iniciais

- `GET /health`
- `GET /market/current`
- `GET /market/candles`
- `GET /signals/latest`
- `GET /committee/latest`
- `GET /positions`
- `GET /orders`
- `POST /connectors/binance/test`
- `GET /connectors/binance/status`
- `GET /connectors/binance/server-time`
- `GET /connectors/binance/exchange-info`
- `GET /connectors/binance/symbol-info`
- `GET /connectors/binance/ticker-price`
- `GET /connectors/binance/account`
- `GET /connectors/binance/positions`
- `GET /connectors/binance/open-orders`
- `POST /connectors/binance/order`
- `DELETE /connectors/binance/order`
- `POST /environment/switch`
- `GET /environment/current`
- `POST /paper/start`
- `POST /paper/stop`
- `POST /kill-switch`
- `POST /risk/update`
- `GET /audit-log`

## O que a UI mostra agora

- Header fixo com switch global `DEMO/REAL`
- Badge persistente do ambiente ativo
- Status da conexao Binance
- Saldo atual do ambiente
- `Voltar ao vivo`
- `Emergency Stop`
- Tela `Connectors` com status da conexao, botao `Testar conexao`, badge `DEMO/REAL`, URLs do ambiente e ultimo retorno do adapter
- Tela `Connectors` com produto detectado (`Spot` ou `USDⓈ-M Futures`) e confirmacao segura de key/secret detectadas
- Mesa principal com grafico ao vivo e bot de entrada para ouro
- Memoria viva que rele 7 dias de candles, compara setups antigos e persiste o estudo em `.runtime/study-memory.json`
- Journal operacional das decisoes em `.runtime/decision-journal.json`
- Ajuste dinamico de confianca com base na performance historica de setups parecidos
- Loop continuo de analise no servidor local, mantendo o bot estudando o mercado em segundo plano
- Verificacao de frescor do mercado para informar se a leitura do grafico esta em tempo real ou atrasada
- Separacao interna entre `feature_engine`, `signal_engine`, `risk_engine` e `monitoring`

## TODOs para integracao real posterior

- Persistir conexoes, ordens, logs e configuracoes em PostgreSQL
- Adicionar streams WebSocket ao vivo para market data e user data
- Conectar execution ledger real para demo/paper
- Habilitar validacao forte de permissoes antes de qualquer ordem em `REAL`
- Adicionar autenticacao de usuario e politicas de aprovacao para live trading

## Memoria de estudo persistente

- O bot reavalia o mercado sempre que o grafico e aberto ou atualizado.
- Antes de responder, ele rele aproximadamente 7 dias do timeframe selecionado.
- Cada opiniao direcional vira uma observacao salva em disco.
- Observacoes antigas sao reavaliadas conforme novos candles chegam.
- A memoria nao some ao reiniciar a plataforma porque o historico fica em `.runtime/study-memory.json`.
- O mecanismo atual e um estudo continuo de performance e contexto. Ele melhora a calibracao e a disciplina do sinal, mas nao substitui gestao de risco humana.
- A memoria antiga e compactada em padroes agregados para nao crescer sem limite nem degradar o runtime.

## Arquitetura do bot

- `market_feed`: leitura de candles e ticker com fallback de ambiente
- `feature_engine`: regime, momentum, volatilidade, posicao no range e pressao de volume
- `signal_engine`: gera o sinal bruto
- `memory_engine`: recalibra confianca e pode vetar setups fracos
- `risk_engine`: aplica guardrails separados do aprendizado
- `monitoring`: heartbeat continuo e journal de decisoes persistido

## Analise continua e tempo real

- Depois da primeira leitura, o servidor local cria um loop continuo de analise para o ambiente e timeframe consultados.
- O loop atualiza o snapshot do sinal em segundo plano aproximadamente a cada 12 segundos.
- O frontend mostra `analisando sem parar` quando esse loop esta ativo.
- O status `tempo real verificado` e calculado pelo frescor do ultimo candle recebido em relacao ao timeframe atual.
