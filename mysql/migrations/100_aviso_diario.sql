-- Aviso diário opcional (tarefa 263): desligado por padrão. A pessoa liga e
-- escolhe a hora, no fuso do perfil; `ultimo_dia` garante um aviso por dia,
-- mesmo com mais de uma instância do servidor. O endereço de envio de cada
-- aparelho fica cifrado (quem o conhece pode acordar o aparelho) e o resumo
-- SHA-256 só serve para não repetir o mesmo aparelho. `chaves_do_servidor`
-- guarda, cifrada, a chave que assina os envios (VAPID), criada no primeiro
-- uso. Aditiva e idempotente; preferências e aparelhos somem com a conta.

CREATE TABLE IF NOT EXISTS avisos_diarios (
  user_id CHAR(36) NOT NULL PRIMARY KEY,
  ativo BOOLEAN NOT NULL DEFAULT FALSE,
  hora CHAR(5) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '08:00',
  definida_em DATETIME(3) NOT NULL,
  ultimo_dia DATE NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_avisos_diarios_devidos (ativo, ultimo_dia),
  CONSTRAINT fk_avisos_diarios_profile FOREIGN KEY (user_id)
    REFERENCES profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS avisos_aparelhos (
  endereco_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  endereco_cifrado TEXT CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_avisos_aparelhos_user (user_id, created_at),
  CONSTRAINT fk_avisos_aparelhos_profile FOREIGN KEY (user_id)
    REFERENCES profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS chaves_do_servidor (
  nome VARCHAR(40) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
  valor_cifrado TEXT CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
);
