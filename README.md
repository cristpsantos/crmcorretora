# SeguroCRM

CRM web para corretores de seguros: cadastro de clientes, apólices, renovações, aniversários e anexos dos documentos.

## Funcionalidades

- **Dashboard inicial com cards**:
  - Renovações que vencem nos **próximos 15 dias**
  - Renovações **vencidas**
  - Aniversariantes do mês
  - Total de clientes e apólices ativas
- **Importar apólice pelo PDF**: envie (ou arraste) o PDF da apólice recém-emitida e o sistema lê automaticamente **nome completo, CPF/CNPJ, telefone, e-mail, data de nascimento, número da apólice, seguradora, tipo de seguro, início e término da vigência e valor do prêmio**. Os dados aparecem em um formulário pré-preenchido para você revisar/editar e, ao confirmar, o cliente é cadastrado, a apólice é criada e o próprio PDF fica anexado a ela. Funciona com layouts diferentes de seguradoras, avisa quando algum campo não foi encontrado e detecta cliente/apólice já cadastrados.
- **Clientes**: cadastro completo (nome, CPF/CNPJ, telefone/WhatsApp, e-mail, data de nascimento, endereço, observações) com busca por nome, apólice, telefone, e-mail ou seguradora.
- **Apólices**: um cliente pode ter várias apólices. Cada uma guarda número, seguradora, tipo de seguro, prêmio, data de início, data de renovação, status (Ativa/Cancelada) e observações.
- **Anexos**: anexe o PDF ou imagem da apólice direto em cada apólice. Os arquivos ficam salvos no servidor e podem ser visualizados, baixados ou removidos.
- **Renovações**: tela com abas (próximos 15 dias, próximos 30 dias, vencidas, todas) e botão **Renovar +1 ano** que avança a data de vencimento em um ano.
- **Aniversariantes**: lista por mês com idade que o cliente fará e botão para enviar parabéns pelo WhatsApp.

## Tecnologias (100% gratuitas)

- **Backend**: Node.js + Express
- **Banco de dados**: SQLite embutido no Node.js (`node:sqlite`) — arquivo local, sem instalação de servidor de banco, sem custo
- **Upload**: Multer (limite de 15 MB por arquivo, até 5 arquivos por envio)
- **Leitura de PDF**: `pdfjs-dist` (extração do texto do PDF, 100% local, sem enviar dados para serviços externos)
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

- Os dados ficam em **volumes Docker** (`segurocrm_data` para o banco SQLite e `segurocrm_uploads` para os anexos), fora do container. Eles continuam gravados ao reiniciar, atualizar ou recriar o container.
- Para acompanhar os logs: `docker compose logs -f`
- Para atualizar o sistema com alterações no código: `docker compose up -d --build`
- Para parar: `docker compose down` (os dados são mantidos)
- Para apagar **todos os dados** e começar do zero: `docker compose down -v` (remove os volumes)
- Para usar outra porta no host (ex.: 8080): troque `"3000:3000"` por `"8080:3000"` em `docker-compose.yml` e rode `docker compose up -d`
- Para carregar os dados de demonstração dentro do container: `docker compose exec segurocrm npm run seed`

O container usa Node 24 Alpine, roda com usuário sem privilégios (`node`), instala apenas as dependências de produção, usa o fuso `America/Sao_Paulo` (`TZ`) e tem healthcheck na rota `/api/dashboard`.

**Backup com Docker:**

