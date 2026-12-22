#!/usr/bin/env bash
# Creates a local certificate authority (mkcert) and a certificate for this Mac's LAN IP.
# Usage: npm run certs            (uses the Wi-Fi IP)
#        bash scripts/setup-certs.sh 192.168.1.30
set -euo pipefail
cd "$(dirname "$0")/.."

command -v mkcert >/dev/null || brew install mkcert

IP="${1:-$(ipconfig getifaddr en0 || true)}"
if [[ -z "$IP" ]]; then echo "Could not find the LAN IP; pass it as an argument." >&2; exit 1; fi
SSLIP="${IP//./-}.sslip.io"

mkdir -p certs
# Creates the CA on first run (in "$(mkcert -CAROOT)") and signs a cert for these names.
mkcert -cert-file certs/cert.pem -key-file certs/key.pem "$IP" "$SSLIP" localhost 127.0.0.1
# Copy ONLY the public CA certificate (never rootCA-key.pem) so the tablet can download it.
cp "$(mkcert -CAROOT)/rootCA.pem" certs/rootCA.pem

echo
echo "Done. Certificate valid for: $IP, $SSLIP, localhost"
echo "Next: npm start, then on the tablet open http://$IP:8080/ to install the CA."
echo "(Optional, to trust it in this Mac's browsers too: mkcert -install)"
