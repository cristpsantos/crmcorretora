# SeguroCRM

CRM web para corretores de seguros: cadastro de clientes, apólices, renovações e aniversários, com importação de dados a partir do PDF da apólice.

## Funcionalidades

- **Dashboard inicial com cards e listas**:
  - Renovações que vencem nos **próximos 15 dias**
  - Renovações **vencidas**
  - Aniversariantes do mês
  - Total de clientes e apólices ativas
  - **Clientes no boleto**: card e lista com cliente, seguradora, tipo de seguro, parcelas e renovação para facilitar a emissão de boletos
- **Importar apólice pelo PDF**: envie (ou arraste) o PDF da apólice recém-emitida e o sistema lê automaticamente **nome completo, CPF/CNPJ, telefone, e-mail, data de nascimento, número da apólice, seguradora, tipo de seguro, início e término da vigência e valor do prêmio**. Os dados aparecem em um formulário pré-preenchido para você revisar/editar e, ao confirmar, o cliente é cadastrado e a apólice é criada. **O PDF é usado apenas para leitura e não é armazenado** — o arquivo continua disponível nas plataformas da seguradora. Funciona com layouts diferentes de seguradoras, avisa quando algum campo não foi encontrado e detecta cliente/apólice já cadastrados. A forma de pagamento e a quantidade de parcelas são preenchidas manualmente nessa revisão.
- **Clientes**: cadastro completo (nome, CPF/CNPJ, telefone/WhatsApp, e-mail, data de nascimento, endereço, observações) com busca por nome, apólice, telefone, e-mail, seguradora, tipo de seguro ou forma de pagamento. No cadastro inicial já é possível incluir a primeira apólice com forma de pagamento e parcelas.
- **Apólices**: um cliente pode ter várias apólices. Cada uma guarda número, seguradora, tipo de seguro (incluindo **Dental PJ** e **Dental PF**), prêmio, **forma de pagamento** (Boleto, Cartão de crédito, Cartão de débito, Débito automático, Pix, Dinheiro ou Outros), **quantidade de parcelas** (1 a 360), data de início, data de renovação, status (Ativa/Cancelada) e observações.
- **Pagamentos e boletos**: tela dedicada com filtros por forma de pagamento (com contagem por método), opção de mostrar somente apólices ativas e tabela com cliente, telefone, número da apólice, seguradora, tipo de seguro, forma de pagamento, parcelas, prêmio e renovação — ideal para identificar quem paga por boleto e emitir cada boleto na plataforma da seguradora correta.
- **Renovações**: tela com abas (próximos 15 dias, próximos 30 dias, vencidas, todas) e botão **Renovar +1 ano** que avança a data de vencimento em um ano.
- **Aniversariantes**: lista por mês com idade que o cliente fará e botão para enviar parabéns pelo WhatsApp.
- **Login e senha**: tela de login, sessão em cookie `HttpOnly` (7 dias), senha protegida com scrypt e opção de alterar a senha a qualquer momento pelo rodapé da barra lateral. O usuário administrador padrão é criado automaticamente no primeiro acesso.

## Tecnologias (100% gratuitas)

- **Backend**: Node.js + Express
- **Banco de dados**: SQLite embutido no Node.js (`node:sqlite`) — arquivo local, sem instalação de servidor de banco, sem custo
- **Leitura de PDF**: `pdfjs-dist` (extração do texto do PDF, 100% local, sem enviar dados para serviços externos); o arquivo é recebido em memória pelo Multer (limite de 15 MB) e descartado após a leitura
- **Front-end**: HTML, CSS e JavaScript puro (sem etapa de build)
- **Testes**: `pdfkit` (apenas desenvolvimento) gera PDFs de exemplo para testar o extrator com `npm test`

## Requisitos

- Node.js **24 ou superior** (já inclui o SQLite embutido) — apenas para rodar sem Docker
- **Docker** com o plugin `docker compose` (Docker Desktop já inclui) — para rodar em container

## Como rodar

### Com Docker (recomendado)

```bash
docker compose up -d --build
```

Depois abra: **http://localhost:3000**

