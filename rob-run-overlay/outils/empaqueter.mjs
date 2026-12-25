// Fabrique l'application Windows dans dist/Perpete. Marche depuis Windows, Linux ou macOS.
// Pour travailler sans réseau, mettre les archives officielles d'Electron dans un dossier
// et donner son chemin dans ELECTRON_ZIPS.
import { packager } from '@electron/packager';
import { flipFuses, FuseV1Options, FuseVersion } from '@electron/fuses';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(await fs.readFile(path.join(RACINE, 'package.json'), 'utf8'));
const SORTIE = path.join(RACINE, 'dist');

const [dossier] = await packager({
  dir: RACINE,
  out: SORTIE,
  name: 'Perpete',
  executableName: 'Perpete',
  platform: 'win32',
  arch: 'x64',
  overwrite: true,
  asar: true,
  icon: path.join(RACINE, 'outils', 'perpete.ico'),
  appVersion: version,
  appCopyright: 'Outil de fan, sans lien avec Kefir',
  electronZipDir: process.env.ELECTRON_ZIPS || undefined,
  // Seul le programme part dans l'application : ni les tests, ni les outils.
  ignore: (fichier) => fichier !== '' && !/^\/(src(\/|$)|package\.json$)/.test(fichier),
  win32metadata: {
    CompanyName: 'Perpète',
    ProductName: 'Perpète',
    FileDescription: 'Perpète, overlay pour ROB RUN',
    OriginalFilename: 'Perpete.exe',
    InternalName: 'Perpete',
  },
});

const langues = path.join(dossier, 'locales');
for (const f of await fs.readdir(langues)) if (!['fr.pak', 'en-US.pak'].includes(f)) await fs.rm(path.join(langues, f));

await flipFuses(path.join(dossier, 'Perpete.exe'), {
  version: FuseVersion.V1,
  [FuseV1Options.RunAsNode]: false,
  [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
  [FuseV1Options.EnableNodeCliInspectArguments]: false,
  [FuseV1Options.OnlyLoadAppFromAsar]: true,
  [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
  [FuseV1Options.GrantFileProtocolExtraPrivileges]: false,
});

await fs.copyFile(path.join(RACINE, 'outils', 'LISEZ-MOI.txt'), path.join(dossier, 'LISEZ-MOI.txt'));
const final = path.join(SORTIE, 'Perpete');
await fs.rm(final, { recursive: true, force: true });
await fs.rename(dossier, final);
console.log(final);
