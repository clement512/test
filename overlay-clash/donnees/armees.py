"""Compositions par HDV. Codes au format des liens d'armée du jeu : <nombre>x<id>.

source : guide = publiée dans un guide 2026, adapte = complétée pour remplir les camps.
"""
A = []


def armee(plan, hdv, troupes, sorts="", siege="", cc="", heros="", note=8, source="guide", variante="", cc_txt=""):
    A.append(dict(plan=plan, hdv=hdv if isinstance(hdv, list) else [hdv], troupes=troupes, sorts=sorts, siege=siege,
                  cc=cc, heros=heros, note=note, source=source, variante=variante, cc_txt=cc_txt))


CAP = [20, 30, 70, 80, 135, 150, 200, 200, 220, 240, 260, 280, 300, 300, 320, 320, 340, 352, 352]
SORTS = [0, 0, 0, 0, 2, 4, 6, 7, 9, 11] + [11] * 9

# --- HDV 1 à 6
armee("barbares", 1, "20x0", note=5, source="adapte")
armee("geants_archeres", 2, "5x3-5x1", cc_txt="1 bébé dragon si possible")
armee("geants_archeres", 3, "8x3-23x1-3x4-1x0", cc_txt="Ballons ou bébé dragon")
armee("ballons", 4, "12x5-19x1-1x0", cc_txt="Ballons ou bébé dragon", heros="K:")
armee("geants_sorciers", 5, "11x3-9x6-5x5-5x4-8x1-1x0", "2x0", cc_txt="Ballons", heros="K:")
armee("geants_soin", 6, "10x3-16x6-11x1-5x4-5x0-2x5", "2x1", cc_txt="Géants ou cavalière sylvestre", heros="K:")
for h, s in ((3, ""), (4, ""), (5, "2x0"), (6, "2x1"), (7, "3x1"), (8, "3x1-1x9")):
    c = CAP[h - 1]; b = c * 2 // 5; g = c // 5
    armee("barch", h, f"{b}x0-{c-b-g}x1-{g}x2", s, note=6, source="adapte", heros="K:" if h >= 4 else "")

# --- HDV 7 à 11
K8, Q8 = "K:Barbarian Puppet,Rage Vial", "Q:Archer Puppet,Invisibility Vial"
QA = "Q:Giant Arrow,Invisibility Vial"
MP, GG = "P:Henchmen Puppet,Dark Orb", "W:Eternal Tome,Life Gem"
GG11 = "W:Eternal Tome,Rage Gem"
armee("zap_dragons", 7, "10x8", "6x0", heros="K:", note=10, cc_txt="1 dragon")
armee("cochons", 7, "30x11-10x6-5x4", "3x1", heros="K:", note=6, source="adapte", cc_txt="Cochons")
armee("cochons", 8, "1x13-18x11-4x12-9x6-5x4-2x0", "3x1-1x9", heros=Q8, note=8, cc_txt="Géants, plus un séisme")
armee("zap_dragons", 8, "9x8-4x5", "7x0", heros=Q8, note=8, source="adapte", cc_txt="Dragon ou ballons")
armee("gowipe", 8, "2x13-2x9-17x6-8x4-6x1", "1x2-2x1-1x9", heros=K8, note=6, source="adapte", cc_txt="Sorciers ou valkyries")
armee("witch_slap", 9, "3x13-10x15-5x4", "2x3-1x1-1x2-1x5", heros=f"{K8};{Q8}", note=10, cc_txt="Valkyries, plus un poison")
armee("zap_dragons", 9, "11x8", "9x0", heros=f"{QA};{MP}", note=7, source="adapte", cc_txt="Dragon et ballons")
armee("cochons", 9, "1x13-26x11-10x6-5x4-10x1", "3x1-1x9-2x10", heros=f"{K8};{Q8}", note=7, source="adapte", cc_txt="Cochons")
armee("zap_dragons", 10, "12x8", "9x0-2x10", siege="62", heros=f"{QA};{MP}", note=10, cc_txt="Dragon et ballons, plus un séisme et un broyeur de pierres")
armee("witch_slap", 10, "3x13-11x15-5x4-2x6", "2x3-1x1-1x2-3x5", siege="51", heros=f"{K8};{Q8}", note=7, source="adapte", cc_txt="Boulistes, plus un poison")
armee("hybride", 10, "15x24-12x11-4x7-6x4-4x6-6x1", "2x1-2x2-2x5-1x9", siege="75", heros=f"{K8};{Q8}", note=8, source="adapte", cc_txt="Cochons")
armee("zap_sorcieres", 11, "2x13-15x15-2x28-4x1", "8x0-2x10-1x9", siege="87", heros=f"{K8};{Q8};{GG11}", note=10, cc_txt="Valkyries, plus un gel")
armee("electro", 11, "7x59-8x5-1x23", "3x2-3x5-1x17-1x9", siege="62", heros=f"{QA};{MP};{GG11}", note=7, source="adapte", cc_txt="Ballons")
armee("hybride", 11, "15x24-10x11-5x7-3x28-2x23-1x6-2x1", "2x1-2x2-2x5-1x9", siege="75", heros=f"K:Rage Vial,Earthquake Boots;Q:Archer Puppet,Invisibility Vial;{GG}", note=8, source="adapte", cc_txt="Cochons")
armee("zap_dragons", 11, "11x8-6x5-1x23", "9x0-2x10", siege="62", heros=f"{QA};{MP};{GG11}", note=8, source="adapte", cc_txt="Dragon et ballons")

