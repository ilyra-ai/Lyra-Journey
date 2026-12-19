# Modo convidado (tarefa 269)

"Experimente Grátis" abre `/convidado`: o app com a mesma aparência de quem
assina, sem conta e sem pop-up. O cartão "Mapa ocidental" da página inicial e o
link `/?experimente=1` dos cartões compartilhados levam ao mesmo lugar.

- **Aberto:** a leitura do Sol (nome completo e data de nascimento), na própria
  página. Os dados vão no corpo de um POST a `/api/public/descoberta` e nunca
  são gravados.
- **Com cadeado:** todos os outros menus e submenus. Continuam sendo links, para
  os planos, e o leitor de tela anuncia o bloqueio.
- **No servidor:** o convidado não tem sessão, então as APIs do app respondem
  401 e as outras páginas levam ao login. O cadeado não é a proteção.
- **Quem já tem conta** volta ao próprio painel ao abrir `/convidado`.
- Páginas de grupos que a plataforma pode desligar não aparecem, porque o estado
  delas só é conhecido com sessão.

Código: `src/components/convidado/`, `navegacaoDoConvidado` em
`src/components/layout/navigation.ts` e `src/lib/auth/destino-de-acesso.ts`.
