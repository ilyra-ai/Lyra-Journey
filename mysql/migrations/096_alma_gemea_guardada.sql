-- Comparações da Alma Gêmea guardadas pelo titular (tarefa 285).
-- Apelido, data, hora e cidade da outra pessoa, para rever a leitura sem
-- digitar de novo. São dados de terceiros: o conteúdo inteiro fica cifrado
-- (AES-256-GCM, chave por titular derivada do AUTH_SECRET e amarrada à
-- comparação) e nenhuma tela ou rota administrativa lê esta tabela.
-- Aditiva e idempotente; some com a conta (ON DELETE CASCADE).

CREATE TABLE IF NOT EXISTS almas_gemeas_do_titular (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  dados_cifrados TEXT CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_alma_gemea_titular (user_id, updated_at),
  CONSTRAINT fk_alma_gemea_titular_profile FOREIGN KEY (user_id)
    REFERENCES profiles(id) ON DELETE CASCADE
);
