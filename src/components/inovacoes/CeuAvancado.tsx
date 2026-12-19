'use client';

import Image, { type StaticImageData } from 'next/image';
import { useEffect, useState } from 'react';

import ceu from '@/assets/celestial/ceu-vedico-transparente.png';
import esfera from '@/assets/celestial/esfera-quantum-transparente.png';
import lua from '@/assets/celestial/lua-transparente.png';
import amizade from '@/assets/celestial/temas/amizade.png';
import apoio from '@/assets/celestial/temas/grande-apoio.png';
import realizacao from '@/assets/celestial/temas/realizacao.png';
import {
  SeletorDeCidade,
  type CidadeEscolhida,
} from '@/components/geo/SeletorDeCidade';
import { PageIntro } from '@/components/layout/PageIntro';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

import styles from './Inovacoes.module.css';
import { Resultados } from './Resultados';
import type { Resultado, Tipo } from './tipos';

interface Recurso {
  id: Tipo;
  nome: string;
  tecnico: string;
  arte: StaticImageData;
  /** Para que serve. */
  serve: string;
  /** O que é o termo técnico. */
  oQueE: string;
}

const RECURSOS: Recurso[] = [
  {
    id: 'transitos',
    nome: 'Datas marcantes',
    tecnico: 'Trânsitos exatos',
    arte: ceu,
    serve:
      'Mostra os dias em que o céu mexe com você e o que esperar de cada um. Use para escolher quando agir e quando ir com calma.',
    oQueE:
      'Trânsito é quando um planeta, hoje, se alinha com um ponto do seu mapa de nascimento.',
  },
  {
    id: 'd9',
    nome: 'Amor e maturidade',
    tecnico: 'Navamsa D9',
    arte: amizade,
    serve:
      'Mostra quem você se torna com o tempo e como vive as relações mais sérias.',
    oQueE:
      'Navamsa é um mapa dentro do seu mapa: a tradição védica divide cada signo em 9 partes.',
  },
  {
    id: 'd10',
    nome: 'Trabalho e carreira',
    tecnico: 'Dashamsa D10',
    arte: realizacao,
    serve:
      'Mostra o seu jeito de trabalhar e onde você tende a ser reconhecido.',
    oQueE:
      'Dashamsa é outro mapa dentro do seu mapa: a tradição védica divide cada signo em 10 partes.',
  },
  {
    id: 'astrocartografia',
    nome: 'Lugares do mundo',
    tecnico: 'Astrocartografia',
    arte: esfera,
    serve:
      'Mostra o que cada cidade desperta em você. Use antes de viajar ou de mudar de casa.',
    oQueE:
      'Astrocartografia desenha o seu mapa de nascimento sobre o mapa do mundo.',
  },
  {
    id: 'retornos',
    nome: 'Seus recomeços',
    tecnico: 'Retornos solar e lunar',
    arte: apoio,
    serve:
      'Mostra quando começa o seu próximo ciclo e qual é o tom dele: o do ano, pelo Sol, e o do mês, pela Lua.',
    oQueE:
      'Retorno é quando o Sol ou a Lua volta ao ponto em que estava quando você nasceu. O do Sol cai perto do seu aniversário.',
  },
  {
    id: 'eclipses',
    nome: 'Eclipses',
    tecnico: 'Eclipses por localidade',
    arte: lua,
    serve: 'Mostra os próximos eclipses e se dá para ver de onde você está.',
    oQueE:
      'No eclipse do Sol, a Lua passa na frente dele. No da Lua, ela entra na sombra da Terra.',
  },
];

const COM_CIDADE: readonly Tipo[] = [
  'astrocartografia',
  'retornos',
  'eclipses',
];
const COM_PERIODO: readonly Tipo[] = ['transitos', 'retornos', 'eclipses'];
const COM_METODO: readonly Tipo[] = ['transitos', 'retornos'];

