# Perfil Free (tarefa 282)

Toda conta nova nasce no plano **Free**: cadastro por e-mail, login social e
conta criada pela administração. Ele dá o mesmo acesso do
[modo convidado](modo-convidado.md), mais o perfil e os direitos da LGPD.

- **Aberto:** perfil, planos e a leitura gratuita do signo, já com o nome e a
  data do perfil.
- **Com cadeado:** os outros menus, que levam a `/planos`.
- **No servidor:** a matriz do Free libera só `profile_management`; as APIs do
  app respondem 403. As rotas sem recurso próprio (`/api/foco` e
  `/api/descanso`) usam `requireAppSession`, que exige `dashboard_access`.
- **Quem já usava o Lyra Journey continua nele**, pagando ou não (decisão do
  titular em 19/12/2026, migration `094_cadastro_no_free.sql`).
- **Fim de uma assinatura paga:** a conta passa ao Free. Os registros continuam
  guardados e podem ser exportados no perfil.

A administração pode abrir outros recursos ao Free na matriz de planos. Com
`dashboard_access` ligado, o app deixa de mostrar o painel com cadeados.

Código: `PLANO_DE_BASE` em `src/types/subscription.ts`, `appBloqueadoNoPlano`
em `src/lib/plans/access.ts` e `src/components/convidado/PainelDoFree.tsx`.
