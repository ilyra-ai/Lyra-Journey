'use client';

import { useCallback, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  BookmarkMinus,
  BookmarkPlus,
  Library,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';

import lua from '@/assets/celestial/lua-transparente.png';
import identidade from '@/components/public/CelestialIdentity.module.css';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { useKeyedResource } from '@/hooks/use-keyed-resource';
import { linkDaPerguntaDaCarta } from '@/lib/cartas/carta-do-dia';
import type { CartaGuardada, CartasDaPessoa } from '@/lib/cartas/servico';
import { buscarJson } from '@/lib/http/transporte';
import { cn } from '@/lib/utils';

import {
  MolduraCelestial,
  hospedeiroDaMoldura,
  type NivelDaMoldura,
} from './MolduraCelestial';
import painel from './CelestialDashboard.module.css';
import styles from './CartaDoDia.module.css';
import { arteDoTema } from './temas-do-dia';

const ROTA = '/api/cartas';
const DATA = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});
const registrarErro = (erro: unknown) =>
  console.error('Falha ao abrir a carta do dia:', erro);

async function pedir<T>(rota: string, metodo: 'GET' | 'POST' | 'DELETE') {
  const resposta = await buscarJson(rota, {
    method: metodo,
    cache: 'no-store',
  });
  if (!resposta.ok) throw new Error(resposta.falha.message);
  return resposta.corpo as T;
}

function Conteudo({
  carta,
  perguntar = false,
}: {
  carta: CartaGuardada;
  /** Só a carta de hoje leva a pergunta para a Lyra (tarefa 343). */
  perguntar?: boolean;
}) {
  return (
    <>
      <p className={styles.frase}>{carta.frase}</p>
      <p>
        <span aria-hidden="true">🌱</span> {carta.convite}
      </p>
      {perguntar ? (
        <Link
          href={linkDaPerguntaDaCarta(carta)}
          className={styles.perguntar}
          aria-label={`Perguntar à Lyra: ${carta.pergunta}`}
        >
          <span className={styles.perguntarIcone} aria-hidden="true">
            💭
          </span>
          <span className={styles.perguntarTexto}>
            {carta.pergunta}
            <span className={styles.perguntarDica}>
              <Sparkles aria-hidden="true" /> Conversar com a Lyra
            </span>
          </span>
          <ArrowRight className={styles.perguntarSeta} aria-hidden="true" />
        </Link>
      ) : (
        <p>
          <span aria-hidden="true">💭</span> {carta.pergunta}
        </p>
      )}
    </>
  );
}

