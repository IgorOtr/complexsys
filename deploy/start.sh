#!/bin/sh
# Sobe o PHP-FPM (envio do formulário) em segundo plano e o nginx como processo principal.
set -e
php-fpm -D
exec nginx -g 'daemon off;'
