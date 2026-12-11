# VM Oracle Linux

Este guia define o fluxo correto para a VM de producao da plataforma.

## Diretriz

- ambiente local: `Docker`
- VM Oracle Linux: `Docker`
- CI/CD: `Docker`

O projeto nao deve depender de `Podman`.

## Provisionamento da VM

O provisionamento da instancia deve acontecer uma vez, no bootstrap da VM, usando:

- [cloud-init.yaml](./cloud-init.yaml)

Esse arquivo prepara a Oracle Linux para o padrao do projeto:

- instala `git` e `curl`
- instala `Docker Engine`
- instala o plugin `docker compose`
- remove `podman-docker`, para evitar alias de `docker -> podman`
- habilita o servico do Docker
- instala `nvm`
- instala `Node.js 22`
- instala `pnpm 11.19.0`
- cria `/home/opc/niar/plataforma`

## Como usar o cloud-init

Na criacao da VM na Oracle, informar o conteudo de [cloud-init.yaml](./cloud-init.yaml) no campo de dados de inicializacao da instancia.

Depois que a VM subir pela primeira vez:

1. acessar a VM por SSH
2. encerrar e abrir a sessao novamente, para aplicar o grupo `docker` ao usuario `opc`
3. validar:

```bash
docker --version
docker compose version
docker info
node --version
pnpm --version
```

O `docker --version` nao pode mencionar `Podman`.

## Primeira validacao manual

Depois de provisionar a VM:

```bash
mkdir -p /home/opc/niar/plataforma
cd /home/opc/niar/plataforma
```

Em seguida:

1. copiar o repositorio
2. criar `.env.production`
3. rodar:

```bash
pnpm install --frozen-lockfile
pnpm prod:deploy
```

## Fluxo do GitHub Actions

Depois que a VM ja estiver provisionada corretamente, o workflow de deploy passa a fazer apenas:

1. sincronizar o repositório por `rsync`
2. recriar `.env.production` a partir do secret `PRODUCTION_ENV_FILE`
3. ativar `Node 22` via `nvm`
4. rodar `pnpm install --frozen-lockfile`
5. rodar `pnpm prod:deploy`

Ou seja: o workflow faz deploy da aplicacao, nao provisionamento da VM.

## Portas

- `80`: publica o proxy reverso
- `127.0.0.1:5432`: Postgres restrito ao host da VM

O banco nao deve ficar exposto publicamente.

## Migracao de uma VM antiga com Podman

Se a VM ja foi usada com `Podman` antes desta padronizacao:

1. parar e remover os containers antigos do Podman
2. garantir que nenhuma porta importante ainda esteja ocupada
3. validar que `docker --version` agora aponta para Docker real
4. so depois executar o primeiro deploy com a stack nova

## Limpeza automática no deploy

A VM de produção possui disco limitado. Como o deploy constrói várias imagens Docker no próprio host, o build precisa de espaço temporário para camadas intermediárias além do espaço ocupado pela stack em execução. Por isso, o workflow verifica o filesystem do projeto antes da instalação e usa 6 GiB livres como reserva mínima inicial. Esse valor não representa a capacidade total necessária para todo build; é um limite operacional para evitar iniciar um deploy que já não tenha espaço suficiente.

Quando o espaço fica abaixo de 6 GiB, o script encerra a stack com `docker compose down --remove-orphans` e limpa imagens não utilizadas e cache de build. O comando não usa `--volumes`, portanto os volumes do PostgreSQL são preservados. Depois da limpeza, o espaço é verificado novamente; se continuar abaixo do mínimo, o deploy é interrompido antes do build.

Depois de `prod:deploy` aguardar os serviços iniciarem (e healthchecks quando disponíveis), a mesma limpeza é executada. Uma falha nessa limpeza gera aviso sem invalidar o deploy concluído. Fora da recuperação por falta de espaço, a limpeza não derruba containers; volumes nunca são removidos. Cache ainda em uso não é elegível para limpeza.

O script é `scripts/production-cleanup.sh`; seus testes isolados podem ser executados com `node --test scripts/tests/production-cleanup.test.mjs`.
