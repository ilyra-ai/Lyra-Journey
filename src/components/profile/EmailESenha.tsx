'use client';

import * as React from 'react';
import { KeyRound, Mail } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/context/AuthContext';

/**
 * Troca do e-mail de login. Fica fora do formulário de dados pessoais porque
 * exige a senha atual e passa por uma rota própria (/api/account/email), que
 * atualiza a conta e o perfil juntos e recusa e-mail de outra conta (409).
 */
function TrocaDeEmail() {
  const { db, session } = useAuth();
  const [novoEmail, setNovoEmail] = React.useState('');
  const [senhaAtual, setSenhaAtual] = React.useState('');
  const [enviando, setEnviando] = React.useState(false);
  const [erro, setErro] = React.useState<string | null>(null);

  const emailAtual = session?.user.email ?? '';

  async function trocarEmail(evento: React.SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      const resposta = await fetch('/api/account/email', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newEmail: novoEmail,
          currentPassword: senhaAtual,
        }),
      });
      const corpo = (await resposta.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!resposta.ok) {
        setErro(corpo?.error ?? 'Não foi possível trocar o e-mail agora.');
        return;
      }

      // A sessão (com o novo e-mail) é relida para o app inteiro.
      await db.auth.refreshSession();
      setNovoEmail('');
      setSenhaAtual('');
      toast.success('E-mail de login atualizado.', {
        description: 'Use o novo e-mail na próxima vez que entrar.',
      });
    } catch (falha: unknown) {
      console.error('Falha ao trocar o e-mail:', falha);
      setErro('Sem conexão com o servidor. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="break-words text-sm text-muted-foreground">
        Atual: <span className="font-medium text-foreground">{emailAtual}</span>
      </p>
      <form onSubmit={trocarEmail} className="flex flex-col gap-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="novo-email">Novo e-mail</Label>
          <Input
            id="novo-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={novoEmail}
            onChange={(e) => setNovoEmail(e.target.value)}
            aria-invalid={erro ? true : undefined}
            aria-describedby={erro ? 'erro-troca-email' : undefined}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="senha-atual-email">Senha atual</Label>
          <Input
            id="senha-atual-email"
            type="password"
            autoComplete="current-password"
            required
            value={senhaAtual}
            onChange={(e) => setSenhaAtual(e.target.value)}
          />
        </div>
        {erro ? (
          <p
            id="erro-troca-email"
            role="alert"
            className="text-sm font-medium text-destructive"
          >
            {erro}
          </p>
        ) : null}
        <Button
          type="submit"
          variant="outline"
          disabled={
            enviando ||
            novoEmail.trim().length === 0 ||
            senhaAtual.trim().length === 0
          }
        >
          {enviando ? 'Atualizando...' : 'Trocar e-mail'}
        </Button>
      </form>
    </div>
  );
}

/**
 * Troca da senha (tarefa 350): exige a senha atual; as sessões abertas em
 * outros aparelhos são encerradas e esta continua.
 */
function TrocaDeSenha() {
  const [senhaAtual, setSenhaAtual] = React.useState('');
  const [novaSenha, setNovaSenha] = React.useState('');
  const [confirmacao, setConfirmacao] = React.useState('');
  const [enviando, setEnviando] = React.useState(false);
  const [erro, setErro] = React.useState<string | null>(null);

  const diferentes =
    confirmacao.length > 0 && confirmacao.trim() !== novaSenha.trim();

  async function trocarSenha(evento: React.SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    if (novaSenha.trim().length < 8) {
      setErro('A nova senha precisa ter pelo menos 8 caracteres.');
      return;
    }
    if (diferentes) {
      setErro('A confirmação não é igual à nova senha.');
      return;
    }
    setEnviando(true);
    try {
      const resposta = await fetch('/api/account/password', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: senhaAtual,
          newPassword: novaSenha,
        }),
      });
      const corpo = (await resposta.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!resposta.ok) {
        setErro(corpo?.error ?? 'Não foi possível trocar a senha agora.');
        return;
      }
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmacao('');
      toast.success('Senha atualizada.', {
        description: 'Os outros aparelhos vão pedir para entrar de novo.',
      });
    } catch (falha: unknown) {
      console.error('Falha ao trocar a senha:', falha);
      setErro('Sem conexão com o servidor. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={trocarSenha} className="flex flex-col gap-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="senha-atual-troca">Senha atual</Label>
        <Input
          id="senha-atual-troca"
          type="password"
          autoComplete="current-password"
          required
          value={senhaAtual}
          onChange={(e) => setSenhaAtual(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="nova-senha">Nova senha</Label>
        <Input
          id="nova-senha"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={novaSenha}
          onChange={(e) => setNovaSenha(e.target.value)}
          aria-describedby="nova-senha-dica"
        />
        <p id="nova-senha-dica" className="text-xs text-muted-foreground">
          Pelo menos 8 caracteres.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirmar-senha">Confirme a nova senha</Label>
        <Input
          id="confirmar-senha"
          type="password"
          autoComplete="new-password"
          required
          value={confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)}
          aria-invalid={diferentes ? true : undefined}
        />
      </div>
      {erro ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {erro}
        </p>
      ) : null}
      <Button
        type="submit"
        variant="outline"
        disabled={
          enviando ||
          senhaAtual.trim().length === 0 ||
          novaSenha.trim().length === 0 ||
          confirmacao.trim().length === 0
        }
      >
        {enviando ? 'Atualizando...' : 'Trocar senha'}
      </Button>
    </form>
  );
}

/**
 * E-mail e senha de login no card Ações da Conta (tarefa 350): só o ícone;
 * o clique abre o pop-up com a troca do e-mail e a troca da senha, as duas
 * confirmadas pela senha atual.
 */
export function BotaoEmailESenha() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-11 rounded-full"
          aria-label="E-mail e senha de login"
          title="E-mail e senha de login"
        >
          <Mail aria-hidden="true" className="size-5 text-primary" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>✉️ E-mail e senha</DialogTitle>
          <DialogDescription>
            Troque o e-mail ou a senha de login. As duas trocas pedem a senha
            atual.
          </DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="email" className="flex flex-col gap-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="email" className="gap-2">
              <Mail aria-hidden="true" className="size-4" />
              E-mail
            </TabsTrigger>
            <TabsTrigger value="senha" className="gap-2">
              <KeyRound aria-hidden="true" className="size-4" />
              Senha
            </TabsTrigger>
          </TabsList>
          <TabsContent value="email">
            <TrocaDeEmail />
          </TabsContent>
          <TabsContent value="senha">
            <TrocaDeSenha />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