/** Carta do dia e coleção das cartas guardadas (tarefa 261). */
export function CartaDoDia({
  data,
  className,
  compacta = false,
  moldura,
}: {
  data: string;
  className?: string;
  /** Em coluna estreita, ao lado da Alma Gêmea (tarefa 375). */
  compacta?: boolean;
  /** Moldura celestial do cartão (tarefa 332). */
  moldura?: NivelDaMoldura;
}) {
  const [aberta, setAberta] = useState<string | null>(null);
  const [colecaoAberta, setColecaoAberta] = useState(false);
  const [ocupada, setOcupada] = useState(false);
  // O que guardar e retirar devolvem vale até a próxima leitura da página.
  const [colecaoNova, setColecaoNova] = useState<CartaGuardada[] | null>(null);
  const carregar = useCallback(() => pedir<CartasDaPessoa>(ROTA, 'GET'), []);
  const { data: cartas } = useKeyedResource<CartasDaPessoa | null>(
    data,
    carregar,
    registrarErro,
    null
  );
  const carta = cartas?.hoje;
  if (!cartas || !carta) return null;
  const colecao = colecaoNova ?? cartas.colecao;
  const guardada = colecao.some(({ id }) => id === carta.id);
  const revelada = guardada || aberta === carta.dia;

  const mudar = async (rota: string, metodo: 'POST' | 'DELETE') => {
    setOcupada(true);
    try {
      const nova = await pedir<{ colecao: CartaGuardada[] }>(rota, metodo);
      setColecaoNova(nova.colecao);
      // Retirar a carta de hoje não a vira para baixo de novo.
      if (revelada) setAberta(carta.dia);
      toast.success(
        metodo === 'POST'
          ? 'Carta guardada na sua coleção.'
          : 'Carta retirada da coleção.'
      );
    } catch (erro) {
      toast.error(
        erro instanceof Error ? erro.message : 'Não foi possível salvar.'
      );
    } finally {
      setOcupada(false);
    }
  };
  const retirar = ({ id }: CartaGuardada) => mudar(`${ROTA}/${id}`, 'DELETE');

  return (
    <section
      className={cn(
        styles.faixa,
        compacta && styles.compacta,
        moldura && hospedeiroDaMoldura,
        className
      )}
      aria-labelledby="titulo-carta-do-dia"
    >
      {moldura ? <MolduraCelestial nivel={moldura} /> : null}
      <div
        className={cn(styles.carta, revelada && styles.revelada)}
        aria-hidden="true"
      >
        <Image
          key={String(revelada)}
          src={revelada ? (arteDoTema(carta.tema) ?? lua) : lua}
          alt=""
          sizes="110px"
        />
      </div>
      <div className={styles.texto} aria-live="polite">
        <h3 id="titulo-carta-do-dia">
          Carta do dia{revelada ? `: ${carta.nome}` : ''}
        </h3>
        {revelada ? (
          <Conteudo carta={carta} perguntar />
        ) : (
          <p>O céu de hoje escolheu uma carta para você. Vire quando quiser.</p>
        )}
      </div>
      <div className={styles.acoes}>
        {revelada ? (
          <button
            type="button"
            className={guardada ? styles.secundario : styles.principal}
            disabled={ocupada}
            onClick={() => (guardada ? retirar(carta) : mudar(ROTA, 'POST'))}
          >
            {guardada ? (
              <BookmarkMinus aria-hidden="true" />
            ) : (
              <BookmarkPlus aria-hidden="true" />
            )}
            {guardada ? 'Retirar da coleção' : 'Guardar carta'}
          </button>
        ) : (
          <button
            type="button"
            className={styles.principal}
            onClick={() => setAberta(carta.dia)}
          >
            <Sparkles aria-hidden="true" />
            Virar minha carta
          </button>
        )}
        {colecao.length ? (
          <button
            type="button"
            className={styles.secundario}
            onClick={() => setColecaoAberta(true)}
          >
            <Library aria-hidden="true" />
            Minha coleção ({colecao.length})
          </button>
        ) : null}
      </div>
      <Dialog open={colecaoAberta} onOpenChange={setColecaoAberta}>
        <DialogContent className={cn(identidade.theme, painel.dialog)}>
          <DialogTitle>Minha coleção de cartas</DialogTitle>
          <DialogDescription>
            As cartas do dia que você guardou para reler quando quiser.
          </DialogDescription>
          {colecao.length ? (
            <ul className={styles.colecao}>
              {colecao.map((item) => (
                <li key={item.id}>
                  <Image
                    src={arteDoTema(item.tema) ?? lua}
                    alt=""
                    sizes="72px"
                  />
                  <div className={styles.texto}>
                    <h3>{item.nome}</h3>
                    <Conteudo carta={item} />
                    <div className={styles.rodape}>
                      <time dateTime={item.dia}>
                        Saiu em {DATA.format(new Date(`${item.dia}T12:00:00Z`))}
                      </time>
                      <button
                        type="button"
                        className={styles.secundario}
                        disabled={ocupada}
                        aria-label={`Retirar ${item.nome} da coleção`}
                        onClick={() => retirar(item)}
                      >
                        Retirar
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p>Sua coleção está vazia. Guarde a próxima carta de que gostar.</p>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
