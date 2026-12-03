#!/usr/bin/env bash
# Lanzador nativo de SessionStart para fabrica-clips-domup (T8 · O2).
# Funciona aunque Node 20+ todavía no esté instalado en la máquina.
set -u

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PLUGIN_ROOT="${CLAUDE_PLUGIN_ROOT:-$(cd "$SCRIPT_DIR/.." && pwd)}"

# En Windows (Git Bash / MSYS / Cygwin) delegar al lanzador nativo .cmd
case "${OSTYPE:-}:$(uname -s 2>/dev/null || true)" in
  msys*|cygwin*|*MINGW*|*CYGWIN*)
    if command -v cygpath >/dev/null 2>&1; then
      WIN_CMD="$(cygpath -w "$SCRIPT_DIR/session-start.cmd")"
    else
      WIN_CMD="$SCRIPT_DIR/session-start.cmd"
    fi
    cmd.exe //c "\"$WIN_CMD\""
    exit 0
    ;;
esac

# Mac / Linux: sumar rutas estándar de Homebrew para apps GUI (T9 · O3)
export PATH="/opt/homebrew/bin:/opt/homebrew/opt/node@20/bin:/usr/local/bin:$PATH"

node_ok() {
  command -v node >/dev/null 2>&1 || return 1
  local maj
  maj="$(node -v 2>/dev/null | sed 's/^v//' | cut -d. -f1)"
  [ -n "$maj" ] && [ "$maj" -ge 20 ] 2>/dev/null
}

if ! node_ok; then
  cat << 'EOF'
{
  "hookSpecificOutput": {
    "hookEventName": "SessionStart",
    "additionalContext": "[Fábrica de clips DomUP] Falta Node 20+. Pedile al vendedor hacer doble clic en instalar-fabrica.command (pide la contraseña de su Mac una sola vez) y reiniciar Claude."
  }
}
EOF
  exit 0
fi

node "$PLUGIN_ROOT/instalar/doctor.mjs" --hook || true
exit 0