# --- HDV 12
QH = "Q:Giant Arrow,Healer Puppet"
KS = "K:Spiky Ball,Earthquake Boots"
RC = "C:Rocket Spear,Electro Boots"
armee("zap_dragons", 12, "10x8-9x5-2x23-1x28-1x6-3x1", "4x0-2x10-2x2-1x5", siege="52", heros=f"{QH};{GG11};{MP}", note=10, cc_txt="Ballons, plus un poison")
armee("feu_sorcieres", 12, "3x66-5x7-3x28-3x5-1x23-1x82-1x58-1x12-2x6-4x1", "2x10-2x2-1x3-1x35-2x5", siege="75", heros=f"{KS};Q:Invisibility Vial,Healer Puppet;W:Fireball,Rage Gem", note=9, cc_txt="Troupes au sol")
armee("hybride", 12, "15x24-8x11-4x7-5x6-3x28-3x5-2x23-2x82-2x1-1x2", "2x2-2x1-2x5-1x9", siege="75", cc="8x11|1x2", heros="K:Rage Vial,Earthquake Boots;Q:Invisibility Vial,Archer Puppet;W:Life Gem,Eternal Tome", note=8)
armee("sui_lalo", 12, "20x5-2x17-10x10-1x13-1x58-3x82-3x6-1x23-1x28-1x24-1x1", "4x11-2x5-1x2-1x17-1x35-1x9", siege="87", cc="2x53-2x4|", heros=f"{KS};Q:Action Figure,Magic Mirror;{GG11}", note=8)
armee("dragbat", 12, "14x8", "1x70-6x28-3x5", siege="62", heros=f"{QH};{GG11};{MP}", note=7, cc_txt="Ballons, plus une rage")
armee("electro", 12, "7x59-10x5-2x23", "3x2-3x5-1x17-1x9", siege="62", heros=f"{QH};{MP};{GG11}", note=7, source="adapte", cc_txt="Ballons")

