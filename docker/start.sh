#!/bin/sh
# Starts the container: prepares the configuration, updates the tables and serves the application
set -e

# Render generates the key without the prefix that Laravel expects
case "$APP_KEY" in
    '') echo "APP_KEY is missing." >&2; exit 1 ;;
    base64:*) ;;
    *) export APP_KEY="base64:$APP_KEY" ;;
esac
export APP_URL="${APP_URL:-$RENDER_EXTERNAL_URL}"

php artisan config:cache
# It only adds what is missing: it never deletes the saved data
php artisan migrate --force
chown -R www-data:www-data storage bootstrap/cache

sed -i "s/^Listen .*/Listen ${PORT:-10000}/" /etc/apache2/ports.conf
exec apache2-foreground
