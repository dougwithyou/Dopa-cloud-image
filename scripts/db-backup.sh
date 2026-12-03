#!/usr/bin/env bash
# Respaldo de la base de datos de Supabase, cifrado y guardado en Cloudflare R2.
# Lo corre .github/workflows/db-backup.yml cada semana. El repo es público:
# nada de este script imprime datos ni secretos, y el respaldo nunca se guarda
# en GitHub, solo cifrado en R2.
#
# Variables (secretos de GitHub Actions):
#   SUPABASE_DB_URL        cadena de conexión "Session pooler" de Supabase
#   BACKUP_PASSPHRASE      contraseña para cifrar (guárdala también fuera de GitHub)
#   R2_ACCOUNT_ID, R2_BACKUP_BUCKET, R2_BACKUP_ACCESS_KEY_ID, R2_BACKUP_SECRET_ACCESS_KEY
#   BACKUP_KEEP            cuántos respaldos conservar (por defecto 12)
set -euo pipefail

: "${SUPABASE_DB_URL:?falta SUPABASE_DB_URL}"
: "${BACKUP_PASSPHRASE:?falta BACKUP_PASSPHRASE}"
: "${R2_ACCOUNT_ID:?falta R2_ACCOUNT_ID}"
: "${R2_BACKUP_BUCKET:?falta R2_BACKUP_BUCKET}"
: "${R2_BACKUP_ACCESS_KEY_ID:?falta R2_BACKUP_ACCESS_KEY_ID}"
: "${R2_BACKUP_SECRET_ACCESS_KEY:?falta R2_BACKUP_SECRET_ACCESS_KEY}"
KEEP="${BACKUP_KEEP:-12}"

export AWS_ACCESS_KEY_ID="$R2_BACKUP_ACCESS_KEY_ID"
export AWS_SECRET_ACCESS_KEY="$R2_BACKUP_SECRET_ACCESS_KEY"
export AWS_DEFAULT_REGION=auto
# R2 no acepta los checksums que el AWS CLI agrega por defecto.
export AWS_REQUEST_CHECKSUM_CALCULATION=WHEN_REQUIRED
export AWS_RESPONSE_CHECKSUM_VALIDATION=WHEN_REQUIRED
ENDPOINT="https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"
s3() { aws s3 --endpoint-url "$ENDPOINT" "$@"; }

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
STAMP="$(date -u +%Y-%m-%dT%H%MZ)"
DIR="$WORK/hidopa-db-$STAMP"
mkdir -p "$DIR"

# 1. Volcado: roles, estructura y datos (método recomendado por Supabase).
supabase db dump --db-url "$SUPABASE_DB_URL" -f "$DIR/roles.sql" --role-only
supabase db dump --db-url "$SUPABASE_DB_URL" -f "$DIR/schema.sql"
supabase db dump --db-url "$SUPABASE_DB_URL" -f "$DIR/data.sql" --use-copy --data-only

# 2. Comprobar que no salió vacío.
for f in roles schema data; do
  [ -s "$DIR/$f.sql" ] || { echo "El archivo $f.sql salió vacío" >&2; exit 1; }
done
grep -q "CREATE TABLE" "$DIR/schema.sql" || { echo "schema.sql no tiene tablas" >&2; exit 1; }
grep -q "^COPY " "$DIR/data.sql" || { echo "data.sql no tiene datos" >&2; exit 1; }

# 3. Comprimir y cifrar (AES-256). Sin la contraseña no se puede abrir.
tar -C "$WORK" -czf "$WORK/backup.tar.gz" "$(basename "$DIR")"
gpg --batch --yes --quiet --pinentry-mode loopback --passphrase-fd 0 \
  --symmetric --cipher-algo AES256 -o "$WORK/backup.tar.gz.gpg" "$WORK/backup.tar.gz" <<<"$BACKUP_PASSPHRASE"
SIZE="$(du -h "$WORK/backup.tar.gz.gpg" | cut -f1)"

# 4. Subir a R2.
KEY="db/$STAMP/hidopa-db-$STAMP.tar.gz.gpg"
s3 cp --only-show-errors "$WORK/backup.tar.gz.gpg" "s3://$R2_BACKUP_BUCKET/$KEY"
echo "Respaldo guardado: $KEY ($SIZE)"

# 5. Conservar solo los últimos $KEEP respaldos.
mapfile -t ALL < <(s3 ls "s3://$R2_BACKUP_BUCKET/db/" | awk '$1 == "PRE" { print $2 }' | sed 's#/$##' | sort)
DELETE=$(( ${#ALL[@]} - KEEP ))
if [ "$DELETE" -gt 0 ]; then
  for old in "${ALL[@]:0:$DELETE}"; do
    s3 rm --only-show-errors --recursive "s3://$R2_BACKUP_BUCKET/db/$old/"
    echo "Respaldo viejo borrado: db/$old"
  done
fi
echo "Respaldos guardados: $(( ${#ALL[@]} - (DELETE > 0 ? DELETE : 0) ))"
