# Site estático da ComplexSys servido por nginx com URLs limpas.
# O CSS é compilado no estágio de build a partir do SCSS.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
RUN rm -f /usr/share/nginx/html/*.html
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/index.html /app/servicos.html /app/cases.html /app/contato.html /app/faq.html /app/404.html /usr/share/nginx/html/
COPY --from=build /app/favicon.ico /app/robots.txt /app/sitemap.xml /app/site.webmanifest /usr/share/nginx/html/
COPY --from=build /app/assets/css /usr/share/nginx/html/assets/css
COPY --from=build /app/assets/js /usr/share/nginx/html/assets/js
COPY --from=build /app/assets/images /usr/share/nginx/html/assets/images
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