const EM_DIAS = [
  ['7', '7 dias'],
  ['14', '14 dias'],
  ['31', '1 mês'],
] as const;
const EM_MESES = [
  ['90', '3 meses'],
  ['180', '6 meses'],
  ['370', '1 ano'],
] as const;

function hojeNoAparelho() {
  const agora = new Date();
  const dois = (valor: number) => String(valor).padStart(2, '0');
  return `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;
}

interface Resposta {
  endereco: string;
  dados?: Resultado;
  local?: string;
  erro?: string;
}

/**
 * "Meu céu avançado" (tarefa 273): os seis cálculos de /inovacoes com nome,
 * ilustração e explicação simples; o termo técnico e os números do motor
 * ficam como apoio.
 */
export function CeuAvancado() {
  const [tipo, setTipo] = useState<Tipo>('transitos');
  const [inicio, setInicio] = useState(hojeNoAparelho);
  const [diasDosTransitos, setDiasDosTransitos] = useState('14');
  const [diasDosCiclos, setDiasDosCiclos] = useState('370');
  const [zodiaco, setZodiaco] = useState('sideral');
  const [corpo, setCorpo] = useState<'sol' | 'lua'>('sol');
  const [cidade, setCidade] = useState<CidadeEscolhida | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [resposta, setResposta] = useState<Resposta | null>(null);

  const recurso = RECURSOS.find((item) => item.id === tipo)!;
  const emDias = tipo === 'transitos';
  const dias = emDias ? diasDosTransitos : diasDosCiclos;

  const parametros = new URLSearchParams({ tipo });
  if (COM_PERIODO.includes(tipo)) {
    parametros.set('inicio', inicio);
    parametros.set('dias', dias);
  }
  if (COM_METODO.includes(tipo)) parametros.set('zodiaco', zodiaco);
  if (tipo === 'retornos') parametros.set('corpo', corpo);
  if (COM_CIDADE.includes(tipo) && cidade) {
    parametros.set('cidade', String(cidade.id));
  }
  const endereco = `/api/astrologia/inovacoes?${parametros.toString()}`;

  useEffect(() => {
    const controle = new AbortController();
    async function consultar() {
      try {
        const retorno = await fetch(endereco, {
          signal: controle.signal,
          cache: 'no-store',
          credentials: 'same-origin',
        });
        const recebido = (await retorno.json()) as {
          dados?: Resultado;
          local?: string;
          error?: string;
        };
        setResposta(
          retorno.ok && recebido.dados
            ? { endereco, dados: recebido.dados, local: recebido.local }
            : {
                endereco,
                erro: recebido.error ?? 'Não foi possível calcular agora.',
              }
        );
      } catch {
        if (!controle.signal.aborted) {
          setResposta({
            endereco,
            erro: 'Não foi possível calcular agora. Confira a sua conexão.',
          });
        }
      }
    }
    void consultar();
    return () => controle.abort();
  }, [endereco, tentativa]);

  // A resposta só vale para o pedido que está na tela.
  const atual = resposta?.endereco === endereco ? resposta : null;

  return (
    <div className={styles.pagina}>
      <PageIntro
        title="Meu céu avançado"
        description="Escolha o que você quer descobrir. A Lyra calcula com os seus dados de nascimento e explica em palavras simples."
      />
      <Tabs
        value={tipo}
        onValueChange={(valor) => setTipo(valor as Tipo)}
        className={styles.pagina}
      >
        <TabsList className={styles.recursos} aria-label="O que você quer ver">
          {RECURSOS.map((item) => (
            <TabsTrigger
              key={item.id}
              value={item.id}
              className={styles.recurso}
            >
              <Image src={item.arte} alt="" sizes="76px" />
              <strong>{item.nome}</strong>
              <span>{item.tecnico}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={tipo} className={cn(styles.pagina, 'mt-0')}>
          <section className={cn(styles.cartao, styles.explicacao)}>
            <Image src={recurso.arte} alt="" sizes="132px" />
            <div>
              <h2 className={styles.titulo}>{recurso.nome}</h2>
              <p className={styles.serve}>{recurso.serve}</p>
              <p className={styles.apoio}>{recurso.oQueE}</p>
            </div>
            {COM_CIDADE.includes(tipo) || COM_PERIODO.includes(tipo) ? (
              <div className={styles.escolhas}>
                {tipo === 'retornos' ? (
                  <label className={styles.campoComRotulo}>
                    Qual recomeço
                    <select
                      className={styles.campo}
                      value={corpo}
                      onChange={(evento) =>
                        setCorpo(evento.target.value as 'sol' | 'lua')
                      }
                    >
                      <option value="sol">Do ano (Sol)</option>
                      <option value="lua">Do mês (Lua)</option>
                    </select>
                  </label>
                ) : null}
                {COM_CIDADE.includes(tipo) ? (
                  <div className={styles.campoComRotulo}>
                    <label htmlFor="cidade-do-ceu">Cidade</label>
                    <SeletorDeCidade
                      id="cidade-do-ceu"
                      valor={cidade}
                      aoEscolher={setCidade}
                      textoVazio="A cidade do seu perfil"
                      permitirLimpar
                    />
                  </div>
                ) : null}
                {COM_PERIODO.includes(tipo) ? (
                  <>
                    <label className={styles.campoComRotulo}>
                      A partir de
                      <Input
                        type="date"
                        min="1900-01-01"
                        max="2100-12-31"
                        value={inicio}
                        onChange={(evento) => {
                          // Campo apagado não é uma data: mantém a última.
                          if (evento.target.value) {
                            setInicio(evento.target.value);
                          }
                        }}
                      />
                    </label>
                    <label className={styles.campoComRotulo}>
                      Por quanto tempo
                      <select
                        className={styles.campo}
                        value={dias}
                        onChange={(evento) =>
                          (emDias ? setDiasDosTransitos : setDiasDosCiclos)(
                            evento.target.value
                          )
                        }
                      >
                        {(emDias ? EM_DIAS : EM_MESES).map(([valor, nome]) => (
                          <option key={valor} value={valor}>
                            {nome}
                          </option>
                        ))}
                      </select>
                    </label>
                  </>
                ) : null}
                {COM_METODO.includes(tipo) ? (
                  <label className={styles.campoComRotulo}>
                    Tradição
                    <select
                      className={styles.campo}
                      value={zodiaco}
                      onChange={(evento) => setZodiaco(evento.target.value)}
                    >
                      <option value="sideral">Védica (padrão da Lyra)</option>
                      <option value="tropical">Ocidental</option>
                    </select>
                  </label>
                ) : null}
              </div>
            ) : null}
          </section>
          <section
            className={cn(styles.cartao, styles.resultado)}
            aria-label={`Resultado: ${recurso.nome}`}
            aria-busy={!atual}
          >
            {!atual ? (
              <>
                <p role="status" className="sr-only">
                  Calculando o seu céu…
                </p>
                <Skeleton className="h-6 w-56" />
                <Skeleton className="h-40 w-full" />
              </>
            ) : atual.dados ? (
              <>
                <Resultados
                  tipo={tipo}
                  dados={atual.dados}
                  local={atual.local?.split(',')[0] || 'sua cidade'}
                  corpo={corpo}
                />
                <p className={styles.apoio}>
                  {COM_PERIODO.includes(tipo)
                    ? 'Datas e horas no horário do seu aparelho. '
                    : ''}
                  A leitura é simbólica e não substitui orientação profissional.
                </p>
              </>
            ) : (
              <>
                <p role="alert" className={styles.erro}>
                  {atual.erro}
                </p>
                <Button
                  variant="outline"
                  className="justify-self-start"
                  onClick={() => {
                    setResposta(null);
                    setTentativa((valor) => valor + 1);
                  }}
                >
                  Tentar de novo
                </Button>
              </>
            )}
          </section>
        </TabsContent>
      </Tabs>
    </div>
  );
}