- Os dados ficam em um **volume Docker** (`segurocrm_data` para o banco SQLite), fora do container. Eles continuam gravados ao reiniciar, atualizar ou recriar o container.
- Para acompanhar os logs: `docker compose logs -f`
- Para atualizar o sistema com alterações no código: `docker compose up -d --build`
- Para parar: `docker compose down` (os dados são mantidos)
- Para apagar **todos os dados** e começar do zero: `docker compose down -v` (remove os volumes)
- Para usar outra porta no host (ex.: 8080): troque `"3000:3000"` por `"8080:3000"` em `docker-compose.yml` e rode `docker compose up -d`
- Para carregar os dados de demonstração dentro do container: `docker compose exec segurocrm npm run seed`

O container usa Node 24 Alpine, roda com usuário sem privilégios (`node`), instala apenas as dependências de produção, usa o fuso `America/Sao_Paulo` (`TZ`) e tem healthcheck na rota pública `/api/health`.

**Backup com Docker:**

```bash
docker compose exec -T segurocrm tar -czf - -C /app data > backup-segurocrm.tgz
```

**Restaurar um backup** (substitui os dados atuais):

```bash
docker compose stop segurocrm
docker compose run --rm --no-deps -T segurocrm tar -xzf - -C /app < backup-segurocrm.tgz
docker compose start segurocrm
```

### Sem Docker

```bash
npm install
npm start
```

Depois abra: **http://localhost:3000**

Para desenvolvimento com recarga automática:

```bash
npm run dev
```

Para mudar a porta: defina a variável de ambiente `PORT` (ex.: `PORT=8080 npm start`).

### Versão portátil para Windows (teste com outro corretor)

Gere um pacote autocontido para Windows 10/11 (64 bits) com o Node.js 24 embutido:

```powershell
npm run package:win
```

O comando cria `dist/SeguroCRM-Teste/` e `dist/SeguroCRM-Teste.zip` contendo:

- aplicação + dependências de produção (`npm ci --omit=dev`);
- `node/node.exe` (o mesmo Node usado no build) e a licença;
- atalhos `Iniciar CRM.bat`, `Popular dados de exemplo.bat` e `Fazer backup dos dados.bat`;
- `LEIA-ME.txt` com instruções, dados de demonstração, backup/restauração e limitações.

Quem receber o ZIP só precisa extrair tudo para uma pasta e dar duplo clique em **Iniciar CRM.bat** — não há nada para instalar. O banco fica em `data/crm.db` dentro da pasta extraída (começa vazio; o seed é opcional) e o backup usa `VACUUM INTO` na pasta `backups/`. Os arquivos da versão portátil ficam em `packaging/`.

O build também gera `dist/SeguroCRM-Teste.zip.sha256` e pode ser conferido automaticamente (extrai o ZIP, roda os atalhos `.bat`, inicia com o `node.exe` embutido e testa API, seed, boletos, pagamentos e backup):

```bash
npm run package:check
```

## Login e senha

Na primeira execução, se ainda não houver nenhum usuário no banco, o sistema cria o administrador padrão:

| Usuário | Senha padrão |
|---|---|
| `admin` | `admin123` |

As credenciais também são mostradas no console ao iniciar o servidor.

- **Trocar a senha**: clique em **Alterar senha** (ícone de chave ao lado do seu nome, no rodapé da barra lateral) ou no aviso **Senha padrão · alterar**. Informe a senha atual e a nova (mínimo de 8 caracteres, combinando letras e números). Ao trocar, as sessões abertas em outros dispositivos são encerradas.
- **Sair**: botão de saída ao lado do nome. O cookie de sessão é apagado e você volta para a tela de login.
- **Outra senha inicial**: defina a variável `ADMIN_PASSWORD` **antes do primeiro start** — ela só é usada quando o usuário ainda não existe. Com Docker, adicione `ADMIN_PASSWORD: sua-senha-forte` em `environment` no `docker-compose.yml` (ou `docker compose run -e ADMIN_PASSWORD=...`). Depois de criado, troque a senha pelo próprio sistema.
- **Sessão**: cookie `HttpOnly` + `SameSite=Lax` válido por 7 dias. Todas as rotas `/api/*` (exceto login, sessão, logout e `/api/health`) e as páginas do sistema exigem login; sem sessão, `/` redireciona para `/login.html`.
- **Bloqueio**: após 5 tentativas de login erradas para o mesmo usuário, novas tentativas ficam bloqueadas por 60 segundos.

### Dados de demonstração (opcional)

Para ver o sistema populado com 6 clientes fictícios (com renovações próximas, vencidas, aniversariantes e diferentes formas de pagamento, incluindo boleto):

```bash
npm run seed
```

