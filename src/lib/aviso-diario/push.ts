import { exportJWK, generateKeyPair, importJWK, SignJWT, type JWK } from 'jose';

import { executeStatement, queryRows } from '@/lib/mysql/pool';
import { cifrar, decifrar } from '@/lib/security/cifra';

/**
 * Envio ao serviço de push do navegador (RFC 8030), assinado com VAPID
 * (RFC 8292). O pedido vai sem conteúdo: só acorda o aparelho, que busca o
 * texto na própria sessão. Google, Mozilla, Microsoft e Apple não recebem
 * nada sobre o dia da pessoa.
 */
const NOME = 'vapid';
const FINALIDADE = 'chave-do-servidor:vapid';
/** Sem rede por mais tempo que isso, o aviso do dia já não serve. */
const VALIDADE_S = 6 * 60 * 60;
const PRAZO_MS = 10_000;

/** Só serviços conhecidos: o endereço vem do navegador (evita SSRF). */
const SERVICOS: readonly RegExp[] = [
  /^fcm\.googleapis\.com$/,
  /^(?:[a-z0-9-]+\.)*push\.services\.mozilla\.com$/,
  /^(?:[a-z0-9-]+\.)+notify\.windows\.com$/,
  /^(?:[a-z0-9-]+\.)*push\.apple\.com$/,
];

export function enderecoPermitido(endereco: string) {
  let url: URL;
  try {
    url = new URL(endereco);
  } catch {
    return false;
  }
  return (
    url.protocol === 'https:' &&
    url.port === '' &&
    url.username === '' &&
    url.password === '' &&
    SERVICOS.some((servico) => servico.test(url.hostname))
  );
}

async function lerChave(): Promise<JWK | null> {
  const [linha] = await queryRows<{ valor_cifrado: string }>(
    'SELECT valor_cifrado FROM chaves_do_servidor WHERE nome = ?',
    [NOME]
  );
  const texto = linha && decifrar(linha.valor_cifrado, FINALIDADE);
  return texto ? (JSON.parse(texto) as JWK) : null;
}

/** Cria a chave no primeiro uso, ou de novo se o `AUTH_SECRET` mudou. */
async function obterChave(): Promise<JWK> {
  const atual = await lerChave();
  if (atual) return atual;
  const { privateKey } = await generateKeyPair('ES256', { extractable: true });
  const valor = cifrar(JSON.stringify(await exportJWK(privateKey)), FINALIDADE);
  const { affectedRows } = await executeStatement(
    'INSERT IGNORE INTO chaves_do_servidor (nome, valor_cifrado) VALUES (?, ?)',
    [NOME, valor]
  );
  // Outra instância criou primeiro: vale a dela.
  const gravada = await lerChave();
  if (gravada) return gravada;
  if (affectedRows === 0)
    await executeStatement(
      'UPDATE chaves_do_servidor SET valor_cifrado = ? WHERE nome = ?',
      [valor, NOME]
    );
  return (await lerChave())!;
}

/** Ponto público sem compressão, no formato que o navegador espera. */
function publica({ x, y }: JWK) {
  return Buffer.concat([
    Buffer.from([4]),
    Buffer.from(x!, 'base64url'),
    Buffer.from(y!, 'base64url'),
  ]).toString('base64url');
}

export async function chavePublicaDoPush() {
  return publica(await obterChave());
}

export type ResultadoDoEnvio = 'enviado' | 'encerrado' | 'falhou';

export async function acordarAparelho(
  endereco: string,
  agora = new Date()
): Promise<ResultadoDoEnvio> {
  if (!enderecoPermitido(endereco)) return 'encerrado';
  const chave = await obterChave();
  const assinatura = new SignJWT()
    .setProtectedHeader({ alg: 'ES256', typ: 'JWT' })
    .setAudience(new URL(endereco).origin)
    .setExpirationTime(Math.floor(agora.getTime() / 1000) + VALIDADE_S);
  // Contato do serviço: só o endereço público configurado, nunca um e-mail.
  const site = process.env.APP_BASE_URL?.trim();
  if (site?.startsWith('https://')) assinatura.setSubject(site);
  const jwt = await assinatura.sign(await importJWK(chave, 'ES256'));
  try {
    const resposta = await fetch(endereco, {
      method: 'POST',
      headers: {
        Authorization: `vapid t=${jwt}, k=${publica(chave)}`,
        TTL: String(VALIDADE_S),
        Urgency: 'normal',
        Topic: 'aviso-diario',
      },
      redirect: 'error',
      signal: AbortSignal.timeout(PRAZO_MS),
    });
    if (resposta.ok) return 'enviado';
    // 404 e 410: a pessoa retirou a permissão ou trocou de aparelho.
    return resposta.status === 404 || resposta.status === 410
      ? 'encerrado'
      : 'falhou';
  } catch {
    return 'falhou';
  }
}
