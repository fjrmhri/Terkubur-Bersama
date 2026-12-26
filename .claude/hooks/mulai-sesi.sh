#!/usr/bin/env bash
# Hanya bekerja di sesi cloud: memasang identitas git pemilik repo dan dependensi.
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

nama="fjrmhri"
email="132055200+fjrmhri@users.noreply.github.com"

git config user.name "$nama"
git config user.email "$email"

if [ -n "${CLAUDE_ENV_FILE:-}" ]; then
  {
    echo "export GIT_AUTHOR_NAME='$nama'"
    echo "export GIT_AUTHOR_EMAIL='$email'"
    echo "export GIT_COMMITTER_NAME='$nama'"
    echo "export GIT_COMMITTER_EMAIL='$email'"
  } >> "$CLAUDE_ENV_FILE"
fi

folder_hook="$(git rev-parse --git-path hooks)"
if mkdir -p "$folder_hook" && install -m 755 .claude/hooks/commit-msg "$folder_hook/commit-msg"; then
  penjaga="terpasang"
else
  penjaga="GAGAL dipasang"
fi

if [ -f package-lock.json ] && [ ! -d node_modules ]; then
  npm ci --no-audit --no-fund >&2 || echo "npm ci gagal, jalankan manual."
fi

echo "Identitas git sesi ini: $nama <$email>. Penjaga commit: $penjaga. Ikuti .claude/rules/identitas-git.md."
exit 0
