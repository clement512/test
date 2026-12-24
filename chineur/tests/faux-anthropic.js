// Imite le flux de l'API Messages, avec une pause puis la réponse. Sert aux tests, sans dépense.
import http from 'node:http';

export const SOURCE = 'https://www.ebay.fr/itm/exemple';
export const ESTIMATION = {
  nom: 'Moulin à café Peugeot Frères en bois', categorie: 'Cuisine ancienne', epoque: 'années 1930 à 1950', fabricant: 'Peugeot Frères',
  etat: 'bon', etat_details: 'Bois patiné, plaque lisible, manivelle complète. Petite usure du tiroir.',
  confiance: 'moyenne', confiance_raison: 'La plaque est lisible, mais le modèle exact reste à confirmer.',
  prix_bas: 25, prix_median: 45, prix_haut: 70, base_prix: 'annonces en cours',
  sources: [{ titre: 'Moulin à café Peugeot Frères ancien', url: SOURCE, prix: 48, type: 'annonce' }, { titre: 'Source inventée', url: 'https://invente.example/', prix: 900, type: 'vendu' }],
  delai_vente: 'deux à quatre semaines', ou_vendre: ['Leboncoin en main propre', 'eBay pour les collectionneurs'],
  a_verifier: ['Tourne la manivelle : elle doit accrocher sans sauter.', 'Ouvre le tiroir et cherche des trous de vers.'],
  negociation: ['Montre l’usure du tiroir.', 'Propose un prix pour deux objets.'], alertes: [],
  annonce: { titre: 'Ancien moulin à café Peugeot Frères', description: 'Moulin en bois avec sa plaque. Tiroir un peu usé.' },
};
const DESCRIPTION = { titre: 'Un moulin à café', description: 'Un moulin posé sur une table.', details: ['Manivelle en fer'], texte_visible: 'PEUGEOT' };

export const DIRECT = { objets: [
  { nom: 'Moulin à café Peugeot', x1: 100, y1: 300, x2: 420, y2: 640, prix_bas: 25, prix_median: 45, prix_haut: 70, confiance: 'moyenne', prix_affiche: 12, conseil: 'Tourne la manivelle : elle doit accrocher sans sauter.' },
  { nom: 'Vase en grès', x1: 520, y1: 420, x2: 760, y2: 900, prix_bas: 10, prix_median: 20, prix_haut: 60, confiance: 'faible', prix_affiche: null, conseil: 'Retourne-le et cherche une signature.' },
  { nom: 'Assiette dépareillée', x1: 200, y1: 850, x2: 420, y2: 1000, prix_bas: 1, prix_median: 2, prix_haut: 4, confiance: 'élevée', prix_affiche: null, conseil: 'Elle ne vaut le coup qu’en lot.' },
  { nom: 'Cadre vide', x1: 5, y1: 5, x2: 5, y2: 5, prix_bas: 1, prix_median: 2, prix_haut: 4, confiance: 'élevée', prix_affiche: null, conseil: '' },
] };

export function fauxAnthropic({ delai = 0 } = {}) {
  const recues = [];
  const serveur = http.createServer(async (req, res) => {
    res.setHeader('access-control-allow-origin', '*');
    res.setHeader('access-control-allow-headers', '*');
    if (req.method === 'OPTIONS') return res.end();
    let brut = '';
    for await (const m of req) brut += m;
    const corps = JSON.parse(brut);
    recues.push(corps);
    const estimation = !!corps.tools;
    const pause = estimation && corps.messages.length === 1;
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    const ev = (type, d) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...d })}\n\n`);
    const usage = { input_tokens: 1, output_tokens: 1 };
    ev('message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: corps.model, content: [], stop_reason: null, stop_sequence: null, usage } });
    const blocs = pause
      ? [{ type: 'server_tool_use', id: 's1', name: 'web_search', input: {} },
        { type: 'web_search_tool_result', tool_use_id: 's1', content: [{ type: 'web_search_result', url: SOURCE, title: 't', encrypted_content: 'x', page_age: null }] }]
      : [{ type: 'text', text: '' }];
    for (const [index, b] of blocs.entries()) {
      ev('content_block_start', { index, content_block: b });
      if (b.type === 'text') ev('content_block_delta', { index, delta: { type: 'text_delta', text: JSON.stringify(estimation ? ESTIMATION : corps.system.includes('en direct') ? DIRECT : DESCRIPTION) } });
      ev('content_block_stop', { index });
      await new Promise((r) => setTimeout(r, delai));
    }
    ev('message_delta', { delta: { stop_reason: pause ? 'pause_turn' : 'end_turn', stop_sequence: null }, usage });
    ev('message_stop', {});
    res.end();
  });
  return new Promise((ok) => serveur.listen(0, '127.0.0.1', () => ok({ serveur, recues, url: `http://127.0.0.1:${serveur.address().port}` })));
}