# --- HDV 13
armee("hybride", 13, "16x24-9x11-5x7-3x28-3x5-2x82-2x6-1x53-1x23-1x10", "3x2-2x1-1x5", siege="75", cc="9x11|1x5-1x9", heros="K:Giant Gauntlet,Rage Vial;Q:Frozen Arrow,Invisibility Vial;W:Eternal Tome,Healing Tome;C:Seeking Shield,Royal Gem", note=9)
armee("pekka", 13, "4x9-6x22-5x7-1x58-1x97-2x28-2x82-3x5-1x23-1x6-1x10", "2x2-2x5-2x17-1x3-1x9", siege="75", cc="1x56-4x11-1x1|", heros=f"{KS};{QH};{GG11};{RC}", note=9)
armee("feu_sorcieres", 13, "4x66-5x7-2x28-2x82-1x58-1x12-2x6-2x5-1x1", "4x35-1x10-1x2-1x3-1x5-1x9", siege="75", cc="9x11|", heros=f"{KS};{QH};W:Fireball,Rage Gem;{RC}", note=8)
armee("cr_dragons", 13, "11x8-8x57-1x23-1x6-2x1", "10x35-1x10", siege="75", cc="3x84-1x57-1x1|", heros=f"{RC};{QH};{MP};{GG11}", note=9)
armee("electro", 13, "8x59-8x5-1x23-2x6-2x1", "3x2-3x5-1x17-1x9", siege="75", cc="3x84-1x57-1x1|", heros=f"{QH};{MP};{GG11};{RC}", note=8)

# --- HDV 14 (familiers)
QAF = "Q:Giant Arrow,Action Figure/Unicorn"
KY, GO = "K:Spiky Ball,Earthquake Boots/Mighty Yak", "Electro Owl"
RCL = "C:Rocket Spear,Electro Boots/L.A.S.S.I"
armee("zap_dragons", 14, "12x8-8x5-1x23-2x6-2x1", "6x0-1x70-1x2-1x5", siege="75", cc="3x84-1x57-1x1|1x9", heros=f"{QAF};{KY};W:Eternal Tome,Rage Gem/{GO};{MP}", note=10)
armee("feu_titans", 14, "4x95-5x7-1x58-1x97-3x28-3x5-2x82-1x23-1x6-2x1", "3x35-2x2-2x10-1x3", siege="75", cc="5x12-1x11|2x5-1x17", heros=f"{KY};W:Fireball,Rage Gem/{GO};Q:Magic Mirror,Action Figure/Unicorn;C:Electro Boots,Hog Rider Puppet/L.A.S.S.I", note=10)
armee("yetis", 14, "5x147-5x7-2x28-2x5-2x82-1x23-1x6-3x1", "2x2-2x5-1x3-1x17-1x70", siege="87", cc="1x29-1x147|1x9", heros=f"{QAF};{KY};W:Eternal Tome,Rage Gem/{GO};{RCL}", note=9)
armee("feu_sorcieres", 14, "4x66-4x7-2x28-1x58-2x82-4x5-2x6-1x23-1x10-1x1", "4x35-2x10-1x2-1x3-1x5", siege="75", cc="3x84-1x57-1x1|1x2-1x9", heros=f"{KY};Q:Action Figure,Healer Puppet/Unicorn;W:Rage Gem,Fireball/{GO};C:Electro Boots,Hog Rider Puppet/L.A.S.S.I", note=8)
armee("cr_dragons", 14, "11x8-4x57-1x58-1x23-2x6-1x28-1x82-1x1", "11x35", siege="75", cc="3x84-1x57-1x1|1x35-1x10-1x9", heros=f"{RCL};{KY};Q:Healer Puppet,Action Figure/Unicorn;W:Eternal Tome,Healing Tome/{GO}", note=8)
armee("electro", 14, "8x59-8x5-1x23-2x6-2x1", "3x2-3x5-1x17-1x9", siege="75", cc="3x84-1x57-1x1|", heros=f"{QAF};{MP};W:Eternal Tome,Rage Gem/{GO};{RCL}", note=7, source="adapte")

