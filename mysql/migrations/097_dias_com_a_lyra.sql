-- Dias em que a pessoa abriu a leitura do dia no painel (tarefa 259).
-- Uma linha por pessoa e por dia, no calendário do fuso do perfil. Guarda só
-- a data: nenhum dado de saúde e nada do conteúdo da leitura. A sequência e
-- a pausa são calculadas a partir destas datas, nunca gravadas.
-- Aditiva e idempotente; some com a conta (ON DELETE CASCADE).

CREATE TABLE IF NOT EXISTS dias_com_a_lyra (
  user_id CHAR(36) NOT NULL,
  dia DATE NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, dia),
  CONSTRAINT fk_dias_com_a_lyra_profile FOREIGN KEY (user_id)
    REFERENCES profiles(id) ON DELETE CASCADE
);
