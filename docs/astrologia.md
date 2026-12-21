# Mapa védico e dia védico

Cálculos em `src/lib/astrology/`, feitos no servidor com o [astronomy-engine](https://github.com/cosinekitty/astronomy) (posições VSOP87/ELP). Nenhum dado de nascimento vai para serviço externo.

## Local, data e hora

- **Cidades:** base local `data/geo/cidades.json.gz` (GeoNames, CC BY 4.0; ver [`data/geo/LEIA-ME.md`](../data/geo/LEIA-ME.md)). A pessoa escolhe a cidade na lista (onboarding e perfil); o servidor grava nome, coordenadas e fuso IANA juntos pela rota `PATCH /api/perfil/localizacao`. A API genérica de dados não altera essas colunas.
- **Hora local → UTC:** `tempo.ts` usa o banco de fusos do Node (ICU), inclusive horários de verão antigos (ex.: São Paulo em 1990, UTC−2). Hora inexistente (início do verão) avança o relógio; hora repetida (fim do verão) fica com a primeira ocorrência.
- **Sem hora de nascimento:** o mapa usa 12:00 local, sem Lagna nem casas; a Lua e o dasha podem variar algumas horas (o perfil avisa).

## Mapa natal (`mapa-natal.ts`)

- Zodíaco sideral com **ayanamsha Lahiri** do Swiss Ephemeris (23°51'25,5" em J2000 + precessão geral). As posições aparentes descontam também a nutação em longitude (`ayanamshaVerdadeira`), porque o sideral do Swiss parte do equinócio médio: planetas e Lagna ficam a ~1" dos softwares de Jyotish (conferido com o mapa do titular na tarefa 243).
- **Grahas:** Sol, Lua, Marte, Mercúrio, Júpiter, Vênus e Saturno (longitude eclíptica verdadeira de data), **Rahu** pelo **nodo lunar verdadeiro** (osculante: plano da órbita instantânea da Lua contra a eclíptica verdadeira de data, como o `TRUE_NODE` do Swiss Ephemeris) e **Ketu** a 180°. Velocidade em graus por dia pela diferença em ±12 h; retrógrado = velocidade negativa (o nodo verdadeiro às vezes fica direto).
- **Lagna:** ascendente pelo tempo sideral aparente de Greenwich e obliquidade verdadeira; casas por **signo inteiro** a partir do Lagna.
- **Vimshottari Dasha** (`vimshottari.ts`): saldo do nascimento pela parte percorrida da Lua no nakshatra natal, ano de 365,25 dias, Mahadasha e Antardasha vigentes e a próxima Antardasha. Os níveis seguintes (Pratyantardasha, Sookshma e Prana) saem de `dasha-niveis.ts`, sem efemérides, para a tela abrir sob demanda.

## Painel védico (`painel-vedico.ts`)

Montado a partir do mapa natal e devolvido em `painel` pela rota `GET /api/astrologia/mapa`:

- **Graus** com minutos e segundos, nakshatra, pada, casa e **velocidade** (°/dia) de cada graha.
- **Dignidade** (`dignidade.ts`, BPHS cap. 3) pela precedência exaltado, debilitado, moolatrikona, signo próprio e, nos demais casos, a **relação composta** (natural + temporária, Panchadha Maitri) com o regente do signo. Na Lua (Touro) e em Mercúrio (Virgem), a exaltação vale só antes da faixa de moolatrikona (Mercúrio: exaltado até 15°, moolatrikona de 15° a 20°, próprio de 20° a 30°). A coluna **No signo** (`SIGLA_NO_SIGNO`) segue os softwares: OWN no próprio signo e, nos demais, GFR, FRN, NTL, ENM ou GEN; exaltação e queda aparecem à parte, como força. Rahu e Ketu ficam sem dignidade (as fontes divergem).
- **Chara Karakas** (`karakas.ts`, Jaimini, esquema de 7): do maior ao menor grau no signo, Atmakaraka a Darakaraka.
- **Shodashavarga** (`vargas.ts`, BPHS cap. 6): D1, D2, D3, D4, D7, D9, D10, D12, D16, D20, D24, D27, D30, D40, D45 e D60, com casas contadas do Lagna de cada varga e vargottama. O D9 e o D10 são conferidos contra as regras de `inovacoes/numerica.ts`.
- **Urano, Netuno e Plutão** como referência, fora de dignidade, karakas e dasha.
- **Vimshottari inteiro** (9 Mahadashas com as 9 Antardashas cada). Sem hora de nascimento, não há Lagna nem dasha.

- **Cartas do norte e do sul da Índia** (`carta-vedica.ts`, tarefa 243): a aba Vargas desenha cada varga nos dois estilos tradicionais e a pessoa escolhe (a escolha fica no aparelho, em `localStorage`). No norte, as casas são fixas (a casa 1 é o losango de cima, em sentido anti-horário) e cada casa traz o número do signo; no sul, os signos são fixos e o ascendente aparece como "Asc". Os astros vêm empilhados na ordem tradicional e, no D1, com o grau inteiro no signo. Sem hora de nascimento não há casas, e a carta cai para o estilo do sul. O teste confere que signos, casas e o eixo Rahu–Ketu (sempre opostos) são os mesmos do motor.

## Dia védico (`panchang.ts`, `dia-pessoal.ts`)

No lugar onde a pessoa mora (sem moradia, no de nascimento):

- **Nascer e pôr do sol** (borda superior do disco com refração padrão).
- **Panchang** no nascer do sol: vara, tithi e paksha, nakshatra, yoga e karana, cada um com o horário em que termina.
- **Períodos:** Brahma Muhurta, Abhijit Muhurta (não vale às quartas), Rahu Kalam, Yamaganda e Gulika Kalam (oitavos do dia pelas tabelas tradicionais) e Choghadiya do dia e da noite.
- **Pessoal** (com mapa natal): Tara Bala (nakshatra do dia contado do natal, inclusive a troca de nakshatra durante o dia), Chandra Bala e Chandrashtama (Lua do dia na 8ª casa da Lua natal).

## Meu céu avançado (`/inovacoes`, tarefa 273)

Seis cálculos com nome simples e o termo técnico como apoio: Datas marcantes (trânsitos exatos), Amor e maturidade (Navamsa D9), Trabalho e carreira (Dashamsa D10), Lugares do mundo (astrocartografia), Seus recomeços (retornos solar e lunar) e Eclipses. As frases saem de `inovacoes/linguagem.ts`, sempre sobre o que o motor calculou. Em Lugares, só conta a linha que passa a até 800 km da cidade. A rota aceita `cidade` (id da base) e, sem ela, usa a do perfil.

## Cruzamento com um parente (`lib/parentesco`, tarefa 257)

No detalhe de cada vínculo do Parentesco, o titular pode informar nome completo, data, hora e cidade de nascimento de um parente, todos opcionais. Com a data, `leitura-do-parente.ts` calcula o mapa natal do parente no servidor (sem a cidade, a hora não tem fuso e o mapa sai com a hora desconhecida). Esse mapa nunca vai para a tela nem para o banco.

`cruzamento.ts` faz a sinastria: compara Sol, Lua, Mercúrio, Vênus, Marte, Júpiter, Saturno e Ascendente dos dois mapas nas longitudes tropicais (sideral + ayanamsha de cada nascimento). Procura conjunção, oposição, quadratura, trígono e sextil, e agrupa os contatos em cinco temas de convivência: carinho, raiva, cobrança, conversa e espaço para ser quem é. A Lua e o Ascendente ficam de fora quando a hora não é conhecida. A tela mostra até três temas de conflito e até dois de força, em linguagem simples, com o olhar de Freud, o de Jung e passos práticos. Não mostra graus, signos nem nomes de aspectos. Os textos são originais e não usam modelo de IA.

Os dados do parente ficam na tabela `parentes_do_titular` (migration 088), inteiros cifrados com AES-256-GCM (`lib/security/cifra.ts`). A finalidade da cifra inclui o titular e o vínculo, então a chave é por titular e um valor copiado para outra conta ou outro vínculo não abre. Só a rota `/api/parentesco/[vinculo]` (GET, PUT, DELETE, pela sessão do próprio titular) e a exportação LGPD do próprio titular abrem os dados. A tabela não está na lista da API genérica de dados nem em nenhuma rota administrativa. Limite técnico: quem controla o servidor e o `AUTH_SECRET` consegue derivar a chave. A proteção vale contra o acesso pelo app, pelo painel administrativo e por quem só tem o banco.

## Validação

Os testes `sideral.test.ts`, `tempo-e-dia.test.ts`, `engine.test.ts` e `painel-vedico.test.ts` comparam com o **Swiss Ephemeris 2.10.03** (pyswisseph, `SIDM_LAHIRI`), fonte independente:

| Item                                             | Tolerância usada nos testes                                |
| ------------------------------------------------ | ---------------------------------------------------------- |
| Ayanamsha                                        | 0,01°                                                      |
| Longitudes dos grahas e de Rahu verdadeiro       | 0,02°                                                      |
| Velocidade (graus por dia)                       | 0,01°/dia                                                  |
| Lagna                                            | 0,05°                                                      |
| Nascer e pôr do sol (São Paulo e Nova Délhi)     | 2 minutos                                                  |
| Tithi, nakshatra, yoga e karana no nascer do sol | idênticos                                                  |
| Datas do Vimshottari                             | 2 dias (0,008° de diferença na Lua desloca cerca de 1 dia) |

## Rotas

- `GET /api/geo/cidades?q=` · busca de cidades (sessão).
- `PATCH /api/perfil/localizacao` · `{ tipo: 'nascimento' | 'moradia', cidadeId | null }`.
- `GET /api/astrologia/mapa` · mapa natal, dasha, painel védico completo e o que falta no perfil.
- `GET /api/astrologia/dia?data=AAAA-MM-DD` · dia védico (padrão: hoje no fuso do lugar).
- `GET /api/astrologia/painel` · composição privada dos motores existentes para o painel celestial: mapa natal, leitura e sete datas consecutivas a partir de hoje no fuso do perfil. Exige sessão e recurso `vedic_insights`; resposta `private, no-store`, sem aceitar ID de outra pessoa. Datas futuras usam meio-dia local para a referência dos períodos; o dia védico conserva seu cálculo próprio. Perfil incompleto retorna os campos faltantes, sem leitura inventada; indisponibilidade polar é explicitada por dia. O card “Seu signo” representa o Sol natal sideral Lahiri, não o signo tropical de jornais.

## Alma Gêmea guardada (`lib/conexoes`, tarefa 285)

Cada comparação fica em `almas_gemeas_do_titular` (migration 096), cifrada com AES-256-GCM e chave amarrada ao titular e à comparação; a leitura é recalculada ao abrir. `GET /api/conexoes` lista, `POST` cria ou altera (com `id`), `GET` e `DELETE /api/conexoes/[id]` reabrem e apagam, sempre da própria sessão. Até 30 pessoas por conta. Nenhuma rota administrativa lê a tabela; só a exportação da própria pessoa traz os dados.

## Leitura de hoje e sequência de dias (tarefas 258 e 259)

`lib/painel/leitura-de-hoje.ts` monta Dicas, Possíveis conflitos, O que fazer e O que evitar a cada `GET /api/astrologia/painel`, com a hora de agora e fora do cálculo guardado em `astrological_daily_panels`; de amanhã sai só uma frase. Ao mostrar a leitura, o painel chama `POST /api/astrologia/painel/presenca`, que grava uma linha por pessoa e por dia em `dias_com_a_lyra` (migration 097), com a data do servidor no fuso do perfil. `lib/presenca/sequencia.ts` calcula a sequência: um dia sem abrir vira pausa e não quebra a conta, uma vez a cada 7 dias; dois dias seguidos sem abrir recomeçam. As datas entram na exportação da própria pessoa.

**Para você, hoje (tarefa 311).** Acima dos quatro blocos, até três frases explicam o dia pelo mapa da própria pessoa: a área da vida por onde a Lua passa, contada do ascendente (casa inteira); os planetas de nascimento que estão no signo da Lua de hoje, ou a volta da Lua ao signo natal; e o tom do dia junto da Lua de nascimento. Sem mapa natal o bloco não aparece. O teste compara dois mapas no mesmo céu e exige textos diferentes em todos os dias, em linguagem simples.

## Os quatro mapas da pessoa no cartão do Painel (tarefa 306)

`components/dashboard/MapasDaPessoa.tsx` desenha, em cada aba do cartão, o mapa calculado da própria pessoa no lugar da ilustração:

- **Védico:** roda sideral com o signo do ascendente no alto e os signos no sentido anti-horário (tarefa 307): ascendente (L), nove grahas e os três planetas externos, cada um com o grau no signo e ℞ quando retrógrado. Rahu e Ketu usam o nodo lunar **verdadeiro**. Sem a hora, Áries fica no alto e não há marca de ascendente. A geometria está em `lib/astrology/roda-vedica.ts`; as cartas do norte e do sul continuam no mapa completo.
- **Lyra DM Samādhi:** astros nas posições siderais, a Roda de Cura com a contagem de cada elemento e os centros de energia acesos. Os dados vêm em `leitura.samadhi.elementos` e `leitura.samadhi.centros`, os mesmos do texto.
- **Quântico:** astros do nascimento em volta e três respostas do momento (energia, pressão e tempo). O número do centro é o **teto** do Score de Ação, o de uma ação totalmente alinhada (`tetoDoMomento`, em `lib/lyra/score-de-acao.ts`). As respostas ficam só na tela: não são gravadas nem enviadas. Desenho Humano e Arkático aparecem como não calculados.
- **Ocidental:** a roda tropical em miniatura; só com a data, o signo do Sol.

Ao lado do desenho fica um resumo de duas ou três frases, as primeiras da própria leitura (`leitura-do-cartao.ts`, tarefa 252). "Saber mais" abre o mapa completo da aba, o mesmo destino do menu Mapas.

A legenda diz quando a hora é estimada ou falta. Sem data de nascimento, continua a ilustração com o convite para completar o perfil. O formato do Samādhi mudou o painel guardado para a versão 5, e os planetas externos, para a 6, que refaz as leituras antigas sozinha.

**Página de cada mapa (tarefa 309).** O menu "Mapas" (no alto e no menu do celular) e o "Saber mais" do cartão abrem a página própria do mapa: `/mapas/vedico`, `/mapas/samadhi`, `/mapas/quantico` e `/mapas/ocidental` (`app/mapas/[tipo]`, `components/mapas/PaginaDoMapa.tsx`). Cada página mostra só aquele mapa: o desenho da pessoa, o resumo e o mapa completo para explorar (no Samādhi e no Quântico, só a leitura deles, sem o astrolábio védico). Os outros mapas ficam a um toque, no alto. A página segue o recurso `vedic_insights` do plano; um endereço desconhecido dá 404. O atalho antigo `/?mapa=…` continua abrindo o painel.

**Dicas ao passar o mouse (tarefa 310).** Nas quatro rodas, passar o mouse ou tocar num planeta, signo ou casa mostra o nome e uma frase curta. No védico, o signo traz também a casa inteira contada do ascendente; no ocidental, as casas ficam entre as cúspides. Os textos saem do conhecimento curado (`lib/astrology/dicas-da-roda.ts`) e o balão é `components/dashboard/DicaDaRoda.tsx`. O rótulo acessível de cada roda continua listando todas as posições.

## Lua da semana e Linha temporal (tarefas 260 e 304)

`lib/painel/lua-da-semana.ts` monta a semana de domingo a sábado no fuso do perfil, com os dias que já vêm em `astrological_daily_panels` (desde a versão 4 do painel: dias anteriores da semana, dia lunar e hemisfério). O passado e o dia de hoje abrem a leitura; do futuro, a Lua da semana leva só a data e a fase. O desenho da Lua segue o dia lunar e inverte o lado iluminado no hemisfério sul. A Linha temporal, no cartão de baixo, mostra hoje e os seis dias seguintes (`dias` em `GET /api/astrologia/painel`): cada data abre a leitura do dia.

## Carta do dia (`lib/cartas`, tarefa 261)

Baralho próprio de 27 cartas, sem sorteio: a contagem da Lua do dia (ao nascer do sol) a partir da estrela de nascimento escolhe a carta, que vale o dia inteiro. `GET /api/cartas` traz a carta de hoje e a coleção; `POST` guarda a carta de hoje, sempre a que o servidor calculou; `DELETE /api/cartas/[carta]` retira. A coleção fica em `cartas_guardadas` (migration 098), só da própria sessão, e entra na exportação da pessoa. Sem mapa pessoal, não há carta.

## Pergunta da noite e leitura da manhã (`lib/pergunta-da-noite`, tarefa 262)

Das 18h às 4h, no fuso do perfil, o Painel faz uma pergunta curta; das 4h às 18h devolve a leitura que liga a resposta ao céu do dia. `GET`, `PUT` e `DELETE /api/pergunta-da-noite` valem só para a própria sessão, e só a noite de agora aceita resposta. Pergunta e resposta ficam em `perguntas_da_noite` (migration 099), cifradas com AES-256-GCM e chave amarrada ao titular e à noite. A leitura é montada por regras no servidor: o relato não vai a nenhum modelo de IA. Se o texto indicar risco à vida, aparece na hora só o apoio (CVV 188), sem leitura astrológica. Nenhuma rota administrativa lê a tabela; a pessoa revê e apaga as noites anteriores, e elas entram na exportação dela.

## Aviso diário opcional (`lib/aviso-diario`, tarefa 263)

Desligado por padrão. No sino do cabeçalho, ao lado do botão do tema (tarefa 315), a pessoa liga o aviso e escolhe a hora, no fuso do perfil. O servidor confere a cada minuto quem deve ser avisado (`rotina.ts`, iniciada em `src/instrumentation.ts`) e reserva o dia no banco antes de enviar: um aviso por dia, mesmo com várias instâncias, sem nova tentativa se falhar ou se a pessoa não abrir. Com mais de duas horas de atraso, o aviso do dia não sai.

O envio usa o push do navegador e chega com o app fechado. O pedido vai **sem conteúdo**, assinado com VAPID; o service worker `public/aviso-sw.js` busca o texto em `GET /api/aviso-diario/mensagem` com a sessão da própria pessoa. O texto fala só da Lua e do tema do dia. Sem sessão ou sem rede, aparece uma frase geral. O servidor só envia a endereços do Google, Mozilla, Microsoft e Apple.

A migration 100 cria `avisos_diarios` (preferência), `avisos_aparelhos` (endereços cifrados, apagados ao desligar) e `chaves_do_servidor` (chave VAPID cifrada, criada no primeiro uso). Fora de `localhost`, o navegador exige HTTPS. No iPhone, a iLyra precisa estar na Tela de Início. O recurso não depende do grupo "Lembretes, notificações e descanso".

## Limites conhecidos

- Locais com dia ou noite polar não têm nascer/pôr do sol: a rota do dia responde 422.
- A base tem cidades com mais de 5.000 habitantes no mundo e, no Brasil, também as com mais de 1.000 e as sedes de município; fora disso, a pessoa escolhe a cidade maior mais próxima. Nomes de cidades fora do Brasil aparecem como no GeoNames (ex.: "Lisbon"), mas a busca aceita o nome em português ("Lisboa").
