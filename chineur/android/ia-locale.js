// Version Android : l'IA est appelée depuis le téléphone, avec la clé saisie dans les réglages.
import Anthropic from '@anthropic-ai/sdk';
import { cleRefusee, creerIA, messageErreur } from '../serveur/ia.js';

let ia, pour;

export function appeler(route, demande, etape, { cle, modeleDirect }) {
  const signature = `${cle} ${modeleDirect}`;
  if (pour !== signature) {
    // Sans risque ici : c'est la clé de la personne, sur son propre téléphone, et l'application ne charge aucune page externe.
    ia = creerIA({ client: new Anthropic({ apiKey: cle, baseURL: URL_API, dangerouslyAllowBrowser: true }), modeleDirect });
    pour = signature;
  }
  return ia[route](demande, etape);
}

export const message = (e) => messageErreur(e, 'Clé API refusée. Vérifie-la dans les réglages.');
export { cleRefusee };
