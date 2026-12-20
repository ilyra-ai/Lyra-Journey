/**
 * Baralho da Lyra (tarefa 261): 27 cartas simbólicas com textos próprios.
 * A ordem importa: a posição é a contagem da Lua do dia a partir da estrela
 * (nakshatra) de nascimento, e cada grupo de nove segue os temas do dia de
 * `astrology/dia-pessoal`. Para trocar um texto, mantenha o `id`: é ele que
 * fica guardado na coleção das pessoas.
 */
export interface Carta {
  id: string;
  nome: string;
  tema: string;
  frase: string;
  convite: string;
  pergunta: string;
}

export const BARALHO: readonly Carta[] = [
  {
    id: 'nascente',
    nome: 'A Nascente',
    tema: 'sensibilidade',
    frase: 'Tudo o que é forte começou como um fio de água.',
    convite: 'Escute o que você sente antes de explicar.',
    pergunta: 'O que em você está pedindo para começar de novo?',
  },
  {
    id: 'semente',
    nome: 'A Semente',
    tema: 'prosperidade',
    frase: 'O que você planta em silêncio também está crescendo.',
    convite: 'Dê um passo pequeno em um plano que importa.',
    pergunta: 'Que sonho seu cabe em um gesto de hoje?',
  },
  {
    id: 'ponte',
    nome: 'A Ponte',
    tema: 'obstáculos',
    frase: 'Ninguém precisa saltar o rio quando pode atravessar.',
    convite: 'Divida a dificuldade em partes e cuide da primeira.',
    pergunta: 'Quem ou o que pode ser a sua ponte agora?',
  },
  {
    id: 'jardim',
    nome: 'O Jardim',
    tema: 'bem-estar',
    frase: 'Cuidar um pouco todo dia vale mais do que cuidar muito uma vez.',
    convite: 'Escolha um hábito simples e faça com carinho.',
    pergunta: 'Que parte da sua vida está pedindo água?',
  },
  {
    id: 'muralha',
    nome: 'A Muralha',
    tema: 'resistências',
    frase: 'Nem toda parede é fim: algumas só mostram que o caminho é outro.',
    convite: 'Antes de insistir, procure a porta.',
    pergunta: 'Você está defendendo algo ou se escondendo?',
  },
  {
    id: 'oficina',
    nome: 'A Oficina',
    tema: 'realização',
    frase: 'A obra aparece para quem volta à bancada.',
    convite: 'Termine uma coisa antes de abrir a próxima.',
    pergunta: 'O que falta pouco para ficar pronto?',
  },
  {
    id: 'lanterna',
    nome: 'A Lanterna',
    tema: 'desgaste',
    frase: 'Luz pequena também mostra o próximo passo.',
    convite: 'Faça só o necessário e guarde o resto de você.',
    pergunta: 'O que pode esperar até amanhã?',
  },
  {
    id: 'mesa-posta',
    nome: 'A Mesa Posta',
    tema: 'amizade',
    frase: 'Há conversas que alimentam.',
    convite: 'Convide alguém para um momento simples.',
    pergunta: 'Com quem você quer dividir este dia?',
  },
  {
    id: 'estrela-guia',
    nome: 'A Estrela-Guia',
    tema: 'grande apoio',
    frase: 'Quem sabe a direção caminha com menos pressa.',
    convite: 'Peça o que você precisa, com clareza.',
    pergunta: 'Para onde você iria se confiasse mais?',
  },
  {
    id: 'espelho',
    nome: 'O Espelho',
    tema: 'sensibilidade',
    frase: 'O que nos toca no outro costuma falar de nós.',
    convite: 'Olhe para uma emoção sem tentar consertá-la.',
    pergunta: 'O que esta pessoa ou situação mostra de você?',
  },
  {
    id: 'colheita',
    nome: 'A Colheita',
    tema: 'prosperidade',
    frase: 'Reconhecer o que já veio abre espaço para o que vem.',
    convite: 'Celebre um resultado, mesmo pequeno.',
    pergunta: 'O que você conquistou e ainda não agradeceu?',
  },
  {
    id: 'labirinto',
    nome: 'O Labirinto',
    tema: 'obstáculos',
    frase: 'Voltar um passo também é avançar.',
    convite: 'Confira os detalhes antes de seguir.',
    pergunta: 'Que caminho você repete sem perceber?',
  },
  {
    id: 'mao-que-cuida',
    nome: 'A Mão que Cuida',
    tema: 'bem-estar',
    frase: 'Quem cuida também precisa de colo.',
    convite: 'Ofereça a você o mesmo cuidado que dá aos outros.',
    pergunta: 'De que jeito você gosta de receber cuidado?',
  },
  {
    id: 'sombra',
    nome: 'A Sombra',
    tema: 'resistências',
    frase: 'O que você evita olhar também tem algo a dizer.',
    convite: 'Dê nome ao que incomoda, sem se julgar.',
    pergunta: 'Que parte sua você costuma esconder?',
  },
  {
    id: 'montanha',
    nome: 'A Montanha',
    tema: 'realização',
    frase: 'O topo se alcança no ritmo de quem respira.',
    convite: 'Mantenha o passo e respeite as pausas.',
    pergunta: 'Qual é o próximo trecho da sua subida?',
  },
  {
    id: 'eremita',
    nome: 'O Silêncio do Eremita',
    tema: 'desgaste',
    frase: 'Recolher-se não é desistir: é escutar melhor.',
    convite: 'Reserve alguns minutos sem telas e sem respostas.',
    pergunta: 'O que você só ouve quando tudo se cala?',
  },
  {
    id: 'mensagem',
    nome: 'A Mensagem',
    tema: 'amizade',
    frase: 'Uma palavra gentil pode mudar o dia de alguém.',
    convite: 'Escreva para quem você tem lembrado.',
    pergunta: 'Que conversa boa está esperando por você?',
  },
  {
    id: 'vento-a-favor',
    nome: 'O Vento a Favor',
    tema: 'grande apoio',
    frase: 'Quando o vento ajuda, é hora de abrir as velas.',
    convite: 'Use o bom momento para o que mais importa.',
    pergunta: 'O que você faria hoje se tudo conspirasse a favor?',
  },
  {
    id: 'crianca-interior',
    nome: 'A Criança Interior',
    tema: 'sensibilidade',
    frase: 'Dentro de você alguém ainda se encanta.',
    convite: 'Faça algo só porque é gostoso.',
    pergunta: 'Do que você brincava quando o tempo não existia?',
  },
  {
    id: 'celeiro',
    nome: 'O Celeiro',
    tema: 'prosperidade',
    frase: 'Abundância também é saber guardar.',
    convite: 'Organize um recurso seu: dinheiro, tempo ou energia.',
    pergunta: 'O que você já tem e esquece de contar?',
  },
  {
    id: 'portal',
    nome: 'O Portal',
    tema: 'obstáculos',
    frase: 'Todo começo pede que algo fique do lado de fora.',
    convite: 'Solte um peso antes de atravessar.',
    pergunta: 'O que não precisa ir com você?',
  },
  {
    id: 'lareira',
    nome: 'A Lareira',
    tema: 'bem-estar',
    frase: 'Lar é onde você pode baixar a guarda.',
    convite: 'Deixe um canto da casa mais acolhedor.',
    pergunta: 'Onde você se sente em paz?',
  },
  {
    id: 'escudo',
    nome: 'O Escudo',
    tema: 'resistências',
    frase: 'Dizer não ao que machuca é dizer sim a você.',
    convite: 'Coloque um limite com calma e firmeza.',
    pergunta: 'Que limite seu precisa ser lembrado?',
  },
  {
    id: 'coroa',
    nome: 'A Coroa',
    tema: 'realização',
    frase: 'Autoridade de verdade começa em governar o próprio dia.',
    convite: 'Decida sem pedir licença aquilo que é só seu.',
    pergunta: 'Onde você já pode confiar na sua voz?',
  },
  {
    id: 'inverno',
    nome: 'O Inverno',
    tema: 'desgaste',
    frase: 'A árvore sem folhas não parou de viver.',
    convite: 'Diminua o ritmo sem culpa.',
    pergunta: 'O que em você está descansando para voltar?',
  },
  {
    id: 'roda',
    nome: 'A Roda',
    tema: 'amizade',
    frase: 'Em uma roda, ninguém está na frente de ninguém.',
    convite: 'Participe, escute e deixe que ajudem você.',
    pergunta: 'De que grupo você quer fazer parte?',
  },
  {
    id: 'sol-interior',
    nome: 'O Sol Interior',
    tema: 'grande apoio',
    frase: 'O seu brilho não tira a luz de ninguém.',
    convite: 'Mostre um talento seu sem se diminuir.',
    pergunta: 'O que fica mais claro quando você é você?',
  },
];

const POR_ID = new Map(BARALHO.map((carta) => [carta.id, carta]));

export function cartaPorId(id: string) {
  return POR_ID.get(id) ?? null;
}
