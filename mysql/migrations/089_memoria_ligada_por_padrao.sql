-- Memória da Lyra ligada por padrão (tarefa 264, pedido do titular em
-- 19/12/2026). Só "Lembrar entre conversas" nasce ligada; allow_cloud continua
-- FALSE, porque enviar dados de saúde a provedores externos depende de
-- autorização própria da pessoa.
-- As linhas existentes são escolhas explícitas e não mudam: até aqui a linha só
-- nascia quando a pessoa mexia na chave. Quem não tem linha nunca escolheu e
-- recebe o novo padrão na primeira leitura (preferenciasDaMemoria).
-- Idempotente: repetir define o mesmo padrão.

ALTER TABLE memory_preferences ALTER COLUMN enabled SET DEFAULT TRUE;
