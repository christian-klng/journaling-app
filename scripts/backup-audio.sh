#!/bin/sh
# Verschlüsselte Sicherung der Audiodateien in einen zweiten Bucket, z. B. an einem anderen
# Hetzner-Standort. Läuft nachts als Scheduled Task in Coolify (siehe README).
#
#   sh scripts/backup-audio.sh backup            Bucket sichern, Alt-Stände löschen, schnell prüfen
#   sh scripts/backup-audio.sh check             gründlich prüfen (Prüfsummen), dauert länger
#   sh scripts/backup-audio.sh restore [ziel]    Sicherung zurückspielen, ohne Ziel in den App-Bucket
#
# rclone verschlüsselt Inhalte und Dateinamen, bevor sie den Server verlassen (rclone crypt). Ohne
# BACKUP_PASSPHRASE lässt sich die Sicherung nicht lesen, auch nicht von Hetzner.
#
# Im Sicherungs-Bucket liegen zwei Bereiche:
#   aktuell/                Spiegel des App-Buckets
#   geloescht/JJJJ-MM-TT/   was an diesem Tag im App-Bucket gelöscht oder ersetzt war
# Die Tagesordner werden nach BACKUP_RETENTION_DAYS Tagen endgültig gelöscht. Gelöschte Aufnahmen
# sind also spätestens einen Tag plus BACKUP_RETENTION_DAYS Tage nach der Löschung in der App auch
# aus der Sicherung verschwunden.
set -eu

need() {
  eval "value=\${$1:-}"
  if [ -z "$value" ]; then
    echo "Umgebungsvariable $1 fehlt" >&2
    exit 1
  fi
}

for name in S3_ENDPOINT S3_BUCKET S3_ACCESS_KEY_ID S3_SECRET_ACCESS_KEY \
  BACKUP_S3_ENDPOINT BACKUP_S3_REGION BACKUP_S3_BUCKET BACKUP_PASSPHRASE; do
  need "$name"
done

path_style() {
  if [ "${1:-}" = "true" ]; then echo true; else echo false; fi
}

# App-Bucket (nur lesen beim Sichern, schreiben nur beim Zurückspielen)
export RCLONE_CONFIG_APP_TYPE=s3
export RCLONE_CONFIG_APP_PROVIDER=Other
export RCLONE_CONFIG_APP_ENDPOINT="$S3_ENDPOINT"
export RCLONE_CONFIG_APP_REGION="${S3_REGION:-auto}"
export RCLONE_CONFIG_APP_ACCESS_KEY_ID="$S3_ACCESS_KEY_ID"
export RCLONE_CONFIG_APP_SECRET_ACCESS_KEY="$S3_SECRET_ACCESS_KEY"
RCLONE_CONFIG_APP_FORCE_PATH_STYLE="$(path_style "${S3_FORCE_PATH_STYLE:-}")"
export RCLONE_CONFIG_APP_FORCE_PATH_STYLE

# Sicherungs-Bucket. Ohne eigene Zugangsdaten gelten die des App-Buckets.
export RCLONE_CONFIG_BACKUP_TYPE=s3
export RCLONE_CONFIG_BACKUP_PROVIDER=Other
export RCLONE_CONFIG_BACKUP_ENDPOINT="$BACKUP_S3_ENDPOINT"
export RCLONE_CONFIG_BACKUP_REGION="$BACKUP_S3_REGION"
export RCLONE_CONFIG_BACKUP_ACCESS_KEY_ID="${BACKUP_S3_ACCESS_KEY_ID:-$S3_ACCESS_KEY_ID}"
export RCLONE_CONFIG_BACKUP_SECRET_ACCESS_KEY="${BACKUP_S3_SECRET_ACCESS_KEY:-$S3_SECRET_ACCESS_KEY}"
RCLONE_CONFIG_BACKUP_FORCE_PATH_STYLE="$(path_style "${BACKUP_S3_FORCE_PATH_STYLE:-${S3_FORCE_PATH_STYLE:-}}")"
export RCLONE_CONFIG_BACKUP_FORCE_PATH_STYLE

# Verschlüsselung darüber. Das Passwort geht über stdin an rclone, nicht als Argument, damit es
# nicht in der Prozessliste steht.
export RCLONE_CONFIG_SAFE_TYPE=crypt
export RCLONE_CONFIG_SAFE_REMOTE="backup:$BACKUP_S3_BUCKET"
RCLONE_CONFIG_SAFE_PASSWORD="$(printf '%s' "$BACKUP_PASSPHRASE" | rclone obscure -)"
export RCLONE_CONFIG_SAFE_PASSWORD

# Buckets legt das Skript nicht an, die gibt es schon. Spart die Rechte dafür.
export RCLONE_S3_NO_CHECK_BUCKET=true
# Viele kleine Dateien: mehr parallele Anfragen, Listen in einem Rutsch
export RCLONE_TRANSFERS=16 RCLONE_CHECKERS=16 RCLONE_FAST_LIST=true

source_bucket="app:$S3_BUCKET"
retention_days="${BACKUP_RETENTION_DAYS:-7}"

check() {
  # Vergleicht jede Datei im App-Bucket mit ihrer verschlüsselten Kopie (Größe und Prüfsumme).
  # Lädt dafür jede Datei aus dem App-Bucket einmal herunter, deshalb nur von Hand.
  rclone cryptcheck "$source_bucket" safe:aktuell --one-way
}

backup() {
  today="$(date -u +%F)"
  echo "Sichere $S3_BUCKET nach $BACKUP_S3_BUCKET ($today)"
  # --size-only: Aufnahmen werden nie überschrieben, jede liegt unter einem eigenen Schlüssel.
  # Spart eine Anfrage je Datei für das Änderungsdatum.
  rclone sync "$source_bucket" safe:aktuell --backup-dir "safe:geloescht/$today" --size-only \
    --stats 30s --stats-one-line -v

  cutoff="$(date -u -d "$retention_days days ago" +%F)"
  rclone lsf --dirs-only safe:geloescht 2>/dev/null | while read -r dir; do
    day="${dir%/}"
    if expr "$day" \< "$cutoff" >/dev/null; then
      echo "Lösche Stand $day (älter als $retention_days Tage)"
      rclone purge "safe:geloescht/$day"
    fi
  done

  # Schnelle Prüfung: Jede Datei des App-Buckets liegt in gleicher Größe in der Sicherung.
  # rclone meldet dabei „No common hash found“ als ERROR, weil die verschlüsselte Seite keine
  # Prüfsummen hat. Das ist hier gewollt und wird ausgefiltert, damit das Log nicht täuscht.
  log="$(mktemp)"
  status=0
  rclone check "$source_bucket" safe:aktuell --one-way --size-only >"$log" 2>&1 || status=$?
  grep -v 'No common hash found' "$log" || true
  rm -f "$log"
  if [ "$status" -ne 0 ]; then
    echo "Sicherung unvollständig" >&2
    exit "$status"
  fi
  echo "Sicherung vollständig"
}

restore() {
  target="${1:-$source_bucket}"
  # copy statt sync: Am Ziel wird nichts gelöscht, es kommen nur fehlende Dateien dazu.
  echo "Spiele safe:aktuell nach $target zurück"
  rclone copy safe:aktuell "$target" --stats-one-line -v
  echo "Fertig"
}

case "${1:-}" in
  backup) backup ;;
  check) check ;;
  restore) restore "${2:-}" ;;
  *)
    echo "Aufruf: sh scripts/backup-audio.sh backup | check | restore [ziel]" >&2
    exit 1
    ;;
esac
