#!/usr/bin/env python3
"""Génère app/src/main/assets/data.json.

Usage : generer.py static_data.json translations.json
Les deux fichiers viennent de https://assets.clashk.ing/ (données du jeu, projet ClashKing).
Le script s'arrête si une armée ne remplit pas exactement les camps ou utilise une unité non débloquée.
"""
import json, pathlib, re, sys
from armees import A, CAP, SORTS
from plans import P

d = json.load(open(sys.argv[1])); tr = json.load(open(sys.argv[2]))
sortie = pathlib.Path(__file__).parent.parent / "app/src/main/assets/data.json"
SIEGES = {51, 52, 62, 75, 87, 91, 92, 135, 188}
SIEGE_MIN = {51: 12, 52: 12, 62: 12, 75: 13, 87: 13, 91: 14, 92: 15, 135: 16, 188: 17}
CC = {12: 40, 13: 45, 14: 45, 15: 50, 16: 50, 17: 55, 18: 55, 19: 60}
CCS = {12: 2, 13: 2, 14: 3, 15: 3, 16: 3, 17: 3, 18: 4, 19: 4}
SLOTS = [0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 3, 3] + [4] * 7
HEROS = dict(K="Barbarian King", Q="Archer Queen", W="Grand Warden", C="Royal Champion", P="Minion Prince", D="Dragon Duke")
FR_FIX = {"Troll": "Troll"}


def fr(x):
    n = tr.get(x["TID"]["name"], {}).get("FR") or x["name"]
    return n.replace("\u2019", "'").strip()


def maxi(x):
    return [max([l["level"] for l in x["levels"] if (l.get("required_townhall") or 99) <= t], default=0) for t in range(1, 20)]


T = {x["_id"] - 4000000: x for x in d["troops"] if x.get("village", "home") == "home"}
S = {x["_id"] - 26000000: x for x in d["spells"]}
nomme = lambda k: {x["name"]: x for x in d[k] if x.get("village", "home") == "home"}
H, F, E = nomme("heroes"), nomme("pets"), nomme("equipment")
T[204]["housing_space"] = 46  # absent des données, 46 places d'après les notes officielles
T[206]["housing_space"] = 26

unites, erreurs = {}, []


def lire(code):
    return [[int(n), int(i)] for n, i in (p.split("x") for p in code.split("-") if p)]


def garder(x, base=0):
    u = dict(n=fr(x), m=maxi(x))
    if "housing_space" in x: u["p"] = x["housing_space"]
    st = x.get("super_troop")
    if st: u["b"] = st["original_id"]; u["bm"] = st["original_min_level"]
    sq = x.get("squad")
    if sq: u["e"] = [[m["count"], m["troop_id"]] for m in sq["members"]]
    if x["_id"] not in unites:
        unites[x["_id"]] = u
        if st: garder(T[st["original_id"] - 4000000])
        for m in (sq or {}).get("members", []): garder(T[m["troop_id"] - 4000000])


