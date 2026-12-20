-- Coleção de cartas do dia guardadas pela pessoa (tarefa 261).
-- Uma linha por carta: o identificador da carta (texto em src/lib/cartas) e
-- o dia em que ela saiu. Nenhum dado de saúde.
-- Aditiva e idempotente; some com a conta (ON DELETE CASCADE).

CREATE TABLE IF NOT EXISTS cartas_guardadas (
  user_id CHAR(36) NOT NULL,
  carta VARCHAR(40) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  dia DATE NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, carta),
  CONSTRAINT fk_cartas_guardadas_profile FOREIGN KEY (user_id)
    REFERENCES profiles(id) ON DELETE CASCADE
);
