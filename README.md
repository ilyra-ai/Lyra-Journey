<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/marca/ilyra-logo-tema-escuro.png">
  <img src="./docs/marca/ilyra-logo-tema-claro.png" alt="iLyra: Decifrando o Cosmos, Iluminando Destinos." width="460">
</picture>

# Um novo olhar para o seu dia

A iLyra calcula o seu mapa de nascimento e transforma o céu de hoje em uma leitura simples, pessoal e privada.

[Conhecer](#o-que-você-encontra) · [Instalar](#instalação-rápida) · [Como funciona](#como-funciona) · [Privacidade](#privacidade-por-padrão) · [Documentação](#documentação)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/imagens/painel-escuro.webp">
  <img src="./docs/imagens/painel-claro.webp" alt="Painel da iLyra: Lua de hoje, período atual, destaque do dia e a leitura com dicas, possíveis conflitos, o que fazer e o que evitar." width="920">
</picture>

<sub>Telas reais do aplicativo, com uma conta de teste e dados de nascimento fictícios.</sub>

</div>

## Em resumo

- **Leitura nova todo dia.** Feita do seu mapa e da posição real da Lua, em linguagem simples.
- **Funciona sem modelo de IA.** Um motor próprio, por regras, calcula e escreve as leituras. Modelos de IA são opcionais.
- **Seus relatos são seus.** O que você escreve à noite e os dados dos seus parentes ficam cifrados no banco.
- **Feita para o celular e o computador**, com tema claro e escuro.

## O que você encontra

<table>
  <tr>
    <td align="center" width="33%"><img src="./docs/imagens/celular-1.webp" alt="Painel no celular, com a Lua de hoje e a leitura do dia." width="240"></td>
    <td align="center" width="33%"><img src="./docs/imagens/celular-2.webp" alt="Carta do dia virada, com o botão Guardar carta e o convite para voltar amanhã." width="240"></td>
    <td align="center" width="33%"><img src="./docs/imagens/celular-3.webp" alt="Lua da semana: a leitura de hoje e a fase da Lua nos próximos dias." width="240"></td>
  </tr>
  <tr>
    <td align="center">Seu painel</td>
    <td align="center">Carta do dia</td>
    <td align="center">Lua da semana</td>
  </tr>
</table>

### Todos os dias

| Recurso                       | O que faz                                                                                          |
| :---------------------------- | :------------------------------------------------------------------------------------------------- |
| **Leitura de hoje**           | Dicas, possíveis conflitos, o que fazer e o que evitar. Muda com a hora do dia.                    |
| **Dias seguidos com a Lyra**  | Conta a sua sequência. Uma pausa a cada 7 dias não quebra a conta.                                 |
| **Carta do dia**              | Uma entre 27 cartas, escolhida pela Lua e pelo seu mapa, sem sorteio. Você pode guardar a coleção. |
| **Pergunta da noite**         | Uma pergunta curta das 18h às 4h. De manhã, uma leitura liga a sua resposta ao céu do dia.         |
| **Lua da semana**             | As fases da Lua na semana e, na linha temporal, a leitura dos próximos 7 dias.                     |
| **Aviso diário** _(opcional)_ | Desligado por padrão. Um por dia, na hora que você escolher, sem insistir.                         |

### Quando quiser ir mais fundo

| Recurso        | O que faz                                                                                          |
| :------------- | :------------------------------------------------------------------------------------------------- |
| **Mapas**      | Quatro olhares para o mesmo nascimento: Védico, Lyra DM Samādhi, Quântico e Ocidental.             |
| **Lyra**       | Conversa sobre o seu mapa e os seus dias, com histórico, busca e respostas favoritas.              |
| **Parentesco** | Como você e cada pessoa da família convivem: onde há apoio, onde há atrito e passos para melhorar. |
| **Semanal**    | A semana que passou e a que vem, pelo seu mapa.                                                    |
| **Meu Futuro** | Três histórias a partir de caminhos que você escreve. Não é previsão.                              |

Contas novas começam no plano **Free**, com o perfil e a leitura gratuita do signo. Os outros recursos dependem do plano.

## Instalação rápida

**Você precisa de:** Git, [Docker](https://docs.docker.com/get-started/get-docker/) com Compose e [Node.js 24 LTS](https://nodejs.org/) (versão exata em [`.nvmrc`](./.nvmrc)). No Windows, também do Python.

```bash
git clone https://github.com/ilyra-ai/Lyra-Journey.git
cd Lyra-Journey
corepack enable
```

Depois, um comando prepara tudo: configuração, dependências, banco, memória e aplicativo.

| Sistema                     | Comando                |
| :-------------------------- | :--------------------- |
| **Windows 11** (PowerShell) | `py run_windows.py up` |
| **Linux ou WSL2** (Ubuntu)  | `./run.sh up`          |

No fim, o terminal mostra o endereço, normalmente <http://localhost:3000>. Se a porta estiver ocupada, a iLyra usa a próxima livre e não encerra o outro programa.

> [!TIP]
> O primeiro administrador é criado na instalação. O e-mail e a senha, gerada na hora, ficam no seu `.env.local`, em `ADMIN_BOOTSTRAP_EMAIL` e `ADMIN_BOOTSTRAP_PASSWORD`.

<details>
<summary><strong>Instalar passo a passo, sem o launcher</strong></summary>

```bash
corepack install                 # pnpm na versão fixada pelo projeto
pnpm install --frozen-lockfile   # dependências do lockfile
pnpm db:start                    # cria o .env.local, sobe o MySQL e aplica as migrations
pnpm dev                         # http://localhost:3000
```

Para testar como em produção: `pnpm build` e depois `pnpm start`.

A memória de longo prazo da Lyra roda em um contêiner próprio. Os launchers já a iniciam; para subir à parte, veja [Memória da Lyra](./docs/memoria-graphiti.md).

</details>

<details>
<summary><strong>Comandos do dia a dia</strong></summary>

Use com `./run.sh` ou `py run_windows.py`. Sem comando, abre um menu.

| Comando             | O que faz                                                         |
| :------------------ | :---------------------------------------------------------------- |
| `up [--prod]`       | Prepara e inicia tudo. Com `--prod`, faz o build de produção.     |
| `status`            | Mostra a situação do aplicativo, do banco e das migrations.       |
| `doctor`            | Faz um diagnóstico, sem mudar nada.                               |
| `fix`               | Aplica correções seguras.                                         |
| `logs [app\|db]`    | Mostra os registros.                                              |
| `backup`, `restore` | Guarda e restaura o banco, com verificação.                       |
| `stop [app\|db]`    | Para o aplicativo, os serviços ou os dois. Os dados são mantidos. |

Detalhes e garantias em [Launchers](./docs/launchers.md).

</details>

<details>
<summary><strong>Configuração</strong></summary>

O `.env.local` é criado na primeira vez, com segredos aleatórios, e nunca vai para o Git. O [`.env.example`](./.env.example) explica cada variável.

| Variável                                     | Para que serve                                                   |
| :------------------------------------------- | :--------------------------------------------------------------- |
| `APP_BASE_URL`, `NEXT_PUBLIC_APP_URL`        | Endereço público. Em produção, use `https://`.                   |
| `MYSQL_*`                                    | Conexão com o banco.                                             |
| `AUTH_SECRET`                                | Assina as sessões e protege os dados cifrados. Gerado sozinho.   |
| `ADMIN_BOOTSTRAP_*`                          | Primeiro administrador.                                          |
| `STRIPE_*`, `NEXT_PUBLIC_SENTRY_DSN`, outras | Opcionais. Sem elas, a integração correspondente fica desligada. |

Modelos de IA e meios de pagamento podem ser configurados na área administrativa, com as chaves cifradas no banco.

> [!WARNING]
> Guarde o `AUTH_SECRET`. Se ele mudar, os dados cifrados não podem mais ser lidos.

</details>

## Como funciona

```mermaid
flowchart LR
  P([Pessoa]) --> A["Aplicativo<br/>Next.js e React"]
  A --> M["Motor da Lyra<br/>astronomia e regras"]
  A --> B[("MySQL<br/>dados e relatos cifrados")]
  A -.-> G["Memória da Lyra<br/>serviço local"]
  A -.-> I["Modelos de IA<br/>locais ou em nuvem"]
  M --> L["Leituras do dia<br/>e dos mapas"]
```

As linhas tracejadas são opcionais.

1. **Astronomia.** As posições dos astros são calculadas no servidor para a data, a hora e o lugar de nascimento.
2. **Regras.** O motor cruza o mapa com o céu de hoje. Os mesmos dados geram sempre a mesma leitura.
3. **IA, se você quiser.** Um modelo conectado aprofunda o resultado do motor, sem mudar o que foi calculado.

| Camada        | Tecnologia                                                                   |
| :------------ | :--------------------------------------------------------------------------- |
| Aplicativo    | Next.js 16, React 19, TypeScript 6                                           |
| Interface     | Tailwind CSS 4, Radix UI                                                     |
| Dados         | MySQL 9.7 LTS, com migrations numeradas                                      |
| Astronomia    | Astronomy Engine                                                             |
| Memória       | Graphiti e FalkorDB, em contêineres locais                                   |
| IA (opcional) | Ollama, LM Studio, Jan, llama.cpp e serviços compatíveis com a API da OpenAI |
| Qualidade     | Vitest, ESLint, Prettier                                                     |

## Privacidade por padrão

- **Cifrados no banco:** as respostas da pergunta da noite e os dados dos parentes usam AES-256-GCM. Nenhuma tela administrativa os mostra.
- **Sem IA onde não precisa:** a leitura da pergunta da noite é feita por regras. O seu relato não vai a nenhum modelo.
- **Conversa protegida:** os modelos em nuvem da plataforma não recebem o chat. Se você usar a sua própria chave, a conversa vai ao provedor dela.
- **Aviso sem conteúdo:** o serviço de notificações do navegador só recebe um sinal. O texto é buscado pelo seu aparelho.
- **LGPD:** você pode exportar os seus dados e excluir a conta. Só você pode gerar a sua exportação.

Quem controla o servidor e o `AUTH_SECRET` consegue, tecnicamente, abrir os dados cifrados. Escolha bem onde hospedar. Leia mais em [LGPD](./docs/lgpd.md) e [Segurança](./docs/seguranca.md).

> [!IMPORTANT]
> As leituras são um convite à reflexão. Elas não preveem o futuro e não substituem médicos, psicólogos ou outros profissionais. Se você estiver em sofrimento, ligue para o CVV: **188**, gratuito, 24 horas.

## Desenvolvimento

Antes de cada publicação, tudo isto precisa passar:

```bash
pnpm check:lint
pnpm check:format
pnpm check:types
pnpm test
pnpm test:integration   # com o banco ligado: pnpm db:start
pnpm build
```

```text
src/app/           páginas e rotas de API
src/components/    interface
src/lib/           regras de negócio, motor astrológico e serviços
mysql/migrations/  estrutura do banco, em ordem
services/          serviços em contêiner, como a memória
docs/              documentação
```

Toda mudança no banco entra como uma nova migration numerada. Interface, código e documentação são em português do Brasil.

### Para agentes de IA

Leia [`AGENTS.md`](./AGENTS.md) e [`CLAUDE.md`](./CLAUDE.md) antes de qualquer mudança. Eles trazem as regras do projeto, os comandos e os critérios de entrega.

## Documentação

| Quero saber sobre           | Onde está                                                                                                                   |
| :-------------------------- | :-------------------------------------------------------------------------------------------------------------------------- |
| Instalar, operar e manter   | [Guia operacional](./docs/guia-operacional.md) · [Launchers](./docs/launchers.md)                                           |
| Mapas e leituras            | [Astrologia](./docs/astrologia.md) · [Mapa ocidental](./docs/mapa-ocidental.md)                                             |
| A Lyra e a IA               | [Motor da Lyra](./docs/motor-da-lyra.md) · [Modelos de IA](./docs/ia-automatica.md) · [Memória](./docs/memoria-graphiti.md) |
| Rotas de API                | [API](./docs/api.md)                                                                                                        |
| Segurança e dados pessoais  | [Segurança](./docs/seguranca.md) · [LGPD](./docs/lgpd.md)                                                                   |
| Visual, acesso e desempenho | [Design](./docs/design-system.md) · [Acessibilidade](./docs/acessibilidade.md) · [Performance](./docs/performance.md)       |
| Planos                      | [Perfil Free](./docs/perfil-free.md) · [Benefícios dos planos](./docs/beneficios-publicos-dos-planos.md)                    |

## Licença

Código sob a [Apache License 2.0](./LICENSE). As fontes incluídas em `src/assets/fonts/` têm as próprias licenças, na pasta de cada uma.

<div align="center">
<br/>

**iLyra**<br/>
Decifrando o Cosmos, Iluminando Destinos.

</div>