# --- HDV 15
armee("cr_racines", 15, "5x7-4x110-5x12-1x58-1x97-4x57-5x26-2x5-1x23-1x6-2x82-1x10", "5x35-1x53-1x70-1x5-1x9", siege="188", cc="1x110-2x57-2x5-2x10|1x120-1x70", heros="C:Rocket Spear,Electro Boots/Phoenix;K:Spiky Ball,Snake Bracelet/Diggy;Q:Action Figure,Giant Arrow/Unicorn;W:Eternal Tome,Rage Gem/Frosty", note=10)
armee("cr_dragons", 15, "12x8-2x23-6x57-1x6-3x10-2x1", "11x35", siege="188", cc="4x84-1x10|2x120-1x10", heros="C:Rocket Spear,Electro Boots/Diggy;D:Fire Heart,Flame Blower/Frosty;W:Eternal Tome,Rage Gem/Electro Owl;P:Dark Crown,Dark Orb/Phoenix", note=9)
armee("reine_boulistes", 15, "5x80-5x7-2x58-1x97-2x28-2x5-1x23-2x82-1x10", "3x35-3x2-1x53", siege="188", cc="1x147-3x5|2x120-1x9", heros="Q:Monolith Arrow,Action Figure/Frosty;K:Spiky Ball,Snake Bracelet/Diggy;W:Eternal Tome,Heroic Torch/Electro Owl;C:Rocket Spear,Electro Boots/Phoenix", note=8)
armee("feu_sorcieres", 15, "4x66-5x7-1x97-1x58-1x28-3x5-1x23-2x82-2x6-2x1", "4x35-2x10-1x2-1x3-1x17", siege="75", cc="2x11-5x12|1x9-2x120", heros="W:Fireball,Rage Gem/Electro Owl;K:Spiky Ball,Earthquake Boots/Phoenix;Q:Action Figure,Giant Arrow/Unicorn;C:Rocket Spear,Electro Boots/Diggy", note=8)
armee("electro", [15, 16], "9x59-8x5-1x23", "3x2-3x5-1x17-1x9", siege="75", cc="3x84-1x57-1x1|", heros="Q:Giant Arrow,Action Figure/Unicorn;P:Henchmen Puppet,Dark Orb/Phoenix;W:Eternal Tome,Rage Gem/Electro Owl;C:Rocket Spear,Electro Boots/Diggy", note=7, source="adapte")

# --- HDV 16
armee("cr_dragons", 16, "11x8-2x23-5x57-1x28-1x58-1x82-1x6-3x10-1x1", "10x35-1x10", siege="188", cc="2x65|2x120-1x5", heros="C:Haste Vial,Electro Boots/Spirit Fox;Q:Action Figure,Giant Arrow/Frosty;W:Eternal Tome,Healing Tome/Electro Owl;P:Meteor Staff,Dark Orb/Phoenix", note=10)
armee("jetpack_dragons", 16, "8x65-4x63-5x57-1x23-1x6-2x10-2x1", "3x0-3x120-2x5-1x70-1x17", siege="188", cc="2x65|3x10", heros="D:Flame Blower,Rocket Backpack/Angry Jelly;C:Rocket Spear,Seeking Shield/Spirit Fox;W:Eternal Tome,Healing Tome/Electro Owl;P:Meteor Staff,Dark Orb/Phoenix", note=9)
armee("feu_ruines", 16, "6x109-5x7-3x28-1x58-3x5-1x23-1x12-2x6-2x1-2x82", "4x35-2x10-2x2-1x9", siege="135", cc="1x58-1x147|2x120-1x5", heros="W:Rage Gem,Fireball/Electro Owl;Q:Action Figure,Magic Mirror/Frosty;C:Rocket Spear,Seeking Shield/Phoenix;K:Spiky Ball,Earthquake Boots/Spirit Fox", note=9)
armee("feu_yetis", 16, "5x147-4x7-1x58-2x28-2x82-4x5-2x6-4x10-1x23", "4x35-2x10-1x3-1x2-1x9", siege="75", cc="4x84-1x10|3x120", heros="W:Rage Gem,Fireball/Electro Owl;K:Spiky Ball,Earthquake Boots/Phoenix;Q:Action Figure,Giant Arrow/Unicorn;C:Rocket Spear,Electro Boots/Spirit Fox", note=9)

