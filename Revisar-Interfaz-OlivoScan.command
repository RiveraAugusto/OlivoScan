#!/bin/zsh
cd "$(dirname "$0")" || exit 1
echo "OlivoScan · revisión de la interfaz actual"
echo "Se abrirá http://127.0.0.1:3001 cuando termine la compilación."
echo "Mantén esta Terminal abierta mientras revisas la aplicación."
echo "Los datos y el inicio de sesión siguen usando los servicios configurados."
exec ./Iniciar-OlivoScan.command --interface-only --port 3001
