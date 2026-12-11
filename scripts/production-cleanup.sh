#!/usr/bin/env bash
set -euo pipefail

# Stop the production stack only during low-disk recovery. The compose down
# intentionally does not use --volumes, so database data is preserved.
stop_stack() {
  docker compose -f docker-compose.prod.yml --env-file .env.production down --remove-orphans
}

# Only unused images and build cache are eligible. Never prune volumes.
cleanup() {
  local result=0
  docker image prune -af || result=1
  docker builder prune -af --reserved-space 2GB || result=1
  return "$result"
}

free_kib() {
  df -Pk . | awk 'NR == 2 {print $4}'
}

case "${1:-}" in
  before)
    # Reserve 6 GiB for temporary build layers on the deployment filesystem.
    minimum_kib=$((6 * 1024 * 1024))
    if (( $(free_kib) < minimum_kib )); then
      echo 'Espaço abaixo de 6 GiB; parando a stack e limpando recursos Docker.'
      stop_stack
      cleanup
    fi
    if (( $(free_kib) < minimum_kib )); then
      df -h .
      echo 'Espaço insuficiente para o build (mínimo: 6 GiB livres).' >&2
      exit 1
    fi
    ;;
  after)
    # A cleanup failure must not mark an otherwise successful deploy as failed.
    if ! cleanup; then
      echo 'Aviso: a limpeza Docker não terminou; verificar espaço antes do próximo deploy.' >&2
    fi
    ;;
  *)
    echo 'Uso: bash scripts/production-cleanup.sh before|after' >&2
    exit 2
    ;;
esac

df -h .
