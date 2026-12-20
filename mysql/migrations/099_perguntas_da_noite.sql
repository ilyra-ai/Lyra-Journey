-- Pergunta da noite e resposta da pessoa (tarefa 262).
-- São relatos pessoais: pergunta e resposta ficam cifradas (AES-256-GCM,
-- chave por titular e por noite, derivada do AUTH_SECRET), e nenhuma tela ou
-- rota administrativa lê esta tabela. Uma linha por pessoa e por noite.
-- Aditiva e idempotente; some com a conta (ON DELETE CASCADE).

CREATE TABLE IF NOT EXISTS perguntas_da_noite (
  user_id CHAR(36) NOT NULL,
  noite DATE NOT NULL,
  dados_cifrados TEXT CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, noite),
  CONSTRAINT fk_perguntas_da_noite_profile FOREIGN KEY (user_id)
    REFERENCES profiles(id) ON DELETE CASCADE
);
