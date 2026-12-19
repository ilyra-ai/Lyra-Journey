-- Dados de nascimento dos parentes informados pelo titular (tarefa 257).
-- Nome completo, data, hora e cidade de nascimento de um parente por vínculo,
-- todos opcionais, para cruzar o mapa do titular com o do parente. Não são
-- dados sensíveis, mas são de terceiros: o conteúdo inteiro fica cifrado
-- (AES-256-GCM, chave por titular derivada do AUTH_SECRET e amarrada ao
-- vínculo) e nenhuma tela ou rota administrativa lê esta tabela.
-- Aditiva e idempotente; some com a conta (ON DELETE CASCADE).

CREATE TABLE IF NOT EXISTS parentes_do_titular (
  user_id CHAR(36) NOT NULL,
  vinculo_id VARCHAR(40) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  dados_cifrados TEXT CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, vinculo_id),
  CONSTRAINT fk_parente_do_titular_profile FOREIGN KEY (user_id)
    REFERENCES profiles(id) ON DELETE CASCADE
);