# --- HDV 17
armee("duc_boulistes", 17, "6x80-5x7-2x28-1x58-1x97-1x23-3x5-2x6-2x10-2x1", "5x35-2x2-1x120-1x5", siege="188", cc="1x147-1x64|1x98-1x17", heros="D:Fire Heart,Electro Fangs/Spirit Fox;P:Metal Pants,Dark Orb/Electro Owl;Q:Magic Mirror,Action Figure/Unicorn;W:Eternal Tome,Heroic Torch/Sneezy", note=10)
armee("cyclopes", 17, "12x132-5x7-2x150-1x58-1x28-2x5-1x6-1x10-3x1", "6x120-1x2-1x5-1x17-1x9", siege="87", cc="1x147-1x64|3x120", heros="K:Earthquake Boots,Spiky Ball/Frosty;Q:Magic Mirror,Action Figure/Unicorn;W:Life Gem,Rage Gem/Sneezy;C:Rocket Spear,Electro Boots/Phoenix", note=10)
armee("duc_hydre", 17, "10x65-4x63-1x23-1x82-2x6-3x10", "6x35-3x120-1x5-1x17", siege="188", cc="2x65-1x5|1x98-1x9", heros="D:Electro Fangs,Fire Heart/Spirit Fox;Q:Giant Arrow,Action Figure/Unicorn;W:Eternal Tome,Healing Tome/Sneezy;P:Meteor Staff,Dark Orb/Phoenix", note=9)
armee("feu_yetis", 17, "4x147-4x7-1x150-1x53-2x58-2x28-3x82-3x5-1x12-1x23-1x6-2x10-3x1", "4x35-2x10-2x5-1x2-1x17", siege="135", cc="1x147-1x58-1x5|1x9-1x3", heros="W:Fireball,Rage Gem/Sneezy;K:Spiky Ball,Earthquake Boots/Phoenix;Q:Giant Arrow,Action Figure/Frosty;C:Electro Boots,Rocket Spear/Spirit Fox", note=9)
armee("electro", 17, "9x59-10x5-2x23", "3x2-3x5-2x120", siege="75", cc="4x84|", heros="Q:Giant Arrow,Action Figure/Unicorn;P:Henchmen Puppet,Dark Orb/Phoenix;W:Eternal Tome,Rage Gem/Electro Owl;C:Rocket Spear,Electro Boots/Diggy", note=7, source="adapte")

