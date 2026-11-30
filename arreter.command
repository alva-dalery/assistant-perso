#!/bin/bash

clear
echo "========================================================"
echo "   🛑 Arrêt d'Alfred                                   "
echo "========================================================"

PID=$(lsof -ti :3000)

if [ -z "$PID" ]; then
    echo "ℹ️  Aucun serveur Alfred n'est actif sur le port 3000."
else
    echo "Fermeture du processus Alfred (PID: $PID)..."
    kill -9 $PID 2>/dev/null
    echo "✅ Alfred a été arrêté avec succès."
fi

echo ""
sleep 1.5

