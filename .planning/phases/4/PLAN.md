---
phase: 4-orquestracao-and-gsd-agents
plan: 01
type: execute
wave: 1
depends_on:
  - Phase 2
  - Phase 3
files_modified:
  - AGENTS.md
  - .planning/ROADMAP.md
  - .planning/STATE.md
  - .planning/phases/4/PLAN.md
  - .planning/phases/4/SUMMARY.md
  - .agents/prompt-master/PROMPT.md
  - apps/web/lib/server/orchestrator.ts
autonomous: true
requirements:
  - ORCH-01
  - ORCH-02
  - ORCH-03
must_haves:
  truths:
    - "A orquestracao precisa continuar DEMO-first e nunca empurrar agentes para REAL sem criterio."
    - "Prompt engineering deve virar parte explicita da arquitetura operacional, nao um detalhe escondido."
    - "Agentes futuros precisam receber contexto, risco, ambiente e validacao de forma consistente antes de tocar Binance ou execucao."
  artifacts:
    - path: "AGENTS.md"
      provides: "Fonte de contexto e regras de delegacao"
    - path: ".agents/prompt-master/PROMPT.md"
      provides: "Prompt base do agente mestre de engenharia de prompts"
    - path: "apps/web/lib/server/orchestrator.ts"
      provides: "Lanes da orquestracao atual com prompt_master explicito"
---

<objective>
Fechar a base de orquestracao do projeto com dois resultados praticos: um Prompt Master local para guiar agentes Codex/GSD e uma representacao explicita dessa camada dentro do orquestrador atual da plataforma.
</objective>

<tasks>

<task type="auto">
  <name>Task 1: Formalizar o Prompt Master no projeto</name>
  <files>AGENTS.md, .agents/prompt-master/PROMPT.md</files>
  <action>Criar um artefato local de prompt engineering que padronize delegacao, risco, ambiente, formato de saida e criterio de validacao para agentes futuros.</action>
  <done>O projeto passa a ter uma referencia unica para engenharia de prompts e delegacao segura.</done>
</task>

<task type="auto">
  <name>Task 2: Registrar a fase GSD de orquestracao</name>
  <files>.planning/ROADMAP.md, .planning/STATE.md, .planning/phases/4/PLAN.md, .planning/phases/4/SUMMARY.md</files>
  <action>Atualizar roadmap e estado do projeto para refletir que a fase 4 agora inclui explicitamente Prompt Master e orquestracao de agentes.</action>
  <done>O fluxo GSD fica alinhado com a nova camada de agentes e engenharia de prompts.</done>
</task>

<task type="auto">
  <name>Task 3: Expor prompt_master no orquestrador</name>
  <files>apps/web/lib/server/orchestrator.ts</files>
  <action>Adicionar uma lane explicita de `prompt_master` para refletir que a plataforma agora tem uma camada de coordenacao de prompts antes da delegacao para outros modulos.</action>
  <done>O orquestrador passa a refletir o papel do Prompt Master na cadeia operacional.</done>
</task>

</tasks>
