#!/usr/bin/env bash
# Installs or updates the application on alwaysdata. Run it on the server:
#   bash scripts/deploy-alwaysdata.sh [branch]
set -euo pipefail

fail() { echo "ERROR: $*" >&2; exit 1; }

create_env() {
    local account database username password key content
    echo "First installation. The answers are only saved in .env, on this server."
    read -rp "alwaysdata account name: " account
    [[ $account =~ ^[a-z0-9-]+$ ]] || fail "That account name isn't valid."
    read -rp "Database name [${account}_football]: " database
    database=${database:-${account}_football}
    read -rp "Database user [$account]: " username
    username=${username:-$account}
    [[ $database$username =~ ^[A-Za-z0-9_-]+$ ]] || fail "The database name or user isn't valid."
    read -rsp "Password of the database user (it isn't shown): " password
    echo
    [[ -n $password && $password != *[\'\\]* ]] || fail "The password can't be empty or contain ' or \\"

    DB_TEST_DSN="mysql:host=mysql-$account.alwaysdata.net;dbname=$database" \
    DB_TEST_USER=$username DB_TEST_PASSWORD=$password php -r '
        try {
            new PDO(getenv("DB_TEST_DSN"), getenv("DB_TEST_USER"), getenv("DB_TEST_PASSWORD"));
        } catch (PDOException $e) {
            fwrite(STDERR, $e->getMessage().PHP_EOL);
            exit(1);
        }' || fail "Can't connect to the database. Check its name, user, password and permissions."

    key="base64:$(php -r 'echo base64_encode(random_bytes(32));')"
    content=$(< .env.production.example)
    # Quoted, so that bash doesn't give & a special meaning
    content=${content//__APP_KEY__/"$key"}
    content=${content//__ACCOUNT__/"$account"}
    content=${content//__DB_DATABASE__/"$database"}
    content=${content//__DB_USERNAME__/"$username"}
    content=${content//__DB_PASSWORD__/"$password"}
    (umask 077 && printf '%s\n' "$content" > .env)
    echo ".env created."
}

# Everything is in a function because the update replaces this file while it runs
main() {
    local branch=${1:-main}
    cd "$(dirname "${BASH_SOURCE[0]}")/.."

    php -r 'exit(PHP_VERSION_ID >= 80400 ? 0 : 1);' || fail "PHP 8.4 or later is needed. Change it in Environment > PHP."
    command -v composer > /dev/null || fail "Composer isn't available."
    git diff --quiet HEAD || fail "There are changes in the files of the server. Check them with: git status"

    git fetch --quiet --depth 1 origin "$branch"

    if [[ -f vendor/autoload.php && -f .env ]]; then
        trap 'echo "The update failed. The site stays in maintenance mode: fix the error and run this script again." >&2' ERR
        php artisan down --retry=30
    fi

    git checkout --quiet --detach FETCH_HEAD
    [[ -f .env ]] || create_env

    composer install --no-dev --no-interaction --no-progress --prefer-dist --optimize-autoloader
    # It only adds what is missing: it never deletes the saved data
    php artisan migrate --force
    php artisan optimize
    php artisan up

    echo "Deployed: $(git log -1 --format='%h %s')"
}

main "$@"
exit
