import test from 'node:test';
import assert from 'node:assert/strict';
import { anonymiser, classerCible, comprendre, creerLecteur, extrait } from '../../src/moteur/journal.js';

// Les deux présentations citées par des joueurs : texte à la ligne avec sa pile d'appels, ou tout sur une ligne.
const DEUX_LIGNES = `[2026-11-14 22:14:20.216] [54907]
[Network] NetworkStep - Changed on "SendingConnectRegionMessage".
UnityEngine.DebugLogHandler:Internal_Log(LogType, LogOption, String, Object)
Utils.CustomLoggers.Logger:Log(String, ValueTuple\`2[])
Game.Network.NetworkStateUpdater:ChangeCurrentStep(NetworkStep)

[2026-11-14 22:14:20.341] [54925]
[EOS] Successfully authorized.
UnityEngine.DebugLogHandler:Internal_Log(LogType, LogOption, String, Object)

`;
const UNE_LIGNE = `[2026-11-24 03:46:00.453] [144707] [Info] Use target: police_car_name via VehicleTargetProvider
[2026-11-24 03:46:00.570] [144714] [Info] Change state: Idle -> InVehicle
[2026-11-24 03:48:26.308] [153187] [Info] Item switched: afak_1 -> armor_plate_1
[2026-11-24 04:00:23.914] [192668] [Network] NetworkStep - Changed on "InRealmNotInBattle".
`;

test('lit les deux présentations, sans la pile d’appels', () => {
  const lire = creerLecteur();
  assert.deepEqual(lire(DEUX_LIGNES), [
    { heure: new Date(2026, 10, 14, 22, 14, 20, 216).getTime(), texte: '[Network] NetworkStep - Changed on "SendingConnectRegionMessage".' },
    { heure: new Date(2026, 10, 14, 22, 14, 20, 341).getTime(), texte: '[EOS] Successfully authorized.' },
  ]);
  assert.deepEqual(lire(UNE_LIGNE).map((m) => comprendre(m.texte)), [
    { type: 'cible', nom: 'police_car_name', fournisseur: 'vehicle' },
    { type: 'etat', de: 'idle', vers: 'invehicle' },
    { type: 'main', de: 'afak_1', vers: 'armor_plate_1' },
    { type: 'reseau', etape: 'InRealmNotInBattle' },
  ]);
});

test('le découpage du fichier n’a pas d’importance', () => {
  const tout = DEUX_LIGNES.replaceAll('\n', '\r\n') + UNE_LIGNE;
  const attendu = creerLecteur()(tout);
  assert.equal(attendu.length, 6);
  for (const pas of [1, 7, 64, 333]) {
    const lire = creerLecteur();
    const lus = [];
    for (let i = 0; i < tout.length; i += pas) lus.push(...lire(tout.slice(i, i + pas)));
    assert.deepEqual(lus, attendu, `par ${pas}`);
  }
});

test('un message sans date est gardé, une pile d’appels ou une ligne sans fin jamais', () => {
  const lire = creerLecteur();
  assert.deepEqual(lire('Mono path[0] = x\n[Network] NetworkStep - Changed on "WaitUserData".\n  at Game.Machin()\n'), [{ heure: null, texte: '[Network] NetworkStep - Changed on "WaitUserData".' }]);
  assert.deepEqual(lire('x'.repeat(50_000)), []);
  assert.equal(lire(`\n${UNE_LIGNE}`).length, 4);
});

test('les rôles et les décors ne sont retenus que s’ils sont connus des deux côtés', () => {
  assert.deepEqual(comprendre('[Info] Change role: Citizen -> Robber'), { type: 'lieu', ou: 'ville' });
  assert.deepEqual(comprendre('[Info] Role Robber -> Hubber'), { type: 'lieu', ou: 'ailleurs' });
  assert.deepEqual(comprendre('[Info] Scene: Loading -> City'), { type: 'lieu', ou: 'ville' });
  assert.deepEqual(comprendre('[Info] Scene: City -> main_menu'), { type: 'lieu', ou: null });
  for (const t of ['[Info] Loading city bundle', '[Info] Role of X: Robber', '[Info] toString -> constructor', '[Info] a -> b', '']) assert.equal(comprendre(t), null, t);
});

