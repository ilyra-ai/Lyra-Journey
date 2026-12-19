-- Tarefa 276: a página Perfil deixa de mostrar a linha "Perfil" e a frase
-- "Atualize dados pessoais, nascimento, hábitos e histórico.".
--
-- Esvazia apenas os textos que ainda estão com o valor padrão, no publicado
-- e no rascunho da página "app" do construtor. Texto personalizado pelo
-- administrador não é tocado, e rodar de novo não muda nada. O publicado
-- anterior continua no histórico (site_page_config_versoes).

UPDATE site_page_configs
   SET published_config = JSON_SET(published_config, '$.profile.pageEyebrow', '')
 WHERE page_key = 'app'
   AND JSON_UNQUOTE(JSON_EXTRACT(published_config, '$.profile.pageEyebrow')) = 'Perfil';

UPDATE site_page_configs
   SET published_config = JSON_SET(published_config, '$.profile.pageDescription', '')
 WHERE page_key = 'app'
   AND JSON_UNQUOTE(JSON_EXTRACT(published_config, '$.profile.pageDescription')) = 'Atualize dados pessoais, nascimento, hábitos e histórico.';

UPDATE site_page_configs
   SET draft_config = JSON_SET(draft_config, '$.profile.pageEyebrow', '')
 WHERE page_key = 'app'
   AND JSON_UNQUOTE(JSON_EXTRACT(draft_config, '$.profile.pageEyebrow')) = 'Perfil';

UPDATE site_page_configs
   SET draft_config = JSON_SET(draft_config, '$.profile.pageDescription', '')
 WHERE page_key = 'app'
   AND JSON_UNQUOTE(JSON_EXTRACT(draft_config, '$.profile.pageDescription')) = 'Atualize dados pessoais, nascimento, hábitos e histórico.';

INSERT INTO site_page_config_versoes
  (id, page_key, versao, config, origem, nota, publicado_por, publicado_em)
SELECT UUID(), c.page_key, ultima.versao + 1, c.published_config, 'migracao',
       'Tarefa 276: textos de abertura retirados do Perfil', NULL,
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
