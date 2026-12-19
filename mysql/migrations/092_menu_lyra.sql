-- Tarefa 274: o item "Lyra AI" do menu passa a se chamar "Lyra".
--
-- Troca apenas o nome que ainda está com o valor padrão, no publicado e no
-- rascunho da página "app" do construtor. Nome personalizado pelo
-- administrador não é tocado, e rodar de novo não muda nada. O publicado
-- anterior continua no histórico (site_page_config_versoes).

UPDATE site_page_configs
   SET published_config = JSON_SET(published_config, '$.header.assistantLabel', 'Lyra')
 WHERE page_key = 'app'
   AND JSON_UNQUOTE(JSON_EXTRACT(published_config, '$.header.assistantLabel')) = 'Lyra AI';

UPDATE site_page_configs
   SET published_config = JSON_SET(
         published_config,
         JSON_UNQUOTE(JSON_SEARCH(published_config, 'one', 'Lyra AI', NULL, '$.sidebar.items[*].label')),
         'Lyra')
 WHERE page_key = 'app'
   AND JSON_SEARCH(published_config, 'one', 'Lyra AI', NULL, '$.sidebar.items[*].label') IS NOT NULL;

UPDATE site_page_configs
   SET draft_config = JSON_SET(draft_config, '$.header.assistantLabel', 'Lyra')
 WHERE page_key = 'app'
   AND JSON_UNQUOTE(JSON_EXTRACT(draft_config, '$.header.assistantLabel')) = 'Lyra AI';

UPDATE site_page_configs
   SET draft_config = JSON_SET(
         draft_config,
         JSON_UNQUOTE(JSON_SEARCH(draft_config, 'one', 'Lyra AI', NULL, '$.sidebar.items[*].label')),
         'Lyra')
 WHERE page_key = 'app'
   AND JSON_SEARCH(draft_config, 'one', 'Lyra AI', NULL, '$.sidebar.items[*].label') IS NOT NULL;

INSERT INTO site_page_config_versoes
  (id, page_key, versao, config, origem, nota, publicado_por, publicado_em)
SELECT UUID(), c.page_key, ultima.versao + 1, c.published_config, 'migracao',
       'Tarefa 274: menu "Lyra AI" renomeado para "Lyra"', NULL,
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