test('trie les cibles par leur nom, puis par leur fournisseur', () => {
  const sorte = (nom, f) => { const c = classerCible(nom, f); return c.genre ?? c.sorte; };
  assert.equal(sorte('container_type_cashbox', 'loot_node'), 'fouille');
  assert.equal(sorte('sample_security_panel', 'security_panel'), 'alarme');
  assert.equal(sorte('dumpster_node', 'location_loot_node'), 'poubelle');
  assert.equal(sorte('buyer', 'composite'), 'acheteur');
  assert.equal(sorte('buyer_cash_loot_point', 'custom_interaction'), 'encaisser');
  assert.equal(sorte('atm', 'composite'), 'distributeur');
  assert.equal(sorte('cargo_charge_workbench_garden_bed', 'composite'), 'recolte');
  assert.equal(sorte('cargo_exchange_workbench_1', 'composite'), 'contrebande');
  assert.equal(sorte('cargo_production_workbench_2', 'composite'), 'reacteur');
  assert.equal(sorte('cargo_workbench_1', 'composite'), 'cargaison');
  assert.equal(sorte('cargo_workbench_lab_table_1', 'composite'), 'autre');
  assert.equal(sorte('constructor', 'toString'), 'autre');
  assert.equal(sorte('money_workbench_1', 'composite'), 'bureau');
  assert.deepEqual(classerCible('truc_1', 'composite', { truc_1: 'contrebande' }), { sorte: 'machine', genre: 'contrebande' });
  assert.deepEqual(classerCible('truc_1', 'composite', { truc_1: 'rien' }), { sorte: 'autre' }, 'le joueur a dit non');
});

test('l’extrait à partager ne dit pas qui joue', () => {
  const prive = [
    '[Network] ConnectUpdater.GetPing completed address=34.38.216.26 ping=56',
    '[Network] GameRequestUpdater Request completed. Host = prod-game-center-0.rob-run.kefir.games., Port = 36006',
    '[EOS] Steam ticket received. SteamId=76561198000000001 token: 14abcdef0123456789',
    '[Info] Player "Jean Valjean" joined, nickname: Cosette',
    'Loading C:\\Users\\jvaljean\\AppData\\LocalLow\\Kefir\\ROB RUN\\cache',
    'jvaljean a ouvert une session, contact jean@exemple.fr',
  ];
  const texte = extrait(prive.map((t, i) => ({ heure: i, texte: t })), ['jvaljean']);
  for (const secret of ['34.38', 'kefir.games', '7656119', '14abcdef', 'Valjean', 'Cosette', 'jvaljean', 'exemple.fr', 'Users']) assert.ok(!texte.includes(secret), secret);
  assert.ok(texte.includes('ping=56'), 'le reste est gardé');
  // Ce qui sert à comprendre le jeu doit survivre.
  for (const t of ['[Info] Use target: police_car_name via VehicleTargetProvider', '[Info] Change state: Idle -> InVehicle', '[Network] NetworkStep - Changed on "InRealmNotInBattle".',
    '[Info] Load sceneName = location-city, provider: loot_node', '[Info] Change role: Citizen -> Robber']) assert.equal(anonymiser(t), t);
  assert.equal(anonymiser('[Info] OwnerId=42 userName: Javert, displayName = "Le Grand Javert"'), '[Info] OwnerId=<caché> userName: <caché>, displayName = <caché>');
  assert.match(extrait([{ heure: 1, texte: 'a' }, { heure: 2, texte: 'a' }]), /a \(2 fois\)/);
});