```bash
docker compose exec -T segurocrm tar -czf - -C /app data uploads > backup-segurocrm.tgz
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

### Dados de demonstração (opcional)

Para ver o sistema populado com 6 clientes fictícios (com renovações próximas, vencidas e aniversariantes):

```bash
npm run seed
```

O seed só roda se o banco estiver vazio. Para começar do zero, apague a pasta `data/` e a pasta `uploads/`.

## Importar apólice pelo PDF

1. Clique em **Importar apólice (PDF)** (no Dashboard, em Clientes, ou **Importar PDF** dentro do cliente) e selecione/arraste o PDF da apólice.
2. O sistema lê o texto do PDF e identifica os campos. Os campos encontrados automaticamente aparecem marcados com a etiqueta **PDF**.
3. Confira e corrija o que precisar. Se algum dado não for encontrado, um aviso indica o que preencher manualmente.
4. Clique em **Salvar cliente e apólice**: o cliente e a apólice são gravados e o PDF fica anexado à apólice. Se o cliente já existir (mesmo CPF ou mesmo nome), você pode escolher **Adicionar apólice a este cliente** em vez de duplicá-lo.

**Observações importantes:**

- Funciona com PDFs que possuem **texto selecionável** (gerados pelos sistemas das seguradoras). PDFs **digitalizados como imagem** não têm texto para ler: o sistema avisa, abre o formulário em branco para preenchimento manual e anexa o PDF normalmente.
- A leitura usa padrões flexíveis (rótulos como *Segurado/Beneficiário/Tomador*, *Apólice/Certificado/Proposta*, *Vigência/Início–Término*, *Prêmio/Valor total*, datas `dd/mm/aaaa` ou por extenso, valores `R$ 1.234,56`, colunas lado a lado etc.) e reconhecimento das principais seguradoras e ramos. Como cada seguradora tem seu layout, **sempre revise os dados antes de salvar** — campos não reconhecidos ficam em branco para você completar.
- PDFs protegidos por senha não podem ser lidos; remova a proteção antes de importar.
- Limite de 15 MB por PDF. O arquivo enviado só é gravado definitivamente ao confirmar; se você cancelar, ele é descartado.

## Onde ficam os dados

| O que | Onde (sem Docker) | Onde (Docker) |
|---|---|---|
| Banco de dados SQLite | `data/crm.db` | volume `segurocrm_data` (montado em `/app/data`) |
| Arquivos anexados | `uploads/` | volume `segurocrm_uploads` (montado em `/app/uploads`) |

**Backup:** sem Docker, basta copiar as pastas `data/` e `uploads/` (com o servidor parado, ou copiando também os arquivos `crm.db-wal` / `crm.db-shm` se existirem). Com Docker, use os comandos de backup/restauração da seção acima.

## Estrutura do projeto

```
├── server.js        # API REST + entrega do front-end
├── extractor.js     # Leitura do PDF e interpretação dos dados da apólice
├── db.js            # Conexão SQLite e criação das tabelas
├── seed.js          # Dados de demonstração opcionais
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js       # SPA (dashboard, clientes, importação, renovações, aniversariantes)
├── tests/
│   └── extract.test.js  # Testes do extrator com 5 layouts de PDF diferentes (npm test)
├── Dockerfile           # Imagem de produção (Node 24 Alpine, usuário sem privilégios)
├── docker-compose.yml   # Container + volumes persistentes (segurocrm_data / segurocrm_uploads)
├── .dockerignore
├── data/                # Banco de dados (criado automaticamente)
└── uploads/             # Anexos enviados (criado automaticamente; subpasta _staging é temporária)
```

## API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/dashboard` | Cards e listas de renovações próximas/vencidas e aniversariantes |
| GET | `/api/clients?search=` | Lista/busca clientes |
| POST | `/api/clients` | Cria cliente (aceita `policy` opcional junto) |
| GET | `/api/clients/:id` | Detalhe do cliente com apólices e anexos |
| PUT | `/api/clients/:id` | Atualiza cliente |
| DELETE | `/api/clients/:id` | Exclui cliente (apólices e anexos em cascata) |
| GET | `/api/policies` | Lista todas as apólices com dias até a renovação |
| POST | `/api/clients/:id/policies` | Adiciona apólice ao cliente |
| PUT | `/api/policies/:id` | Atualiza apólice |
| POST | `/api/policies/:id/renew` | Avança a renovação em 1 ano |
| DELETE | `/api/policies/:id` | Exclui apólice (e seus anexos) |
| POST | `/api/policies/:id/attachments` | Envia arquivos (campo `files`) |
| GET | `/api/attachments/:id` | Visualiza/baixa anexo (`?download=1` força download) |
| DELETE | `/api/attachments/:id` | Remove anexo |
| POST | `/api/imports` | Envia o PDF da apólice (campo `file`) e retorna os dados lidos, avisos e possíveis duplicatas |
| POST | `/api/imports/:id/commit` | Confirma a importação: cria cliente e/ou apólice e anexa o PDF (`mode: "new"` ou `"existing"` + `client_id`) |
| DELETE | `/api/imports/:id` | Descarta a importação e apaga o PDF temporário |

## Regras de negócio

- **Renovações próximas**: apólices com status `Ativa` e data de renovação entre hoje e hoje + 15 dias.
- **Renovações vencidas**: apólices `Ativa` com data de renovação anterior a hoje.
- **Apólices canceladas** não entram nos alertas de renovação.
- **Tipos de arquivo aceitos**: PDF, PNG, JPG, JPEG, WEBP, DOC, DOCX, XLS, XLSX.
- **Importação**: se a apólice já existir com o mesmo número, a gravação é bloqueada com aviso (ajuste o número ou abra o cliente existente). Ao adicionar uma apólice a um cliente já cadastrado, apenas os campos em branco do cadastro (CPF, telefone, e-mail, nascimento, endereço, observações) são completados — os dados já existentes não são sobrescritos.
- **Importações pendentes** expiram em 1 hora e o PDF temporário é apagado automaticamente.

## Testes

```bash
npm test
```

Gera PDFs de teste com 5 layouts diferentes (linhas simples, duas colunas, texto corrido, valores em colunas, datas por extenso) e confere os campos extraídos.

## Publicar na internet (opcional)

O sistema roda em qualquer serviço que execute Node.js com disco persistente. Opções gratuitas ou de baixo custo: Render, Railway ou Fly.io (anexando um volume persistente para `data/` e `uploads/`). Se preferir um banco na nuvem, o SQLite pode ser trocado por PostgreSQL/Supabase gratuitos adaptando `db.js` e as consultas em `server.js`.
