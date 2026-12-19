import { decodeJwt, SignJWT } from 'jose';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  AUTH_SECRET_MIN_BYTES,
  DURACAO_DA_SESSAO_S,
  getSecret,
  precisaRenovarSessao,
  signSessionToken,
  verifySessionToken,
} from './session';

const SEGREDO_ORIGINAL = process.env.AUTH_SECRET;
const payload = { sub: 'usuario-1', email: 'ana@lyra.local', role: 'user' };

describe('segredo de sessão (AUTH_SECRET)', () => {
  beforeEach(() => {
    delete process.env.AUTH_SECRET;
  });

  afterEach(() => {
    if (SEGREDO_ORIGINAL === undefined) {
      delete process.env.AUTH_SECRET;
    } else {
      process.env.AUTH_SECRET = SEGREDO_ORIGINAL;
    }
  });

  it('falha quando o AUTH_SECRET está ausente', () => {
    expect(() => getSecret()).toThrow(
      'Variável de ambiente obrigatória ausente: AUTH_SECRET'
    );
  });

  it('recusa AUTH_SECRET com menos de 256 bits', () => {
    process.env.AUTH_SECRET = 'x'.repeat(AUTH_SECRET_MIN_BYTES - 1);
    expect(() => getSecret()).toThrow('AUTH_SECRET muito curto (31 bytes');
  });

  it('mede o tamanho em bytes UTF-8, não em caracteres', () => {
    // 16 caracteres "ç" ocupam 32 bytes em UTF-8.
    process.env.AUTH_SECRET = 'ç'.repeat(16);
    expect(getSecret().byteLength).toBe(32);
  });

  it('assina e valida um token com segredo de 32 bytes', async () => {
    process.env.AUTH_SECRET = 'a'.repeat(AUTH_SECRET_MIN_BYTES);
    const token = await signSessionToken(payload);
    const verificado = await verifySessionToken(token);
    expect(verificado).toMatchObject(payload);
  });

  it('propaga erro de configuração em vez de tratar como sessão inválida', async () => {
    process.env.AUTH_SECRET = 'a'.repeat(AUTH_SECRET_MIN_BYTES);
    const token = await signSessionToken(payload);
    process.env.AUTH_SECRET = 'curto';
    await expect(verifySessionToken(token)).rejects.toThrow(
      'AUTH_SECRET muito curto'
    );
  });

  it('não aceita token assinado com outro segredo', async () => {
    process.env.AUTH_SECRET = 'a'.repeat(AUTH_SECRET_MIN_BYTES);
    const token = await signSessionToken(payload);
    process.env.AUTH_SECRET = 'b'.repeat(AUTH_SECRET_MIN_BYTES);
    await expect(verifySessionToken(token)).resolves.toBeNull();
  });

  it('a sessão vale 400 dias e pede renovação depois de um dia (tarefa 281)', async () => {
    process.env.AUTH_SECRET = 'a'.repeat(AUTH_SECRET_MIN_BYTES);
    const token = await signSessionToken(payload);
    const { iat, exp } = decodeJwt(token);
    expect(exp! - iat!).toBe(DURACAO_DA_SESSAO_S);
    expect(DURACAO_DA_SESSAO_S / 86400).toBe(400);
    const depois = (horas: number) => new Date((iat! + horas * 3600) * 1000);
    expect(precisaRenovarSessao(token, depois(23))).toBe(false);
    expect(precisaRenovarSessao(token, depois(24))).toBe(true);
  });

  it('token com a duração antiga é renovado logo', async () => {
    process.env.AUTH_SECRET = 'a'.repeat(AUTH_SECRET_MIN_BYTES);
    const antigo = await new SignJWT(payload)
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('12h')
      .sign(getSecret());
    expect(precisaRenovarSessao(antigo)).toBe(true);
  });
});
