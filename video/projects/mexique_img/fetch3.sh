#!/bin/bash
# 3e vague : images restantes de la partie 4, par ordre de priorité (Wikimedia limite fortement le débit)
cd "$(dirname "$0")/../.."
python3 tools/commons.py projects/mexique_img \
 sheinbaum "wiki:en:Claudia Sheinbaum" \
 fox "wiki:en:Vicente Fox" \
 cardenas "wiki:en:Lázaro Cárdenas" \
 cdmx "wiki:en:Mexico City" \
 quake85 "wiki:en:1985 Mexico City earthquake" \
 tlatelolco "wiki:en:Tlatelolco massacre" \
 ezln "wiki:en:Zapatista Army of National Liberation" \
 olymp "wiki:en:1968 Summer Olympics" \
 petroleo "wiki:en:Mexican oil expropriation" \
 peso_mx "File:SPANISH PIECE OF EIGHT, CARLOS IV MEXICO MINT 1805 -8 REALES b - Flickr - woody1778a.jpg"
