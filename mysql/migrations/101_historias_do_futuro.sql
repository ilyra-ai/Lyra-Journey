-- Histórias do Meu Futuro guardadas (tarefa 326). A dúvida e os caminhos são
-- relatos pessoais: premissas e histórias ficam cifradas (AES-256-GCM, chave
-- por titular e por história, derivada do AUTH_SECRET) e nenhuma tela ou rota
-- administrativa lê esta tabela. Uma história por horizonte (mensal,
-- trimestral, semestral, anual e três anos) em cada período do calendário:
-- `periodo` é 2026-12, 2026-T4, 2026-S2, 2026 ou 2025-2027, e o índice único
-- impede a segunda história no mesmo período, mesmo com envios simultâneos.
-- Aditiva e idempotente; some com a conta (ON DELETE CASCADE).

CREATE TABLE IF NOT EXISTS historias_do_futuro (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  horizonte ENUM('1m', '3m', '6m', '1a', '3a') NOT NULL,
  periodo VARCHAR(12) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  dados_cifrados MEDIUMTEXT CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  criada_em DATETIME(3) NOT NULL,
  CONSTRAINT uq_historias_do_futuro_periodo
    UNIQUE (user_id, horizonte, periodo),
  CONSTRAINT fk_historias_do_futuro_profile FOREIGN KEY (user_id)
    REFERENCES profiles(id) ON DELETE CASCADE
);