# --- HDV 18 (mêmes camps à l'HDV 19, donc valables aussi là-haut)
armee("duc_hydre", [18, 19], "8x65-3x63-1x17-7x57-1x23-1x6-3x1-2x10", "6x35-2x120-2x5-1x9", siege="188", cc="2x65-1x5|1x98-1x17-1x120", heros="D:Electro Fangs,Fire Heart/Spirit Fox;Q:Giant Arrow,Action Figure/Frosty;W:Eternal Tome,Rage Gem/Sneezy;P:Meteor Staff,Dark Orb/Angry Jelly", note=10)
armee("jetpack_cyclopes", [18, 19], "11x132-5x7-1x58-1x123-1x82-4x26-2x28-3x4-3x5-1x23-2x1", "3x0-3x120-1x70-1x5-1x9-1x17", siege="87", cc="1x147-1x64|1x98-2x10", heros="D:Flame Blower,Rocket Backpack/Angry Jelly;Q:Giant Arrow,Action Figure/Frosty;W:Life Gem,Rage Gem/Sneezy;C:Rocket Spear,Seeking Shield/Phoenix", note=9)
armee("duc_boulistes", [18, 19], "5x80-5x7-2x58-1x95-1x97-2x28-2x82-1x23-1x5-2x10-3x1", "6x35-2x2-1x5", siege="188", cc="2x58-1x64-1x5|1x98-1x120-1x123", heros="D:Electro Fangs,Fire Heart/Spirit Fox;K:Snake Bracelet,Spiky Ball/Frosty;Q:Magic Mirror,Action Figure/Sneezy;W:Heroic Torch,Eternal Tome/Greedy Raven", note=9)
armee("cr_meteores", [18, 19], "5x177-5x7-1x58-1x97-1x28-2x82-2x5-1x23-1x6-1x1-1x10", "5x35-2x120-1x53-1x5-1x9", siege="135", cc="1x177-1x58|1x70-1x2", heros="C:Electro Boots,Rocket Spear/Spirit Fox;K:Spiky Ball,Snake Bracelet/Phoenix;Q:Magic Mirror,Action Figure/Frosty;W:Eternal Tome,Rage Gem/Sneezy", note=8)
armee("electro", [18, 19], "9x59-12x5-2x23-2x1", "3x2-3x5-2x120", siege="75", cc="4x84|", heros="Q:Giant Arrow,Action Figure/Unicorn;P:Henchmen Puppet,Dark Orb/Phoenix;W:Eternal Tome,Rage Gem/Electro Owl;C:Rocket Spear,Electro Boots/Diggy", note=7, source="adapte")

# --- HDV 19 (brigades, sort héroïque)
armee("brigade_pekka", 19, "5x204-1x203-1x58-1x197-1x23-1x82-2x5-3x1", "1x153-2x2-2x35-2x5-1x9", siege="91", cc_txt="Troupes au sol, plus une résurrection", heros="Q:Action Figure,Magic Mirror/Frosty;K:Spiky Ball,Earthquake Boots/Phoenix;D:Fire Heart,Electro Fangs/Spirit Fox;W:Heroic Torch,Rage Gem/Sneezy", note=11, source="adapte")
armee("brigade_dragons", 19, "2x205-5x8-2x63-4x57-1x23-1x6-3x10", "1x70-1x2-1x153-3x5-2x120", siege="188", cc_txt="Chevaucheurs de dragon", heros="Q:Giant Arrow,Action Figure/Frosty;D:Rocket Backpack,Flame Blower/Angry Jelly;W:Eternal Tome,Rage Gem/Sneezy;C:Rocket Spear,Electro Boots/Spirit Fox", note=10, source="adapte")
armee("brigade_golems", 19, "4x200-1x203-2x28-1x58-1x23-1x82-2x5-5x1", "4x10-1x153-1x2-2x5-1x9", siege="135", cc_txt="Troupes au sol", heros="W:Fireball,Rage Gem/Sneezy;D:Rocket Backpack,Flame Blower/Angry Jelly;Q:Magic Mirror,Action Figure/Frosty;C:Rocket Spear,Frost Flake/Phoenix", note=9, source="adapte")
armee("yetis", 19, "5x147-5x7-1x197-2x58-2x28-2x82-1x23-2x5-1x97-1x1", "2x2-1x153-2x5-1x17-2x10", siege="188", cc_txt="Super yéti", heros="D:Revenge Deck,Electro Fangs/Spirit Fox;Q:Giant Arrow,Action Figure/Frosty;K:Spiky Ball,Earthquake Boots/Phoenix;W:Eternal Tome,Rage Gem/Sneezy", note=9, source="adapte")

# --- Butin, gobelins furtifs (débloqués à l'HDV 9)
for h in range(9, 20):
    c = CAP[h - 1]; n = int(c * .85) // 3; reste = c - 3 * n - 16
    armee("gobelins", h, f"{n}x55-8x4-{reste}x1", "2x3-2x2-1x10" if h == 9 else "2x3-2x2-3x10", heros=f"{K8};{Q8}" if h < 11 else f"{K8};{Q8};{GG}", note=9, source="adapte")
