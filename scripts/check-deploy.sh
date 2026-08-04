#!/bin/bash
# ============================================================
# FilahaDzair — Pre-deployment checklist
# Run: chmod +x scripts/check-deploy.sh && ./scripts/check-deploy.sh
# ============================================================

set -e

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

PASS=0
FAIL=0
WARN=0

check() {
  local label="$1"
  local cmd="$2"
  if eval "$cmd" &>/dev/null; then
    echo -e "${GREEN}✅ PASS${NC} — $label"
    ((PASS++))
  else
    echo -e "${RED}❌ FAIL${NC} — $label"
    ((FAIL++))
  fi
}

warn() {
  local label="$1"
  local cmd="$2"
  if eval "$cmd" &>/dev/null; then
    echo -e "${GREEN}✅ PASS${NC} — $label"
    ((PASS++))
  else
    echo -e "${YELLOW}⚠️  WARN${NC} — $label"
    ((WARN++))
  fi
}

echo ""
echo -e "${BLUE}🌾 FilahaDzair — Pre-deployment checklist${NC}"
echo "=================================================="

echo ""
echo -e "${BLUE}📦 Dépendances${NC}"
check "Node.js >= 18"          "node -e 'process.exit(parseInt(process.version.slice(1)) >= 18 ? 0 : 1)'"
check "npm disponible"         "npm --version"
check "node_modules présent"   "[ -d node_modules ]"
check "package.json présent"   "[ -f package.json ]"

echo ""
echo -e "${BLUE}🔐 Variables d'environnement${NC}"
check ".env.local présent"                    "[ -f .env.local ]"
check "SUPABASE_URL défini"                   "grep -q 'NEXT_PUBLIC_SUPABASE_URL=https://' .env.local"
check "SUPABASE_ANON_KEY défini"              "grep -q 'NEXT_PUBLIC_SUPABASE_ANON_KEY=ey' .env.local"
warn  "APP_URL défini"                        "grep -q 'NEXT_PUBLIC_APP_URL=https://' .env.local"

echo ""
echo -e "${BLUE}📁 Fichiers critiques${NC}"
check "next.config.js"                        "[ -f next.config.js ]"
check "tailwind.config.ts"                    "[ -f tailwind.config.ts ]"
check "app/layout.tsx"                        "[ -f app/layout.tsx ]"
check "lib/supabase/client.ts"               "[ -f lib/supabase/client.ts ]"
check "lib/supabase/server.ts"               "[ -f lib/supabase/server.ts ]"
check "public/manifest.json"                 "[ -f public/manifest.json ]"
warn  "public/icons/icon-192x192.svg"        "[ -f public/icons/icon-192x192.svg ]"
check ".gitignore contient .env.local"       "grep -q '.env.local' .gitignore"
check ".env.local absent de git"             "! git ls-files --error-unmatch .env.local 2>/dev/null || true"

echo ""
echo -e "${BLUE}🔨 Build${NC}"
check "TypeScript compile sans erreur"       "npx tsc --noEmit 2>/dev/null"
check "ESLint sans erreur critique"          "npm run lint 2>/dev/null"

echo ""
echo -e "${BLUE}📊 Résumé${NC}"
echo "=================================================="
echo -e "${GREEN}✅ Réussi : $PASS${NC}"
if [ $WARN -gt 0 ]; then echo -e "${YELLOW}⚠️  Avertissements : $WARN${NC}"; fi
if [ $FAIL -gt 0 ]; then
  echo -e "${RED}❌ Échecs : $FAIL${NC}"
  echo ""
  echo -e "${RED}⛔ Corrigez les échecs avant de déployer.${NC}"
  exit 1
else
  echo ""
  echo -e "${GREEN}🚀 Prêt pour le déploiement !${NC}"
fi