O seed só roda se o banco estiver vazio. Para começar do zero, apague a pasta `data/`.

## Importar apólice pelo PDF

1. Clique em **Importar apólice (PDF)** (no Dashboard, em Clientes, ou **Importar PDF** dentro do cliente) e selecione/arraste o PDF da apólice.
2. O sistema lê o texto do PDF e identifica os campos. Os campos encontrados automaticamente aparecem marcados com a etiqueta **PDF**.
3. Confira e corrija o que precisar. Se algum dado não for encontrado, um aviso indica o que preencher manualmente.
4. Clique em **Salvar cliente e apólice**: o cliente e a apólice são gravados. Se o cliente já existir (mesmo CPF ou mesmo nome), você pode escolher **Adicionar apólice a este cliente** em vez de duplicá-lo.

**Observações importantes:**

- Funciona com PDFs que possuem **texto selecionável** (gerados pelos sistemas das seguradoras). PDFs **digitalizados como imagem** não têm texto para ler: o sistema avisa e abre o formulário em branco para preenchimento manual (os dados podem ser digitados direto do PDF aberto na plataforma da seguradora).
- **O PDF não é guardado pelo sistema**: o arquivo é lido em memória e descartado em seguida, sem gravar nada em disco. O documento original continua disponível nas plataformas das seguradoras.
- A leitura usa padrões flexíveis (rótulos como *Segurado/Beneficiário/Tomador*, *Apólice/Certificado/Proposta*, *Vigência/Início–Término*, *Prêmio/Valor total*, datas `dd/mm/aaaa` ou por extenso, valores `R$ 1.234,56`, colunas lado a lado etc.) e reconhecimento das principais seguradoras e ramos. Como cada seguradora tem seu layout, **sempre revise os dados antes de salvar** — campos não reconhecidos ficam em branco para você completar.
- PDFs protegidos por senha não podem ser lidos; remova a proteção antes de importar.
- Limite de 15 MB por PDF.

## Onde ficam os dados

| O que | Onde (sem Docker) | Onde (Docker) |
|---|---|---|
| Banco de dados SQLite | `data/crm.db` | volume `segurocrm_data` (montado em `/app/data`) |

**Backup:** sem Docker, copie a pasta `data/` (com o servidor parado, ou use `VACUUM INTO` para gerar um arquivo consistente mesmo com o servidor rodando — o banco usa WAL, então `crm.db-wal` / `crm.db-shm` também precisam estar incluídos numa cópia simples). Com Docker, use os comandos de backup/restauração da seção acima.

Bancos já existentes são atualizados automaticamente ao iniciar o servidor: as colunas de forma de pagamento e parcelas são adicionadas à tabela `policies` sem apagar os dados cadastrados.

## Estrutura do projeto

```
├── server.js        # API REST + entrega do front-end
├── auth.js          # Login, sessões, senhas (scrypt) e usuário administrador padrão
├── extractor.js     # Leitura do PDF e interpretação dos dados da apólice
├── db.js            # Conexão SQLite, criação/migração das tabelas (inclusive users e sessions)
├── seed.js          # Dados de demonstração opcionais
├── public/
│   ├── index.html
│   ├── login.html   # Tela de login
│   ├── login.css
│   ├── styles.css
│   └── app.js       # SPA (dashboard, clientes, pagamentos/boletos, importação, renovações, aniversariantes)
├── tests/
│   ├── extract.test.js  # Testes do extrator com 7 layouts de PDF diferentes
│   ├── auth.test.js     # Testes de login, sessão e troca de senha
│   └── payment.test.js  # Testes de API: migração, forma de pagamento, parcelas, boleto e busca (npm test)
├── Dockerfile           # Imagem de produção (Node 24 Alpine, usuário sem privilégios)
├── docker-compose.yml   # Container + volume persistente (segurocrm_data)
├── .dockerignore
├── scripts/
│   ├── build-portable.js  # Gera a versão portátil Windows (npm run package:win)
│   └── smoke-portable.js  # Verifica o ZIP portátil de ponta a ponta (npm run package:check)
├── packaging/           # Launcher, backup, atalhos .bat e LEIA-ME da versão portátil
├── licenses/            # Licença do Node.js redistribuído no pacote portátil
└── data/                # Banco de dados (criado automaticamente)
```

## API

