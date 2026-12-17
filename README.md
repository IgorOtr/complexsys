# ComplexSys: site institucional

Site estático (HTML, SCSS, JS sem jQuery) da ComplexSys, baseado no template Agenio.

Rotas: `/`, `/servicos`, `/cases`, `/contato`, `/faq`. Endereços com `.html` redirecionam (301) para a rota limpa.

## Desenvolvimento

```bash
npm install
npm run build   # compila assets/scss/style.scss em assets/css/style.css
npm run dev     # http://localhost:4173, com as mesmas regras de rota do nginx
npm run watch   # recompila o CSS a cada alteração no SCSS
```

O tema da marca está em `assets/scss/_complexsys.scss`. O `assets/css/style.css` é gerado pelo build.

Header e rodapé estão repetidos em cada página HTML: ao mudar um link do menu, altere as cinco páginas.

## Estrutura

| Caminho | Conteúdo |
|---|---|
| `index.html`, `servicos.html`, `cases.html`, `contato.html`, `faq.html`, `404.html` | Páginas |
| `assets/scss/` | SCSS do template + `_complexsys.scss` |
| `assets/js/main.js` | Menu mobile, FAQ, animações e formulário |
| `deploy/nginx.conf` | Rotas limpas, 404, gzip, cache e headers |
| `scripts/dev-server.mjs` | Servidor local com as regras do nginx |
| `Dockerfile`, `docker-compose.yml` | Imagem de produção (nginx) |

## Deploy

Coolify com GitHub App: veja [docs/DEPLOY-COOLIFY.md](docs/DEPLOY-COOLIFY.md).
