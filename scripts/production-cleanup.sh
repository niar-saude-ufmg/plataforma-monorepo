#!/usr/bin/env bash
set -euo pipefail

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

report_usage() {
  echo 'Uso de disco do host:'
  df -h . || true
  echo 'Uso de imagens, containers e cache Docker:'
  docker system df || true
}

case "${1:-}" in
  before)
    # Reserve 6 GiB for temporary build layers on the deployment filesystem.
    minimum_kib=$((6 * 1024 * 1024))
    report_usage
    if (( $(free_kib) < minimum_kib )); then
      echo 'Espaço abaixo de 6 GiB; limpando imagens sem uso e cache Docker sem interromper a stack.'
      cleanup
      report_usage
    fi
    if (( $(free_kib) < minimum_kib )); then
      df -h .
      echo 'Espaço abaixo do mínimo recomendado após a limpeza normal; o deploy tentará o build e só acionará a recuperação se houver erro de espaço.' >&2
    fi
    ;;
  after)
    # A cleanup failure must not mark an otherwise successful deploy as failed.
    report_usage
    if ! cleanup; then
      echo 'Aviso: a limpeza Docker não terminou; verificar espaço antes do próximo deploy.' >&2
    fi
    report_usage
    ;;
  *)
    echo 'Uso: bash scripts/production-cleanup.sh before|after' >&2
    exit 2
    ;;
esac

df -h .
