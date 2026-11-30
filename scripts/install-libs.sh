#!/usr/bin/env bash
set -euo pipefail

# Format: "folder_name|remote_name|repo_url|branch"
LIBS=(
    "auth|lib-auth|https://github.com/KhoiriTahmid/libs-auth.git|main"
    "user-role|lib-user-role|https://github.com/KhoiriTahmid/libs-user-role.git|main"
    "utils|lib-utils|https://github.com/KhoiriTahmid/libs-utils.git|main"
    "mail|lib-mail|https://github.com/KhoiriTahmid/libs-mail.git|main"
)

TARGET="${1:-all}"

# 1. Pastikan working tree bersih sebelum git subtree berjalan
if [ -n "$(git status --porcelain)" ]; then
    echo "[ERROR] Working tree belum bersih. Commit atau stash perubahan dulu sebelum menjalankan skrip ini."
    exit 1
fi

# 2. Setup remote & jalankan subtree add / pull (One-Way)
for entry in "${LIBS[@]}"; do
    IFS="|" read -r name remote url branch <<< "$entry"

    if [ "$TARGET" != "all" ] && [ "$TARGET" != "$name" ]; then
    continue
    fi

    if ! git remote get-url "$remote" >/dev/null 2>&1; then
    echo "[INFO] Menambahkan remote $remote -> $url"
    git remote add "$remote" "$url"
    fi

    if [ -d "libs/$name" ]; then
    echo "[INFO] Pulling update untuk libs/$name..."
    git subtree pull --prefix="libs/$name" "$remote" "$branch" --squash
    else
    echo "[INFO] Menambahkan libs/$name untuk pertama kali..."
    git subtree add --prefix="libs/$name" "$remote" "$branch" --squash
    fi
done

# 3. Salin migrations & seeders dari libs/* (tanpa menimpa file yang sudah ada)
mkdir -p resources/sql/migrations resources/sql/seeders
for entry in "${LIBS[@]}"; do
    IFS="|" read -r name remote url branch <<< "$entry"

    if [ "$TARGET" != "all" ] && [ "$TARGET" != "$name" ]; then
    continue
    fi

    if [ -d "libs/$name/migrations" ]; then
    cp -n "libs/$name/migrations/"*.js resources/sql/migrations/ 2>/dev/null || true
    fi
    if [ -d "libs/$name/seeders" ]; then
    cp -n "libs/$name/seeders/"*.js resources/sql/seeders/ 2>/dev/null || true
    fi
done

echo "[DONE] Selesai. Jalankan 'git status' untuk cek apakah ada migration/seeder baru yang disalin."