Todas as rotas abaixo exigem sessão válida (cookie de login), exceto as quatro primeiras.

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/health` | Verificação de saúde do servidor (público) |
| POST | `/api/auth/login` | Entra com `{ username, password }` e define o cookie de sessão |
| GET | `/api/auth/session` | Usuário da sessão atual (401 se não estiver logado) |
| POST | `/api/auth/logout` | Encerra a sessão e limpa o cookie |
| POST | `/api/auth/password` | Altera a senha (`{ current_password, new_password }`) e encerra outras sessões |
| GET | `/api/dashboard` | Cards/listas de renovações próximas/vencidas, aniversariantes e clientes/apólices no boleto |
| GET | `/api/clients?search=` | Lista/busca clientes (nome, CPF, telefone, e-mail, apólice, seguradora, tipo de seguro ou forma de pagamento) |
| POST | `/api/clients` | Cria cliente (aceita `policy` opcional junto, com `payment_method` e `installments`) |
| GET | `/api/clients/:id` | Detalhe do cliente com apólices (incluindo forma de pagamento e parcelas) |
| PUT | `/api/clients/:id` | Atualiza cliente |
| DELETE | `/api/clients/:id` | Exclui cliente (apólices em cascata) |
| GET | `/api/policies?payment_method=` | Lista todas as apólices com dias até a renovação (filtro opcional por forma de pagamento) |
| POST | `/api/clients/:id/policies` | Adiciona apólice ao cliente |
| PUT | `/api/policies/:id` | Atualiza apólice (incluindo `payment_method` e `installments`) |
| POST | `/api/policies/:id/renew` | Avança a renovação em 1 ano |
| DELETE | `/api/policies/:id` | Exclui apólice |
| POST | `/api/imports` | Envia o PDF da apólice (campo `file`, lido em memória e descartado) e retorna os dados lidos, avisos e possíveis duplicatas |
| POST | `/api/imports/:id/commit` | Confirma a importação: cria cliente e/ou apólice (`mode: "new"` ou `"existing"` + `client_id`), aceitando `payment_method` e `installments` na apólice |
| DELETE | `/api/imports/:id` | Descarta a importação pendente |

## Regras de negócio

- **Renovações próximas**: apólices com status `Ativa` e data de renovação entre hoje e hoje + 15 dias.
- **Renovações vencidas**: apólices `Ativa` com data de renovação anterior a hoje.
- **Apólices canceladas** não entram nos alertas de renovação.
- **Importação**: se a apólice já existir com o mesmo número, a gravação é bloqueada com aviso (ajuste o número ou abra o cliente existente). Ao adicionar uma apólice a um cliente já cadastrado, apenas os campos em branco do cadastro (CPF, telefone, e-mail, nascimento, endereço, observações) são completados — os dados já existentes não são sobrescritos.
- **Importações pendentes** expiram em 1 hora. Nenhum arquivo é gravado no servidor durante a importação.
- **Pagamento e parcelas**: a forma de pagamento é opcional; quando informada, use uma das opções da lista (Boleto, Cartão de crédito, Cartão de débito, Débito automático, Pix, Dinheiro ou Outros). A quantidade de parcelas é opcional e, quando preenchida, deve ser um número inteiro entre 1 e 360. No dashboard e na tela de pagamentos, o card/aba **Boleto** considera as apólices ativas com forma de pagamento `Boleto`.
- **Tipos de seguro**: a lista inclui Auto, Residencial, Vida, Saúde, **Dental PJ**, **Dental PF**, Empresarial, Viagem, Previdência e Outros. Na importação de PDF, textos com indicação de dental/odontológico empresarial/PJ ou individual/PF são reconhecidos nesses tipos.

## Testes

```bash
npm test
```

Gera PDFs de teste com 7 layouts diferentes (linhas simples, duas colunas, texto corrido, valores em colunas, datas por extenso e planos dentais PJ/PF) e confere os campos extraídos. Também testa a autenticação em um banco temporário (usuário padrão, senha correta/incorreta, sessões e troca de senha) e a API de pagamentos (migração automática de banco antigo, criação/edição de apólices com forma de pagamento e parcelas, validação de parcelas, busca e dashboard de boletos).

## Publicar na internet (opcional)

O sistema roda em qualquer serviço que execute Node.js com disco persistente. Opções gratuitas ou de baixo custo: Render, Railway ou Fly.io (anexando um volume persistente para `data/`). Se preferir um banco na nuvem, o SQLite pode ser trocado por PostgreSQL/Supabase gratuitos adaptando `db.js` e as consultas em `server.js`.
