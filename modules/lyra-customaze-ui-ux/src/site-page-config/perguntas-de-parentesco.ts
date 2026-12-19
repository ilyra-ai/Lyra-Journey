/**
 * Perguntas prontas do começo da conversa (tarefa 265), todas sobre
 * parentesco. Cada linha de quatro é um dia: uma sobre a família inteira, uma
 * sobre os pais, uma sobre as raízes e uma sobre a casa da pessoa.
 *
 * Regras do texto: pergunta em primeira pessoa, específica e curta; não
 * afirma um fato sobre a família, não assusta e não promete previsão. Toda
 * pergunta daqui tem resposta no motor da Lyra, pela leitura dos vínculos no
 * mapa (`src/lib/lyra/perguntas-dos-vinculos.ts`); o teste confere uma a uma.
 */
export const PERGUNTAS_DE_PARENTESCO: readonly string[] = [
  'Qual laço da família mais pede a minha atenção?',
  'O que eu carrego da minha mãe sem perceber?',
  'O que herdei do meu avô paterno além do sobrenome?',
  'Onde eu e o meu par mais nos desencontramos?',

  'Em quem da família eu mais encontro força?',
  'Que peso do meu pai talvez não seja meu?',
  'Ainda vivo à sombra do meu irmão mais velho?',
  'O que o meu filho aprende comigo sem eu dizer nada?',

  'Com quem da família uma conversa mudaria tudo?',
  'Que jeito de amar eu aprendi com a minha mãe?',
  'Que força silenciosa vem da minha avó materna?',
  'Minha sogra e eu: onde mora a faísca?',

  'Que padrão da minha família pode se repetir em mim?',
  'Meu pai e eu: o que nos aproxima de verdade?',
  'O que me une e o que me afasta do meu irmão mais novo?',
  'O que o meu sogro desperta em mim?',

  'Que laço da família me sustenta sem eu notar?',
  'O que da minha mãe eu quero fazer diferente?',
  'Que papel um tio materno tem na minha história?',
  'O que de mim pode continuar nos meus netos?',
];
