#!/bin/bash

# =====================================================================
#  Alfred — Configurer la connexion Gmail (IMAP + SMTP)
#  Double-cliquez sur ce fichier, répondez aux deux questions, c'est fini.
# =====================================================================

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR"

clear
echo "========================================================"
echo "   ✉️  Connexion Gmail — Alfred"
echo "========================================================"
echo ""
echo "Il vous faut un MOT DE PASSE D'APPLICATION Google"
echo "(16 caractères), pas votre mot de passe habituel :"
echo "  https://myaccount.google.com/apppasswords"
echo ""
echo "--------------------------------------------------------"

# --- Adresse e-mail ---------------------------------------------------
read -r -p "1) Adresse Gmail complète (ex. prenom@gmail.com) : " GM_USER
GM_USER="$(printf '%s' "$GM_USER" | tr -d '[:space:]')"

if [ -z "$GM_USER" ]; then
    echo "❌ Aucune adresse saisie. Rien n'a été modifié."
    read -r -p "Appuyez sur Entrée pour fermer..."
    exit 1
fi

case "$GM_USER" in
    *@*.*) ;;
    *) echo "❌ « $GM_USER » ne ressemble pas à une adresse e-mail. Rien n'a été modifié."
       read -r -p "Appuyez sur Entrée pour fermer..."
       exit 1 ;;
esac

# --- Mot de passe d'application (saisie invisible) --------------------
read -r -s -p "2) Mot de passe d'application (16 caractères, invisible) : " GM_PASS
echo ""
GM_PASS="$(printf '%s' "$GM_PASS" | tr -d '[:space:]')"

if [ -z "$GM_PASS" ]; then
    echo "❌ Aucun mot de passe saisi. Rien n'a été modifié."
    read -r -p "Appuyez sur Entrée pour fermer..."
    exit 1
fi

if [ ${#GM_PASS} -ne 16 ]; then
    echo "⚠️  Attention : ${#GM_PASS} caractères au lieu de 16. Un mot de passe"
    echo "   d'application Google fait toujours 16 caractères (hors espaces)."
    read -r -p "Continuer quand même ? [o/N] " GO
    case "$GO" in
        o|O|oui|OUI) ;;
        *) echo "Annulé."; read -r -p "Appuyez sur Entrée pour fermer..."; exit 1 ;;
    esac
fi

# --- Écriture dans .env.local (valeurs passées par l'environnement) ----
if [ ! -f .env.local ]; then
    cp .env.example .env.local 2>/dev/null || : > .env.local
fi

GM_USER="$GM_USER" GM_PASS="$GM_PASS" awk '
    /^GMAIL_USER=/         { print "GMAIL_USER=" ENVIRON["GM_USER"]; next }
    /^GMAIL_APP_PASSWORD=/ { print "GMAIL_APP_PASSWORD=" ENVIRON["GM_PASS"]; next }
    { print }
' .env.local > .env.local.tmp

# Si les clés n'existaient pas encore, on les ajoute à la fin.
grep -q '^GMAIL_USER=' .env.local.tmp || printf 'GMAIL_USER=%s\n' "$GM_USER" >> .env.local.tmp
grep -q '^GMAIL_APP_PASSWORD=' .env.local.tmp || printf 'GMAIL_APP_PASSWORD=%s\n' "$GM_PASS" >> .env.local.tmp

mv .env.local.tmp .env.local
chmod 600 .env.local

echo ""
echo "✅ Identifiants écrits dans .env.local"
echo "   Adresse          : $GM_USER"
echo "   Mot de passe     : ${#GM_PASS} caractères"
echo ""

# --- Test immédiat si le serveur tourne ---------------------------------
if lsof -Pi :3000 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo "⏳ Test de la connexion Gmail (IMAP)..."
    sleep 3
    STATUS="$(curl -s --max-time 30 http://localhost:3000/api/gmail/status)"
    echo "   $STATUS"
    echo ""
    case "$STATUS" in
        *'"imap":"ok"'*|*'"configured":true'*)
            echo "🎉 Gmail est connecté. Rechargez l'application (⌘R) et cliquez sur « Synchroniser »." ;;
        *)
            echo "⚠️  Le serveur répond mais Gmail refuse encore la connexion."
            echo "    Vérifiez que la validation en deux étapes est activée et que le"
            echo "    mot de passe d'application vient bien de https://myaccount.google.com/apppasswords"
            echo "    (un mot de passe d'application révoqué est refusé par Gmail)." ;;
    esac
else
    echo "ℹ️  Le serveur n'est pas démarré : lancez « lancer.command » pour démarrer"
    echo "   l'application, puis cliquez sur « Synchroniser » dans l'onglet Emails."
fi

# --- Vidage des variables sensibles ------------------------------------
GM_PASS=""

echo ""
read -r -p "Appuyez sur Entrée pour fermer cette fenêtre..."
