-- Tarefa 237: o campo de mensagem do chat passa a ser uma pílula única, e o
-- texto de exemplo padrão passa de "Escreva ou fale com a Lyra..." para
-- "Pergunte à Lyra", curto o bastante para caber numa linha no celular.
--
-- Troca apenas o texto que ainda está exatamente com o valor padrão antigo,
-- no publicado e no rascunho da página "app" do construtor. Texto
-- personalizado pelo administrador não é tocado. Rodar de novo não muda
-- nada, porque o valor antigo já não existe.
--
-- O publicado anterior continua no histórico (site_page_config_versoes,
-- tarefa 184). Quando o publicado muda aqui, entra uma versão nova com
-- origem 'migracao'; para voltar, use "Reverter" no Estúdio de publicação.

UPDATE site_page_configs
   SET published_config = JSON_SET(published_config, '$.chat.inputPlaceholder', 'Pergunte à Lyra')
 WHERE page_key = 'app'
   AND JSON_UNQUOTE(JSON_EXTRACT(published_config, '$.chat.inputPlaceholder')) = 'Escreva ou fale com a Lyra...';

UPDATE site_page_configs
   SET draft_config = JSON_SET(draft_config, '$.chat.inputPlaceholder', 'Pergunte à Lyra')
 WHERE page_key = 'app'
   AND JSON_UNQUOTE(JSON_EXTRACT(draft_config, '$.chat.inputPlaceholder')) = 'Escreva ou fale com a Lyra...';

INSERT INTO site_page_config_versoes
  (id, page_key, versao, config, origem, nota, publicado_por, publicado_em)
SELECT UUID(), c.page_key, ultima.versao + 1, c.published_config, 'migracao',
       'Tarefa 237: texto de exemplo do campo do chat trocado para "Pergunte à Lyra"', NULL,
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
