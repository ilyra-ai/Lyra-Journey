-- Tarefa 265: as perguntas prontas do começo da conversa passam a ser sobre
-- parentesco. São vinte, em rodízio de quatro por dia.
--
-- Troca apenas a lista que ainda está exatamente com o valor padrão antigo, no
-- publicado e no rascunho da página "app" do construtor. Lista personalizada
-- pelo administrador não é tocada. Rodar de novo não muda nada, porque o valor
-- antigo já não existe. O publicado anterior continua no histórico
-- (site_page_config_versoes); para voltar, use "Reverter" no Estúdio de
-- publicação.

SET @perguntas_antigas = CAST('["Como vai ser o meu dia?", "Como posso dormir melhor hoje?", "Me mostra um resumo do meu ritmo recente.", "O que o céu de hoje diz para mim?"]' AS JSON);
SET @perguntas_novas = '[
  "Qual laço da família mais pede a minha atenção?",
  "O que eu carrego da minha mãe sem perceber?",
  "O que herdei do meu avô paterno além do sobrenome?",
  "Onde eu e o meu par mais nos desencontramos?",
  "Em quem da família eu mais encontro força?",
  "Que peso do meu pai talvez não seja meu?",
  "Ainda vivo à sombra do meu irmão mais velho?",
  "O que o meu filho aprende comigo sem eu dizer nada?",
  "Com quem da família uma conversa mudaria tudo?",
  "Que jeito de amar eu aprendi com a minha mãe?",
  "Que força silenciosa vem da minha avó materna?",
  "Minha sogra e eu: onde mora a faísca?",
  "Que padrão da minha família pode se repetir em mim?",
  "Meu pai e eu: o que nos aproxima de verdade?",
  "O que me une e o que me afasta do meu irmão mais novo?",
  "O que o meu sogro desperta em mim?",
  "Que laço da família me sustenta sem eu notar?",
  "O que da minha mãe eu quero fazer diferente?",
  "Que papel um tio materno tem na minha história?",
  "O que de mim pode continuar nos meus netos?"
]';

UPDATE site_page_configs
   SET published_config = JSON_SET(published_config, '$.chat.quickReplies', CAST(@perguntas_novas AS JSON))
 WHERE page_key = 'app'
   AND JSON_EXTRACT(published_config, '$.chat.quickReplies') = CAST(@perguntas_antigas AS JSON);

UPDATE site_page_configs
   SET draft_config = JSON_SET(draft_config, '$.chat.quickReplies', CAST(@perguntas_novas AS JSON))
 WHERE page_key = 'app'
   AND JSON_EXTRACT(draft_config, '$.chat.quickReplies') = CAST(@perguntas_antigas AS JSON);

INSERT INTO site_page_config_versoes
  (id, page_key, versao, config, origem, nota, publicado_por, publicado_em)
SELECT UUID(), c.page_key, ultima.versao + 1, c.published_config, 'migracao',
       'Tarefa 265: perguntas prontas do chat sobre parentesco', NULL,
       CURRENT_TIMESTAMP(3)
  FROM site_page_configs c
  JOIN site_page_config_versoes ultima
    ON ultima.page_key = c.page_key
   AND ultima.versao = (
     SELECT MAX(v.versao) FROM site_page_config_versoes v
      WHERE v.page_key = c.page_key
   )
 WHERE c.page_key = 'app'
   AND ultima.config <> c.published_config;
