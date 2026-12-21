-- Tokens da Lyra (tarefa 389). O motor da Lyra (modelos de IA) passa a ter
-- limite mensal de tokens por plano, e a pessoa pode comprar pacotes de
-- tokens avulsos para usar depois que o limite do mês acaba.
--
-- subscription_plans.tokens_mensais: tokens que o plano dá por mês (entrada +
-- saída de cada resposta registrada em ia_uso). NULL = sem limite.
--
-- tokens_pacotes: pacotes à venda, cadastrados pela administração. O preço
-- vai para a Stripe no checkout (price_data), sem preço fixo cadastrado lá.
--
-- tokens_compras: cada pedido de compra. `origem` identifica se a compra
-- veio de plano ou de pacote de tokens; hoje só pacotes geram linhas aqui, e
-- as compras de plano aparecem nas faturas com a origem 'plano'. O id da
-- sessão de checkout é único e a compra só é creditada uma vez.
--
-- tokens_saldos: tokens comprados que ainda não foram usados (um por conta).
-- tokens_movimentos: extrato de créditos e débitos do saldo comprado
-- (compra, consumo além do limite do plano, ajuste da administração).
--
-- Só números: nenhum conteúdo de conversa. Some com a conta (CASCADE).
-- Aditiva e idempotente.

SET @tem_tokens_mensais = (
  SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE()
    AND table_name = 'subscription_plans' AND column_name = 'tokens_mensais'
);
SET @adicionar_tokens_mensais = IF(@tem_tokens_mensais = 0,
  'ALTER TABLE subscription_plans ADD COLUMN tokens_mensais BIGINT UNSIGNED NULL', 'SELECT 1');
PREPARE adicionar_tokens_mensais_stmt FROM @adicionar_tokens_mensais;
EXECUTE adicionar_tokens_mensais_stmt;
DEALLOCATE PREPARE adicionar_tokens_mensais_stmt;

CREATE TABLE IF NOT EXISTS tokens_pacotes (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
  nome VARCHAR(80) NOT NULL,
  tokens BIGINT UNSIGNED NOT NULL,
  preco_centavos INT UNSIGNED NOT NULL,
  moeda CHAR(3) NOT NULL DEFAULT 'BRL',
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  ordem INT NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  CONSTRAINT chk_tokens_pacotes_valores CHECK (
    tokens > 0 AND preco_centavos > 0
  )
);

CREATE TABLE IF NOT EXISTS tokens_compras (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  origem ENUM('plano', 'tokens') NOT NULL DEFAULT 'tokens',
  pacote_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NULL,
  pacote_nome VARCHAR(80) NOT NULL,
  tokens BIGINT UNSIGNED NOT NULL,
  valor_centavos INT UNSIGNED NOT NULL,
  moeda CHAR(3) NOT NULL,
  ambiente ENUM('test', 'live') NOT NULL,
  checkout_session_id VARCHAR(255) NULL,
  -- Fatura que a Stripe gera para a compra (invoice_creation): liga a compra
  -- ao faturamento, onde ela aparece com a origem 'tokens'.
  fatura_externa VARCHAR(255) NULL,
  status ENUM('pendente', 'paga', 'expirada') NOT NULL DEFAULT 'pendente',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  paga_em DATETIME(3) NULL,
  UNIQUE KEY uq_tokens_compras_checkout (checkout_session_id),
  KEY idx_tokens_compras_conta (user_id, created_at),
  KEY idx_tokens_compras_fatura (fatura_externa),
  KEY idx_tokens_compras_status_data (status, paga_em),
  CONSTRAINT fk_tokens_compras_conta FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_tokens_compras_pacote FOREIGN KEY (pacote_id)
    REFERENCES tokens_pacotes (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS tokens_saldos (
  user_id CHAR(36) NOT NULL PRIMARY KEY,
  saldo BIGINT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  CONSTRAINT fk_tokens_saldos_conta FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tokens_movimentos (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  tipo ENUM('compra', 'consumo', 'ajuste') NOT NULL,
  origem ENUM('plano', 'tokens', 'administracao') NOT NULL,
  -- Positivo credita, negativo debita o saldo comprado.
  tokens BIGINT NOT NULL,
  compra_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NULL,
  motivo VARCHAR(200) NULL,
  autor_id CHAR(36) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY idx_tokens_movimentos_conta (user_id, created_at),
  KEY idx_tokens_movimentos_tipo_data (tipo, created_at),
  CONSTRAINT fk_tokens_movimentos_conta FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_tokens_movimentos_compra FOREIGN KEY (compra_id)
    REFERENCES tokens_compras (id) ON DELETE SET NULL
);
