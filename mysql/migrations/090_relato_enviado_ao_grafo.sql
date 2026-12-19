-- Relatos que podem ter chegado ao serviço de memória (tarefa 264).
-- Com a memória ligada por padrão, toda conta passa a ter relatos na fila. Se o
-- serviço estiver fora do ar, eles nunca saem do MySQL, e a exportação e a
-- exclusão da conta não devem depender dele. sent_to_graph vira TRUE antes do
-- envio e só volta a FALSE quando a conexão comprovadamente não abriu.
-- Relatos antigos já tentados contam como enviados, por segurança.
-- Aditiva e idempotente.
SET @tem_envio_da_memoria = (
  SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE()
    AND table_name = 'memory_episodes' AND column_name = 'sent_to_graph'
);
SET @adicionar_envio_da_memoria = IF(@tem_envio_da_memoria = 0,
  'ALTER TABLE memory_episodes ADD COLUMN sent_to_graph BOOLEAN NOT NULL DEFAULT FALSE', 'SELECT 1');
PREPARE adicionar_envio_da_memoria_stmt FROM @adicionar_envio_da_memoria;
EXECUTE adicionar_envio_da_memoria_stmt;
DEALLOCATE PREPARE adicionar_envio_da_memoria_stmt;

SET @marcar_enviados_da_memoria = IF(@tem_envio_da_memoria = 0,
  'UPDATE memory_episodes SET sent_to_graph = TRUE WHERE attempts > 0', 'SELECT 1');
PREPARE marcar_enviados_da_memoria_stmt FROM @marcar_enviados_da_memoria;
EXECUTE marcar_enviados_da_memoria_stmt;
DEALLOCATE PREPARE marcar_enviados_da_memoria_stmt;
