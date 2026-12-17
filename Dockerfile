# Site estático da ComplexSys servido por nginx com URLs limpas.
# Variáveis de build (no Coolify, marque como "Build Variable"):
#   SITE_URL      domínio público com https, sem barra final. Ex.: https://complexsys.com.br
#                 Preenche canonical, Open Graph, JSON-LD, sitemap e robots.
#   SITE_NOINDEX  "1" para tirar o site do Google (domínio provisório/homologação).

# 1) Compila o CSS a partir do SCSS
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# 2) Publica só os arquivos do site no nginx
FROM nginx:1.27-alpine
ARG SITE_URL=""
ARG SITE_NOINDEX="0"

RUN rm -f /usr/share/nginx/html/*.html && mkdir -p /etc/nginx/extra
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/index.html /app/servicos.html /app/cases.html /app/contato.html /app/faq.html /app/404.html /usr/share/nginx/html/
COPY --from=build /app/favicon.ico /app/robots.txt /app/sitemap.xml /app/site.webmanifest /usr/share/nginx/html/
COPY --from=build /app/assets/css /usr/share/nginx/html/assets/css
COPY --from=build /app/assets/js /usr/share/nginx/html/assets/js
COPY --from=build /app/assets/images /usr/share/nginx/html/assets/images

RUN set -e; cd /usr/share/nginx/html; \
    if [ -n "$SITE_URL" ]; then \
        url="${SITE_URL%/}"; \
        sed -i "s#https://\[PREENCHER-DOMINIO\]#${url}#g" *.html sitemap.xml robots.txt; \
        echo "SITE_URL aplicado: ${url}"; \
    else \
        echo "AVISO: SITE_URL vazio; canonical, Open Graph e sitemap ficam com [PREENCHER-DOMINIO]."; \
    fi; \
    if [ "$SITE_NOINDEX" = "1" ]; then \
        printf 'User-agent: *\nDisallow: /\n' > robots.txt; \
        echo 'add_header X-Robots-Tag "noindex, nofollow" always;' > /etc/nginx/extra/noindex.conf; \
        echo "SITE_NOINDEX=1: site fora dos buscadores."; \
    fi; \
    nginx -t

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
