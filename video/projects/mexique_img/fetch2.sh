#!/bin/bash
# 2e vague (après fetch.sh) : images complémentaires
cd "$(dirname "$0")/../.."
while pgrep -f "mexique_img/fetch.sh" >/dev/null; do sleep 20; done
python3 tools/commons.py projects/mexique_img \
  peso_mx "File:SPANISH PIECE OF EIGHT, CARLOS IV MEXICO MINT 1805 -8 REALES b - Flickr - woody1778a.jpg"
