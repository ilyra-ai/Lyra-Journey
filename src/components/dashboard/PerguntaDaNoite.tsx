'use client';

import { useCallback, useEffect, useId, useState } from 'react';
import Image from 'next/image';
import { toast } from 'sonner';

import lua from '@/assets/celestial/lua-transparente.png';
import identidade from '@/components/public/CelestialIdentity.module.css';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useKeyedResource } from '@/hooks/use-keyed-resource';
import { buscarJson } from '@/lib/http/transporte';
import { LIMITE_DA_RESPOSTA } from '@/lib/pergunta-da-noite/perguntas';
import type { EstadoDaPergunta } from '@/lib/pergunta-da-noite/servico';
import { cn } from '@/lib/utils';

import carta from './CartaDoDia.module.css';
import painel from './CelestialDashboard.module.css';
import destaque from './DestaqueDourado.module.css';
import styles from './PerguntaDaNoite.module.css';

const ROTA = '/api/pergunta-da-noite';
const DATA = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});
const porExtenso = (data: string) => DATA.format(new Date(`${data}T12:00:00Z`));
const registrarErro = (erro: unknown) =>
  console.error('Falha ao abrir a pergunta da noite:', erro);

async function pedir(rota: string, opcoes: RequestInit = {}) {
  const resposta = await buscarJson(rota, { cache: 'no-store', ...opcoes });
  if (!resposta.ok) throw new Error(resposta.falha.message);
  return (resposta.corpo as { estado: EstadoDaPergunta | null }).estado;
}