armees = []
for a in A:
    plan = P[a["plan"]]
    for h in a["hdv"]:
        ou = f"HDV {h} {a['plan']}"
        tp, sp = lire(a["troupes"]), lire(a["sorts"])
        tot = sum(n * T[i]["housing_space"] for n, i in tp); ts = sum(n * S[i]["housing_space"] for n, i in sp)
        if tot != CAP[h - 1]: erreurs.append(f"{ou}: {tot} places au lieu de {CAP[h-1]}")
        if ts != SORTS[h - 1] and not (h < 5 and ts == 0): erreurs.append(f"{ou}: {ts} sorts au lieu de {SORTS[h-1]}")
        for n, i in tp:
            if maxi(T[i])[h - 1] == 0: erreurs.append(f"{ou}: {T[i]['name']} non débloqué")
            if n < 1: erreurs.append(f"{ou}: quantité nulle")
        for n, i in sp:
            if maxi(S[i])[h - 1] == 0: erreurs.append(f"{ou}: {S[i]['name']} non débloqué")
        cct, ccs = [], []
        if a["cc"]:
            t, s = a["cc"].split("|"); cct, ccs = lire(t), lire(s)
            if sum(n * T[i]["housing_space"] for n, i in cct) > CC[h]: erreurs.append(f"{ou}: château trop plein")
            if sum(n * S[i]["housing_space"] for n, i in ccs) > CCS[h]: erreurs.append(f"{ou}: trop de sorts de château")
        heros = []
        for bloc in filter(None, a["heros"].split(";")):
            k, reste = bloc.split(":"); eq, _, pet = reste.partition("/")
            hx = H[HEROS[k]]
            if maxi(hx)[h - 1] == 0: erreurs.append(f"{ou}: {hx['name']} non débloqué")
            ids = []
            for e in filter(None, eq.split(",")):
                ex = E[e]
                if ex["hero"] != hx["name"]: erreurs.append(f"{ou}: {e} n'est pas à {hx['name']}")
                if maxi(ex)[h - 1] == 0: erreurs.append(f"{ou}: {e} non débloqué")
                garder(ex); unites[ex["_id"]]["r"] = 1 if ex["rarity"] == "Epic" else 0; unites[ex["_id"]]["h"] = hx["_id"]
                ids.append(ex["_id"])
            pid = 0
            if pet:
                if maxi(F[pet])[h - 1] == 0: erreurs.append(f"{ou}: {pet} non débloqué")
                garder(F[pet]); pid = F[pet]["_id"]
            garder(hx); heros.append([hx["_id"], ids, pid])
        if len(heros) > SLOTS[h - 1]: erreurs.append(f"{ou}: {len(heros)} héros pour {SLOTS[h-1]} places")
        if len({x[2] for x in heros if x[2]}) != len([1 for x in heros if x[2]]): erreurs.append(f"{ou}: familier en double")
        siege = int(a["siege"] or 0)
        if siege: assert siege in SIEGES; garder(T[siege])
        for _, i in tp + cct: garder(T[i])
        for _, i in sp + ccs: garder(S[i])
        g = lambda l, b: [[n, b + i] for n, i in l]
        armees.append(dict(p=a["plan"], h=h, t=g(tp, 4000000), s=g(sp, 26000000), sg=siege and 4000000 + siege,
                           don=1 if siege and h < SIEGE_MIN[siege] else 0,
                           ct=g(cct, 4000000), cs=g(ccs, 26000000), cx=a["cc_txt"], he=heros, note=a["note"], src=a["source"]))

for k, p in P.items():
    if k not in {a["p"] for a in armees}: erreurs.append(f"plan inutilisé : {k}")
    for m in p["base"].split():
        if m[1:] not in ("compacte", "etalee", "da_bord", "da_centre", "hdv_bord", "hdv_centre"): erreurs.append(f"{k}: {m}")
for _, x in {**H, **{e: E[e] for e in E}}.items():
    garder(x)
    if "hero" in x: unites[x["_id"]]["r"] = 1 if x["rarity"] == "Epic" else 0; unites[x["_id"]]["h"] = H[x["hero"]]["_id"]
# Unités que la lecture de la barre d'armée sait reconnaître, même si aucune armée conseillée ne les emploie.
for i in (27, 76, 81, 83, 92, 98): garder(T[i])
for i in (16, 109): garder(S[i])
if erreurs: sys.exit("\n".join(erreurs))

da = next(b for b in d["buildings"] if b["name"] == "Air Defense")
sortie.write_text(json.dumps(dict(
    version="2026-12", unites={str(k): v for k, v in sorted(unites.items())}, plans=P, armees=armees,
    foudre=[l["damage"] for l in S[0]["levels"]],
    da=[max([l["hitpoints"] for l in da["levels"] if l["required_townhall"] <= t], default=0) for t in range(1, 20)],
), ensure_ascii=False, separators=(",", ":")))
print(len(armees), "armées,", len(P), "plans,", len(unites), "unités,", sortie.stat().st_size, "octets")
par = {h: sum(a["h"] == h for a in armees) for h in range(1, 20)}; print(par)
