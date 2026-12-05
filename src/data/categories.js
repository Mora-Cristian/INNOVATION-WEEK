/**
 * Categorie di attacco e tipi di indizio.
 * Le etichette sono usate dall'interfaccia e nei report aggregati.
 */

export const LEGIT_CATEGORY = 'legittimo';

export const ATTACK_CATEGORIES = {
  phishing_bancario: {
    label: 'Phishing bancario',
    shortLabel: 'Banca',
    icon: 'card-outline',
    description: 'Messaggi che imitano la tua banca per rubare credenziali o dati della carta.',
  },
  finto_corriere: {
    label: 'Finto corriere',
    shortLabel: 'Corriere',
    icon: 'cube-outline',
    description: 'Finte consegne con richieste di pagamenti, documenti o dati personali.',
  },
  finto_supporto: {
    label: 'Finto supporto tecnico',
    shortLabel: 'Supporto',
    icon: 'headset-outline',
    description: 'Falsi tecnici che chiedono accessi remoti, codici o password.',
  },
  truffa_figlio: {
    label: 'Parente in difficoltà',
    shortLabel: 'Parente',
    icon: 'people-outline',
    description: 'Qualcuno finge di essere un familiare e chiede soldi o codici.',
  },
  finta_vincita: {
    label: 'Finta vincita',
    shortLabel: 'Vincita',
    icon: 'gift-outline',
    description: 'Premi improvvisi che nascondono pagamenti anticipati o richieste di dati.',
  },
  falso_rimborso: {
    label: 'Falso rimborso',
    shortLabel: 'Rimborso',
    icon: 'cash-outline',
    description: 'Rimborsi inesistenti usati per ottenere IBAN, carte o credenziali.',
  },
  phishing_account: {
    label: 'Phishing credenziali',
    shortLabel: 'Account',
    icon: 'key-outline',
    description: 'Finte verifiche account che portano a pagine di login contraffatte.',
  },
  truffa_marketplace: {
    label: 'Truffa marketplace',
    shortLabel: 'Marketplace',
    icon: 'bag-handle-outline',
    description: 'Vendite o pagamenti falsi su piattaforme di compravendita.',
  },
  [LEGIT_CATEGORY]: {
    label: 'Messaggio legittimo',
    shortLabel: 'Sicuro',
    icon: 'shield-checkmark-outline',
    description: 'Messaggi coerenti, senza richieste rischiose o pressioni.',
  },
};

export const CATEGORY_LIST = Object.entries(ATTACK_CATEGORIES)
  .filter(([id]) => id !== LEGIT_CATEGORY)
  .map(([id, category]) => ({ id, ...category }));

export function getCategoryMeta(categoryId) {
  return ATTACK_CATEGORIES[categoryId] ?? ATTACK_CATEGORIES[LEGIT_CATEGORY];
}

export const CHANNELS = {
  email: { label: 'Email', icon: 'mail-outline', shortLabel: 'EMAIL' },
  sms: { label: 'SMS', icon: 'chatbox-ellipses-outline', shortLabel: 'SMS' },
  chat: { label: 'Chat', icon: 'chatbubbles-outline', shortLabel: 'CHAT' },
};

export const CHANNEL_LIST = Object.entries(CHANNELS).map(([id, channel]) => ({
  id,
  ...channel,
}));

export function getChannelMeta(channelId) {
  return CHANNELS[channelId] ?? CHANNELS.email;
}

/**
 * I tipi "positivi" servono a evidenziare i segnali di sicurezza
 * nei messaggi legittimi, con un colore diverso dagli indizi di truffa.
 */
export const CLUE_TYPES = {
  link: { label: 'Link sospetto', icon: 'link-outline', positive: false },
  urgenza: { label: 'Urgenza / pressione', icon: 'time-outline', positive: false },
  mittente: { label: 'Mittente non coerente', icon: 'person-remove-outline', positive: false },
  grammatica: { label: 'Errore di scrittura', icon: 'text-outline', positive: false },
  dati: { label: 'Richiesta dati o pagamento', icon: 'card-outline', positive: false },
  offerta: { label: 'Offerta troppo bella', icon: 'sparkles-outline', positive: false },
  allegato: { label: 'Allegato sospetto', icon: 'document-attach-outline', positive: false },
  sicurezza: { label: 'Segnale di sicurezza', icon: 'shield-checkmark-outline', positive: true },
  link_ufficiale: { label: 'Link ufficiale', icon: 'checkmark-circle-outline', positive: true },
  contesto: { label: 'Contesto coerente', icon: 'chatbubble-ellipses-outline', positive: true },
};

export function getClueMeta(type) {
  return CLUE_TYPES[type] ?? { label: 'Indizio', icon: 'ellipse-outline', positive: false };
}

export function isPositiveClue(type) {
  return Boolean(getClueMeta(type).positive);
}