/** Pergunta da noite e leitura da manhã no painel (tarefa 262). */
export function PerguntaDaNoite({ data }: { data: string }) {
  const carregar = useCallback(() => pedir(ROTA), []);
  const { data: lido, refresh } = useKeyedResource<EstadoDaPergunta | null>(
    data,
    carregar,
    registrarErro,
    null,
    carregar,
    true
  );
  // O que guardar e apagar devolvem vale até a próxima leitura do servidor.
  const [novo, setNovo] = useState<EstadoDaPergunta | null>(null);
  // Rascunho preso à noite: outra noite começa com o campo vazio.
  const [rascunho, setRascunho] = useState<{
    noite: string;
    texto: string;
  } | null>(null);
  const [ocupada, setOcupada] = useState(false);
  const [historicoAberto, setHistoricoAberto] = useState(false);
  const campo = useId();

  // A noite começa às 18h e termina às 4h: quem volta à aba vê o momento certo.
  useEffect(() => {
    const voltar = () => {
      setNovo(null);
      void refresh();
    };
    window.addEventListener('focus', voltar);
    return () => window.removeEventListener('focus', voltar);
  }, [refresh]);

  const estado = novo ?? lido;
  if (!estado) return null;
  const { periodo, noite, pergunta, resposta, leitura, apoio, anteriores } =
    estado;
  const texto =
    rascunho?.noite === noite ? rascunho.texto : resposta === null ? '' : null;

  const enviar = async (
    rota: string,
    opcoes: RequestInit,
    mensagem: string
  ) => {
    setOcupada(true);
    try {
      setNovo(await pedir(rota, opcoes));
      setRascunho(null);
      toast.success(mensagem);
    } catch (erro) {
      toast.error(
        erro instanceof Error ? erro.message : 'Não foi possível salvar.'
      );
    } finally {
      setOcupada(false);
    }
  };
  const apagar = (data: string) =>
    enviar(`${ROTA}?noite=${data}`, { method: 'DELETE' }, 'Resposta apagada.');
  const historico = anteriores.length ? (
    <button
      type="button"
      className={carta.secundario}
      onClick={() => setHistoricoAberto(true)}
    >
      Noites anteriores ({anteriores.length})
    </button>
  ) : null;

  // De dia, sem resposta da noite que passou, não há o que mostrar.
  if (periodo === 'dia' && !leitura && !anteriores.length) return null;

  return (
    <section
      className={cn(styles.faixa, destaque.cartao)}
      aria-labelledby="titulo-pergunta"
    >
      <Image src={lua} alt="" sizes="76px" className={destaque.arte} />
      <div className={cn(carta.texto, styles.conteudo)}>
        {/* Destaque da tarefa 362: selo do momento do dia acima do título. */}
        <span className={destaque.selo}>
          <span aria-hidden="true">
            {periodo === 'noite' ? '🌙' : leitura ? '☀️' : '📖'}
          </span>
          {periodo === 'noite'
            ? 'Ritual da noite'
            : leitura
              ? 'Leitura da manhã'
              : 'Diário das noites'}
        </span>
        <h3 id="titulo-pergunta">
          {periodo === 'noite'
            ? 'Pergunta da noite'
            : leitura
              ? 'Sobre o que você escreveu ontem à noite'
              : 'Suas noites com a Lyra'}
        </h3>
        {periodo === 'noite' ? (
          texto !== null ? (
            <form
              onSubmit={(evento) => {
                evento.preventDefault();
                void enviar(
                  ROTA,
                  {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ noite, resposta: texto }),
                  },
                  'Resposta guardada. Amanhã cedo a Lyra responde.'
                );
              }}
            >
              <label htmlFor={campo} className={carta.frase}>
                {pergunta}
              </label>
              <Textarea
                id={campo}
                value={texto}
                maxLength={LIMITE_DA_RESPOSTA}
                rows={3}
                className={styles.campo}
                aria-describedby={`${campo}-ajuda`}
                onChange={(evento) =>
                  setRascunho({ noite, texto: evento.target.value })
                }
              />
              <p id={`${campo}-ajuda`} className={styles.ajuda}>
                Só você vê. A resposta fica cifrada e não vai para nenhuma
                inteligência artificial. {texto.length}/{LIMITE_DA_RESPOSTA}
              </p>
              <div className={styles.acoes}>
                <button
                  type="submit"
                  className={carta.principal}
                  disabled={ocupada || !texto.trim()}
                >
                  Guardar resposta
                </button>
                {resposta !== null ? (
                  <button
                    type="button"
                    className={carta.secundario}
                    onClick={() => setRascunho(null)}
                  >
                    Cancelar
                  </button>
                ) : null}
                {historico}
              </div>
            </form>
          ) : (
            <>
              <p className={carta.frase}>{pergunta}</p>
              <blockquote className={styles.resposta}>{resposta}</blockquote>
              {apoio ? (
                <p role="alert" className={styles.apoio}>
                  {apoio}
                </p>
              ) : (
                <p>Amanhã cedo a Lyra liga a sua resposta ao céu do dia.</p>
              )}
              <div className={styles.acoes}>
                <button
                  type="button"
                  className={carta.secundario}
                  onClick={() => setRascunho({ noite, texto: resposta ?? '' })}
                >
                  Alterar
                </button>
                <button
                  type="button"
                  className={carta.secundario}
                  disabled={ocupada}
                  onClick={() => void apagar(noite)}
                >
                  Apagar
                </button>
                {historico}
              </div>
            </>
          )
        ) : (
          <>
            {leitura ? (
              <>
                <p>{pergunta}</p>
                <blockquote className={styles.resposta}>{resposta}</blockquote>
                {leitura.textos.map((item) => (
                  <p
                    key={item}
                    className={leitura.apoio ? styles.apoio : undefined}
                  >
                    {item}
                  </p>
                ))}
              </>
            ) : (
              <p>A próxima pergunta chega às 18h.</p>
            )}
            <div className={styles.acoes}>
              {leitura ? (
                <button
                  type="button"
                  className={carta.secundario}
                  disabled={ocupada}
                  onClick={() => void apagar(noite)}
                >
                  Apagar
                </button>
              ) : null}
              {historico}
            </div>
          </>
        )}
      </div>
      <Dialog open={historicoAberto} onOpenChange={setHistoricoAberto}>
        <DialogContent className={cn(identidade.theme, painel.dialog)}>
          <DialogTitle>Suas noites com a Lyra</DialogTitle>
          <DialogDescription>
            Só você vê estas respostas. Apague quando quiser.
          </DialogDescription>
          {anteriores.length ? (
            <ul className={carta.colecao}>
              {anteriores.map((item) => (
                <li key={item.noite}>
                  <div className={carta.texto}>
                    <h3>{item.pergunta}</h3>
                    <p className={styles.resposta}>{item.resposta}</p>
                    <div className={carta.rodape}>
                      <time dateTime={item.noite}>
                        {porExtenso(item.noite)}
                      </time>
                      <button
                        type="button"
                        className={carta.secundario}
                        disabled={ocupada}
                        aria-label={`Apagar a resposta de ${porExtenso(item.noite)}`}
                        onClick={() => void apagar(item.noite)}
                      >
                        Apagar
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p>Nenhuma resposta anterior guardada.</p>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
