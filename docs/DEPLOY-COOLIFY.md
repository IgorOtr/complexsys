# Deploy no Coolify (GitHub App)

O site é publicado a partir do repositório **github.com/IgorOtr/complexsys**, branch `main`.
O Coolify builda o `Dockerfile` da raiz: compila o CSS e sobe um nginx com as rotas limpas
(`/`, `/servicos`, `/cases`, `/contato`, `/faq`).

## 1. Conectar o GitHub App

Se o Coolify ainda não tem um GitHub App para a conta **IgorOtr**:

1. No Coolify, abra **Sources → + Add → GitHub App**.
2. Dê um nome (ex.: `igorotr-github`) e clique em **Register Now**. O GitHub abre para criar o App.
3. Na instalação do App no GitHub, escolha **Only select repositories** e marque `IgorOtr/complexsys`.

Se o App já existe, só inclua o repositório: GitHub → **Settings → Applications → Installed GitHub Apps → (o App do Coolify) → Configure → Repository access** → adicione `complexsys`.

## 2. Criar o recurso

1. **Projects →** escolha o projeto/ambiente → **+ New → Private Repository (with GitHub App)**.
2. Selecione o GitHub App, o repositório `IgorOtr/complexsys` e o branch `main`.
3. Configure:

| Campo | Valor |
|---|---|
| Build Pack | **Dockerfile** |
| Base Directory | `/` |
| Dockerfile Location | `/Dockerfile` |
| Ports Exposes | `80` |
| Ports Mappings | *(vazio: não publique portas no host)* |

> Alternativa: Build Pack **Docker Compose** usando `/docker-compose.yml`. Nesse caso, o domínio vai no serviço `web`.

## 3. Domínio e HTTPS

Em **Configuration → General → Domains**, informe o domínio com `https://`, por exemplo:

```
https://complexsys.com.br,https://www.complexsys.com.br
```

O Coolify emite o certificado (Let's Encrypt) automaticamente. Para redirecionar `www` para o domínio principal, use **Direction: Redirect to non-www** (ou o equivalente da sua versão).

No DNS, aponte `@` e `www` (registro **A**) para o IP do servidor do Coolify.

Sem domínio ainda? Use o domínio provisório que o Coolify gera (sslip.io) e ative `SITE_NOINDEX=1` (abaixo).

## 4. Variáveis de ambiente

Em **Environment Variables**, crie as duas variáveis marcando **Build Variable** (elas são usadas durante o build):

| Variável | Exemplo | Para quê |
|---|---|---|
| `SITE_URL` | `https://complexsys.com.br` | Preenche canonical, Open Graph, JSON-LD, `sitemap.xml` e `robots.txt`. Sem barra no final. |
| `SITE_NOINDEX` | `0` | `1` tira o site do Google (`robots.txt` bloqueia tudo e o nginx envia `X-Robots-Tag: noindex`). Use em domínio provisório. |

Se `SITE_URL` ficar vazio, o build avisa no log e as tags de SEO continuam com `[PREENCHER-DOMINIO]`.

## 5. Deploy

1. Clique em **Deploy**. No log do build devem aparecer `SITE_URL aplicado: ...` e `nginx: configuration file ... test is successful`.
2. Em **Configuration → Advanced**, deixe **Auto Deploy** ligado: cada push no `main` do GitHub dispara um novo deploy pelo webhook do GitHub App.
3. O health check já está no `Dockerfile` (requisição em `/` a cada 30 s).

## 6. Conferir

Troque o domínio e rode:

```bash
for p in / /servicos /cases /contato /faq /servicos.html /index.html /nao-existe; do
  printf "%-16s " "$p"; curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" "https://complexsys.com.br$p"
done
```

Esperado: `200` nas cinco rotas, `301` de `/servicos.html` para `/servicos` e de `/index.html` para `/`, e `404` na rota inexistente.

Confira também `https://complexsys.com.br/sitemap.xml` (URLs com o domínio real) e o código-fonte da home (`<link rel="canonical">`).

## 7. Enviar atualizações

O site vive em `Pessoais/complexsys` dentro do repositório geral `Projects`. Depois de commitar lá, envie só esta pasta para o GitHub (o Coolify faz o deploy sozinho):

```bash
cd /Users/igorotero/Documents/Projects
git subtree push --prefix=Pessoais/complexsys https://github.com/IgorOtr/complexsys.git main
```

## Antes de publicar

Ainda há placeholders `[PREENCHER]` no conteúdo: e-mail, WhatsApp, endereço, CNPJ, LinkedIn, Instagram e o endpoint do formulário (`data-endpoint` no `<form id="diagnostico-form">`, em `index.html` e `contato.html`). Sem endpoint, o formulário só mostra a confirmação na tela e **não envia os dados**.
