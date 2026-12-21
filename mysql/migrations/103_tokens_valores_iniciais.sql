-- Valores iniciais dos tokens da Lyra (tarefa 389).
--
-- Base (dezembro de 2026): uma resposta do chat da Lyra usa em média cerca
-- de 4.300 tokens (quase tudo contexto de entrada) e a leitura de exames
-- cerca de 10.700. Os planos pagos já têm cota de 1.000 mensagens por mês.
--
-- Limite mensal por plano:
--   Free (sem chat): 100.000 tokens, para as leituras gratuitas.
--   Lyra Journey (R$ 9,99): 2.000.000 tokens, cerca de 460 respostas.
--   Meta (R$ 79,90): 10.000.000 tokens.
--   Administrador: sem limite.
-- Só preenche planos ainda sem limite: não desfaz o que a administração já
-- tiver definido.
--
-- Pacotes avulsos (preço por milhão cai nos pacotes maiores):
--   Lua: 500.000 tokens por R$ 4,90
--   Sol: 2.000.000 tokens por R$ 14,90
--   Estrela: 5.000.000 tokens por R$ 29,90
-- Ids fixos e INSERT IGNORE: rodar de novo não duplica.

UPDATE subscription_plans SET tokens_mensais = 100000
 WHERE plan_key = 'free' AND tokens_mensais IS NULL;
UPDATE subscription_plans SET tokens_mensais = 2000000
 WHERE plan_key = 'care' AND tokens_mensais IS NULL;
UPDATE subscription_plans SET tokens_mensais = 10000000
 WHERE plan_key = 'meta' AND tokens_mensais IS NULL;

INSERT IGNORE INTO tokens_pacotes (id, nome, tokens, preco_centavos, moeda, ativo, ordem) VALUES
  ('8f3c1a52-389a-4d10-9a01-000000000001', 'Pacote Lua', 500000, 490, 'BRL', TRUE, 1),
  ('8f3c1a52-389a-4d10-9a01-000000000002', 'Pacote Sol', 2000000, 1490, 'BRL', TRUE, 2),
  ('8f3c1a52-389a-4d10-9a01-000000000003', 'Pacote Estrela', 5000000, 2990, 'BRL', TRUE, 3);
