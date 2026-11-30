export interface FlightSegment {
  id: string;
  flightNumber: string;
  airline: string;
  aircraft: string;
  cabin: string;
  meal: boolean;
  fromCode: string;
  fromCity: string;
  fromAirport: string;
  fromTerminal: string;
  departureDate: string;
  departureTime: string;
  toCode: string;
  toCity: string;
  toAirport: string;
  toTerminal: string;
  arrivalDate: string;
  arrivalTime: string;
  onlineCheckInWindow: string;
}

export interface EntryDocument {
  id: string;
  title: string;
  category: 'obligatoire' | 'attention' | 'recommande';
  statusLabel: string;
  summary: string;
  details: string[];
  actionUrl?: string;
  actionLabel?: string;
  deadline?: string;
}

export interface TimelineEvent {
  date: string;
  time?: string;
  title: string;
  description: string;
  type: 'admin' | 'payment' | 'flight' | 'hotel';
  urgent?: boolean;
}

export interface CardCoverage {
  id: string;
  name: string;
  insurer: string;
  maxDuration: string;
  medicalCap: string;
  deductible: string;
  condition: string;
  verdict: string;
}

export interface InsuranceOption {
  id: string;
  provider: string;
  plan: string;
  tag: string;
  estimatedPrice: string;
  billing: string;
  medicalCap: string;
  deductible: string;
  pros: string[];
  cons: string[];
  bestFor: string;
  url: string;
}

export interface VisaExtensionItem {
  id: string;
  label: string;
  detail: string;
  prepInFrance: boolean;
}

export interface PackingItem {
  id: string;
  category: 'Documents & Argent' | 'Vêtements' | 'Électronique (Cabine)' | 'Santé & Hostel';
  label: string;
  note?: string;
}

export interface ThaiPhrase {
  category: 'Politesse' | 'Restaurant' | 'Transport & Prix' | 'Urgence';
  french: string;
  phonetic: string;
  thai: string;
}

export interface TransportLink {
  name: string;
  subtitle: string;
  tip: string;
  url: string;
}

export const PASSENGER = {
  fullName: 'ALVA CAROLINE DALERY',
  firstName: 'Alva Caroline',
  lastName: 'DALERY',
  birthDate: '1er février 1986',
  nationality: 'Française',
  departureIso: '2026-12-08T14:45:00+01:00',
  arrivalBkkIso: '2026-12-09T11:50:00+07:00',
};

export const FLIGHT_BOOKING = {
  provider: 'Trip.com',
  tripBookingId: '1306273530312986',
  pnr: 'X4V6BS',
  eticketNumber: '607-9409212460',
  totalPaid: '350,34 €',
  fare: '76,88 €',
  taxesAndFees: '273,46 €',
  flightStatusNote:
    'Mise à jour du 27 nov. 2026 : après une alerte d’annulation à 07h30 UTC, Trip.com a confirmé à 09h51 UTC la reprise des opérations du vol EY404 (Abou Dhabi → Bangkok, 9 déc. 02h40 → 11h50).',
  layoverNote:
    'Escale de 2h00 à Abou Dhabi (Terminal A). Aucun visa de transit requis. Les bagages sont transférés automatiquement jusqu’à Bangkok.',
  baggage: {
    personalItem: 'Non inclus',
    cabin: '1 × 7 kg (max 56 × 36 × 23 cm)',
    checked: '1 × 25 kg (max 90 × 72 × 45 cm)',
  },
  segments: [
    {
      id: 'ey036',
      flightNumber: 'EY036',
      airline: 'Etihad Airways',
      aircraft: 'Boeing 787-9',
      cabin: 'Economy',
      meal: true,
      fromCode: 'CDG',
      fromCity: 'Paris',
      fromAirport: 'Aéroport de Paris-Charles de Gaulle',
      fromTerminal: 'Terminal 1',
      departureDate: 'Mar. 8 déc. 2026',
      departureTime: '14:45',
      toCode: 'AUH',
      toCity: 'Abou Dhabi',
      toAirport: "Aéroport international d'Abou Dhabi",
      toTerminal: 'Terminal A',
      arrivalDate: 'Mer. 9 déc. 2026',
      arrivalTime: '00:40',
      onlineCheckInWindow: '7 déc. 2026, 08:45 → 8 déc. 2026, 13:45 (heure de Paris)',
    },
    {
      id: 'ey404',
      flightNumber: 'EY404',
      airline: 'Etihad Airways',
      aircraft: 'Boeing 777-300ER',
      cabin: 'Economy',
      meal: true,
      fromCode: 'AUH',
      fromCity: 'Abou Dhabi',
      fromAirport: "Aéroport international d'Abou Dhabi",
      fromTerminal: 'Terminal A',
      departureDate: 'Mer. 9 déc. 2026',
      departureTime: '02:40',
      toCode: 'BKK',
      toCity: 'Bangkok',
      toAirport: 'Aéroport de Bangkok-Suvarnabhumi',
      toTerminal: 'Arrivée internationale',
      arrivalDate: 'Mer. 9 déc. 2026',
      arrivalTime: '11:50',
      onlineCheckInWindow: '7 déc. 2026, 20:40 → 9 déc. 2026, 01:40 (heure d’Abou Dhabi)',
    },
  ] as FlightSegment[],
  pdfs: [
    {
      name: 'Itinéraire électronique (FR + EN)',
      subtitle: 'Document officiel recommandé pour l’immigration',
      path: '/documents/Itinéraire électronique (version anglaise incluse).pdf',
    },
    {
      name: 'Itinéraire électronique (EN uniquement)',
      subtitle: 'Version anglaise seule pour les contrôles',
      path: '/documents/Itinéraire électronique (version en anglais uniquement).pdf',
    },
    {
      name: 'Reçu électronique',
      subtitle: 'Justificatif de paiement Trip.com (350,34 €)',
      path: '/documents/Reçu électronique (version anglaise incluse).pdf',
    },
  ],
};

export const HOTEL_BOOKING = {
  platform: 'Agoda',
  bookingId: '728618583',
  status: 'Confirmée et payée',
  name: 'Happy Station Bangkok',
  thaiName: 'แฮปปี้ สเตชั่น กรุงเทพ',
  area: 'Rongmuang / Pathumwan (près MRT Hua Lamphong)',
  address: '477/9-10 Rama IV, Rongmuang, Pathumwan, Bangkok, Thaïlande, 10330',
  addressLatin: '477/9-10 Rama IV Rd, Rongmuang, Pathumwan, Bangkok 10330, Thailand',
  phone: '+66 64 545 2262',
  email: 'sale@hotel-fast.com',
  checkInDate: 'Mer. 9 déc. 2026',
  checkInTime: 'À partir de 14:00 (arrivée prévue 14:00–15:00)',
  checkOutDate: 'Dim. 13 déc. 2026',
  checkOutTime: 'Avant 12:00',
  nights: 4,
  roomType: '1 Person in 8-Bed Dormitory - Female Only',
  guests: '1 adulte (Alva Dalery)',
  perks: ['Wi-Fi gratuit', 'Stockage bagages avant 14h00'],
  receptionHours: 'Check-in dès 14:00',
  accessCodeNote:
    'Caution de 500 THB (ou équivalent) demandée au check-in et remboursée au check-out. Demande de lit du bas (lower bed) notée par l’établissement (sous réserve de disponibilité à l’arrivée).',
  smokingPolicy: 'Chambre non-fumeur. Ancienne réservation TUKTUK HOSTEL&BAR (#726165035) annulée sans frais.',
  payment: {
    total: '61,69 € (2 304,78 THB)',
    perNight: '15,42 € / nuit (≈ 576 THB / nuit)',
    breakdown: 'Chambre 52,40 € + Taxes et frais 9,29 €',
    card: '••••0252',
    autoDebitDate: 'Payé le 27 novembre 2026',
    freeCancellationUntil: 'Non remboursable (réservation ferme)',
  },
};

export const ENTRY_DOCUMENTS: EntryDocument[] = [
  {
    id: 'tdac',
    title: 'TDAC — Thailand Digital Arrival Card',
    category: 'obligatoire',
    statusLabel: 'Obligatoire (72h avant)',
    deadline: 'À remplir dès le 6 décembre 2026',
    summary:
      'Carte d’arrivée numérique obligatoire pour tous les voyageurs étrangers entrant en Thaïlande (remplace l’ancien formulaire papier TM6).',
    details: [
      'Fenêtre de dépôt : dans les 72 heures précédant l’arrivée (à partir du 6 déc. 2026 pour un atterrissage le 9 déc.).',
      '100 % gratuit sur le portail officiel gouvernemental — méfiez-vous des sites tiers payants.',
      'Infos à saisir : Passeport, vol d’arrivée EY404 (9 déc.), adresse à Bangkok (477/9-10 Rama IV Rd, Rongmuang, Pathumwan, Bangkok 10330).',
      'Conservez le QR code reçu par e-mail (capture d’écran + PDF) pour le présenter à l’immigration.',
    ],
    actionUrl: 'https://tdac.immigration.go.th',
    actionLabel: 'Ouvrir le portail officiel TDAC',
  },
  {
    id: 'passport',
    title: 'Passeport valide + 6 mois',
    category: 'obligatoire',
    statusLabel: 'Obligatoire',
    summary:
      'Votre passeport français doit être valide au moins 6 mois après la date d’entrée en Thaïlande et en parfait état.',
    details: [
      'Date d’expiration minimale requise : 9 juin 2027 ou ultérieure.',
      'Aucune page déchirée ou abîmée (les autorités thaïlandaises et compagnies aériennes sont strictes).',
      'Le nom sur le billet (ALVA CAROLINE DALERY) doit correspondre exactement au passeport.',
    ],
  },
  {
    id: 'onward-ticket',
    title: 'Billet de retour ou de continuation',
    category: 'attention',
    statusLabel: 'À vérifier / Réserver',
    deadline: 'Avant le départ (8 déc.)',
    summary:
      'Votre réservation Trip.com actuelle est un aller simple (Paris → Bangkok). La compagnie Etihad à l’embarquement et l’immigration peuvent exiger la preuve de sortie de Thaïlande sous 30 jours.',
    details: [
      'En exemption de visa, la durée de séjour autorisée est de 30 jours maximum par entrée.',
      'Si vous n’avez pas encore de vol retour ou vers un pays voisin (ou Nouméa), prévoyez un billet de continuation confirmé avant le 8 décembre.',
    ],
  },
  {
    id: 'visa-exemption',
    title: 'Exemption de visa (Tourisme ≤ 30 jours)',
    category: 'obligatoire',
    statusLabel: 'Aucun visa requis à l’avance',
    summary:
      'Pour un passeport français en séjour touristique, l’entrée est exemptée de visa jusqu’à 30 jours.',
    details: [
      'Prolongation possible une fois de 30 jours supplémentaires auprès d’un bureau d’immigration en Thaïlande (frais : 1 900 THB).',
      'Si vous prévoyez un séjour plus long sans sortie du territoire, un e-Visa touristique doit être demandé sur thaievisa.go.th.',
    ],
    actionUrl: 'https://www.thaievisa.go.th',
    actionLabel: 'Portail officiel Thai e-Visa',
  },
  {
    id: 'hotel-proof',
    title: 'Justificatif d’hébergement',
    category: 'obligatoire',
    statusLabel: 'Prêt (Agoda #728618583)',
    summary:
      'Confirmation de réservation payée pour les 4 premières nuits à Happy Station Bangkok (9–13 déc. 2026).',
    details: [
      'Gardez la confirmation Agoda accessible hors ligne sur votre téléphone (et/ou imprimée).',
      'L’adresse complète servira également pour le formulaire TDAC et les taxis à l’arrivée.',
    ],
  },
  {
    id: 'funds',
    title: 'Justificatif de fonds (20 000 THB)',
    category: 'recommande',
    statusLabel: 'Contrôle aléatoire',
    summary:
      'L’immigration thaïlandaise peut demander de justifier de moyens financiers suffisants équivalents à 20 000 THB (~550 €) par personne.',
    details: [
      'Prévoir un peu d’espèces (EUR ou THB) et une carte bancaire fonctionnelle / accès appli bancaire.',
    ],
  },
  {
    id: 'idp',
    title: 'Permis de conduire international (DITTT NC)',
    category: 'attention',
    statusLabel: 'Urgent — Délai 15 jours',
    deadline: 'Dépôt immédiat (avant départ)',
    summary:
      'Dossier papier à déposer au guichet de la DITTT (Nouméa ou Koné) par votre amie, avec permis national original en bon état et procuration pour le retrait.',
    details: [
      'Délai de traitement confirmé par la DITTT le 23 nov. : 15 jours (très serré avant le 8 déc.).',
      'Paiement sur place au guichet (espèces ou carte bleue, plus de timbre fiscal depuis juillet 2025).',
      'Guichet Nouméa : 1 bis rue Edouard Unger, Bât. E Rdc, Vallée du Tir (lun–ven, 08h00–15h00).',
    ],
    actionUrl: 'https://dittt.gouv.nc/permis-de-conduire/les-droits-conduire/permis-international',
    actionLabel: 'Formulaire & pièces DITTT',
  },
  {
    id: 'insurance',
    title: 'Assurance voyage & santé',
    category: 'recommande',
    statusLabel: 'À vérifier',
    summary:
      'Vérifiez votre couverture rapatriement / frais médicaux à l’étranger (carte bancaire Visa Premier / Amex ou contrat dédié) et téléchargez l’attestation.',
    details: [
      'Les frais hospitaliers en Thaïlande (cliniques privées) peuvent être élevés sans attestation d’assurance.',
    ],
  },
  {
    id: 'esim-saily',
    title: 'eSIM de démarrage (Saily 1–3 Go)',
    category: 'recommande',
    statusLabel: 'Avant le départ',
    summary:
      'Achetez et installez l’eSIM Saily en avance (sur Wi-Fi en France), puis activez-la à l’atterrissage à Bangkok avant de passer sur une eSIM locale AIS/True en ville.',
    details: [
      'Le décompte des jours (7j pour 1 Go ~2,99 $, 30j pour 3 Go ~4,99 $) ne démarre qu’à la connexion au réseau thaïlandais (dans la limite de 30 jours après l’achat).',
      'Une fois à Bangkok, passez en boutique AIS ou True/dtac (avec passeport) pour un forfait local mensuel (~200–350 THB/mois) bien moins cher sur la durée.',
    ],
    actionUrl: 'https://saily.com/esim-thailand/',
    actionLabel: 'Prendre une eSIM Saily (Thaïlande)',
  },
];

export const TIMELINE: TimelineEvent[] = [
  {
    date: 'Dès maintenant',
    title: 'Passeport, billet retour & permis international',
    description:
      'Vérifier expiration passeport (≥ 9 juin 2027), prévoir billet de sortie sous 30 jours, finaliser l’envoi du dossier DITTT.',
    type: 'admin',
    urgent: true,
  },
  {
    date: '6 déc. 2026',
    time: 'Dès 05:50 Paris',
    title: 'Ouverture du formulaire TDAC',
    description: 'Remplir la Thailand Digital Arrival Card sur tdac.immigration.go.th (72h avant arrivée).',
    type: 'admin',
    urgent: true,
  },
  {
    date: '7 déc. 2026',
    time: '08:45 Paris',
    title: 'Enregistrement en ligne Etihad (EY036)',
    description: 'Check-in avec le PNR X4V6BS et choix du siège gratuit sur etihad.com.',
    type: 'flight',
  },
  {
    date: '8 déc. 2026',
    time: '14:45 Paris',
    title: 'Départ Paris CDG Terminal 1 → Abou Dhabi',
    description: 'Vol Etihad EY036. Reprise du vol EY404 confirmée par Trip.com le 27 nov.',
    type: 'flight',
  },
  {
    date: '9 déc. 2026',
    time: '11:50 BKK',
    title: 'Arrivée à Bangkok & Check-in Happy Station Bangkok',
    description: 'Vol EY404. Passage immigration avec passeport + QR code TDAC. Check-in dès 14:00 (prévoir 500 THB de caution).',
    type: 'hotel',
  },
  {
    date: '13 déc. 2026',
    time: 'Avant 12:00',
    title: 'Check-out Happy Station Bangkok',
    description: 'Fin de la réservation à Bangkok (caution de 500 THB remboursée au départ).',
    type: 'hotel',
  },
];

export const CARD_COVERAGES: CardCoverage[] = [
  {
    id: 'amex-ofina',
    name: 'American Express Qantas Gold (OFINA)',
    insurer: 'Europ Assistance',
    maxDuration: '90 jours consécutifs hors Nouvelle-Calédonie',
    medicalCap: 'Urgence médicale & rapatriement (selon contrat OFINA)',
    deductible: 'Variable selon sinistre',
    condition: 'Billet payé avec la carte (350,34 €) • Résidence NC requise',
    verdict:
      'Insuffisante pour un séjour jusqu’en mai (5–6 mois) — et le compteur des 90j hors NC a déjà commencé depuis votre arrivée en Métropole.',
  },
  {
    id: 'bourso-ultim',
    name: 'Visa BoursoBank Ultim',
    insurer: 'Chubb Assistance',
    maxDuration: '90 jours consécutifs à l’étranger',
    medicalCap: '155 000 € / assuré / sinistre',
    deductible: '50 € par sinistre',
    condition: 'Assistance médicale valide même sans avoir payé le vol avec la carte',
    verdict:
      'Couvre uniquement les 90 premiers jours (jusqu’à début mars 2027). Plus aucune couverture à partir du 91e jour.',
  },
];

export const INSURANCE_OPTIONS: InsuranceOption[] = [
  {
    id: 'acs',
    provider: 'ACS',
    plan: 'Globe Partner',
    tag: 'Le moins cher',
    estimatedPrice: '~200 – 250 € (5 mois)',
    billing: 'Forfait global à la souscription',
    medicalCap: '300 000 €',
    deductible: '0 € (ou très faible)',
    pros: [
      '30 à 40 % moins cher que Chapka Cap Aventure',
      'Couverture solide pour l’Asie du Sud-Est sans franchise lourde',
      'Rapatriement et responsabilité civile inclus',
    ],
    cons: [
      'Plafond médical (300 000 €) plus bas que Chapka',
      'Moins flexible si la date de retour en mai est incertaine',
    ],
    bestFor: 'Minimiser le budget tout en étant couvert plus de 90 jours.',
    url: 'https://www.acs-ami.com/fr/assurance-voyage/globe-partner/',
  },
  {
    id: 'heymondo',
    provider: 'Heymondo',
    plan: 'Long Séjour (Renouvelable)',
    tag: 'Le plus flexible',
    estimatedPrice: '~280 – 380 € (5 mois)',
    billing: 'Bloc de 90 jours + renouvellement au mois',
    medicalCap: '300 000 € à 1 000 000 €',
    deductible: '0 €',
    pros: [
      'Prolongeable mois par mois depuis l’app (idéal si retour en mai flou)',
      'Zéro franchise médicale',
      'Application mobile avec chat médical 24/7',
    ],
    cons: ['Un peu plus cher qu’ACS Globe Partner'],
    bestFor: 'Rester libre sur la date de retour en France (mai 2027) sans avancer 6 mois.',
    url: 'https://heymondo.fr/',
  },
  {
    id: 'chapka',
    provider: 'Chapka',
    plan: 'Cap Aventure',
    tag: 'Le plus complet',
    estimatedPrice: '~330 – 450 € (5 mois)',
    billing: 'Forfait global pour la durée choisie',
    medicalCap: 'Jusqu’à 1 000 000 €',
    deductible: '0 €',
    pros: [
      'Référence des longs voyages en Asie, 0 € de franchise',
      'Téléconsultation médicale francophone incluse',
      'Bonne couverture sports / loisirs (plongée, scooter sous conditions)',
    ],
    cons: [
      'Tarif plus élevé',
      'Remboursement partiel limité en cas de retour anticipé',
    ],
    bestFor: 'Sécurité maximale et zéro reste à charge en clinique privée.',
    url: 'https://www.chapkadirect.fr/index.php?action=produit&id=828',
  },
  {
    id: 'safetywing',
    provider: 'SafetyWing',
    plan: 'Nomad Insurance (Essential)',
    tag: 'Abonnement 4 sem.',
    estimatedPrice: '~280 – 330 $ (5 mois, 40 ans)',
    billing: 'Prélèvement automatique toutes les 4 semaines',
    medicalCap: '250 000 $',
    deductible: '250 $ par période',
    pros: [
      'Résiliable à tout moment sans engagement',
      'Souscription possible même déjà parti en voyage',
      'Multi-pays Asie sans déclaration préalable',
    ],
    cons: [
      'Franchise de 250 $ : les petites consultations (30–80 €) sont de votre poche',
      'Tranche tarifaire 40–49 ans plus élevée que les moins de 40 ans',
    ],
    bestFor: 'Voyageurs nomades déjà sur la route qui veulent un abonnement mensuel.',
    url: 'https://safetywing.com/nomad-insurance',
  },
];

export const VISA_EXTENSION_INFO = {
  window: '24 déc. 2026 → 6 janv. 2027 (dans les 14 derniers jours, idéalement 7–10j avant le 7 janv.)',
  bangkokOffice: 'IT Square Laksi Plaza (3e étage), station SRT Red Line Lak Si — Lun–Ven 08h30–15h30 (pause 12h–13h)',
  fee: '1 900 THB en espèces uniquement',
  note: 'Les 30 jours supplémentaires s’ajoutent à la fin de votre tampon actuel (aucun jour perdu). Possible aussi dans tout autre bureau d’immigration (Chiang Mai, Phuket, Krabi…).',
  checklist: [
    {
      id: 'ext-passport',
      label: 'Passeport original',
      detail: 'Avec le tampon d’entrée obtenu à l’arrivée le 9 déc. 2026.',
      prepInFrance: true,
    },
    {
      id: 'ext-photo',
      label: '2 photos d’identité couleur récentes',
      detail: 'Format 4 × 6 cm ou 3,5 × 4,5 cm (emporter des photos depuis la France évite de faire la queue aux cabines sur place).',
      prepInFrance: true,
    },
    {
      id: 'ext-copies',
      label: 'Photocopies du passeport (à prévoir en avance)',
      detail: 'Page d’identité du passeport (à imprimer en France en 2 exemplaires) + page du tampon d’entrée (à photocopier sur place pour quelques bahts).',
      prepInFrance: true,
    },
    {
      id: 'ext-hotel',
      label: 'Justificatif d’hébergement en cours + TM.30',
      detail: 'Confirmation de votre hôtel/hostel du moment avec adresse complète (l’établissement déclare votre présence via le formulaire TM.30).',
      prepInFrance: false,
    },
    {
      id: 'ext-tdac',
      label: 'Copie / QR code du TDAC',
      detail: 'Avoir le PDF ou la capture d’écran du TDAC rempli avant le départ sous la main si l’agent le demande.',
      prepInFrance: false,
    },
    {
      id: 'ext-tm7',
      label: 'Formulaire TM.7 + stylo',
      detail: 'Fourni gratuitement sur place au bureau d’immigration (à remplir à la main).',
      prepInFrance: false,
    },
    {
      id: 'ext-cash',
      label: '1 900 THB en espèces',
      detail: 'Paiement uniquement en liquide au guichet (pas de carte bancaire).',
      prepInFrance: false,
    },
  ] as VisaExtensionItem[],
};

export const PACKING_LIST: PackingItem[] = [
  { id: 'pk-passport', category: 'Documents & Argent', label: 'Passeport (valide ≥ 9 juin 2027)' },
  { id: 'pk-photos', category: 'Documents & Argent', label: '2 photos d’identité couleur (pour extension visa)' },
  { id: 'pk-copies', category: 'Documents & Argent', label: '2 photocopies du passeport + attestations assurance' },
  { id: 'pk-cards', category: 'Documents & Argent', label: 'Cartes Visa BoursoBank Ultim + Amex (+ un peu d’euros en espèces)' },
  { id: 'pk-pen', category: 'Documents & Argent', label: 'Stylo noir/bleu (pour formulaires immigration TM.7)' },

  { id: 'pk-light', category: 'Vêtements', label: 'Tenues légères respirantes (coton/lin) + maillot de bain' },
  { id: 'pk-temple', category: 'Vêtements', label: 'Tenue couvrant épaules & genoux (visite des temples)' },
  { id: 'pk-warm', category: 'Vêtements', label: '1 pull / polaire légère + coupe-vent', note: 'Soirées fraîches à Chiang Mai / Pai en décembre (12–16 °C)' },
  { id: 'pk-shoes', category: 'Vêtements', label: 'Baskets confortables pour marcher + tongs' },

  { id: 'pk-powerbank', category: 'Électronique (Cabine)', label: 'Batterie externe (OBLIGATOIRE en bagage cabine, interdite en soute)' },
  { id: 'pk-adapter', category: 'Électronique (Cabine)', label: 'Adaptateur universel (prises Thaïlande type A/B/C/O)' },
  { id: 'pk-cables', category: 'Électronique (Cabine)', label: 'Chargeurs téléphone / écouteurs' },

  { id: 'pk-earplugs', category: 'Santé & Hostel', label: 'Boules Quies + masque de nuit (dortoir, train, avion)' },
  { id: 'pk-lock', category: 'Santé & Hostel', label: 'Petit cadenas (pour casier d’auberge de jeunesse)' },
  { id: 'pk-towel', category: 'Santé & Hostel', label: 'Serviette microfibre + trousse pharmacie (pansements, désinfectant, antidiarrhéique)' },
  { id: 'pk-mosquito', category: 'Santé & Hostel', label: 'Répulsif moustiques + crème solaire (moins chers/mieux dosés parfois en France)' },
];

export const THAI_PHRASES: ThaiPhrase[] = [
  { category: 'Politesse', french: 'Bonjour (femme)', phonetic: 'Sa-wat-dee kha', thai: 'สวัสดีค่ะ' },
  { category: 'Politesse', french: 'Merci (femme)', phonetic: 'Khop khun kha', thai: 'ขอบคุณค่ะ' },
  { category: 'Politesse', french: 'Excusez-moi / Pardon', phonetic: 'Kho thot kha', thai: 'ขอโทษค่ะ' },
  { category: 'Politesse', french: 'Oui / Non', phonetic: 'Chai / Mai chai', thai: 'ใช่ / ไม่ใช่' },

  { category: 'Restaurant', french: 'Pas épicé du tout', phonetic: 'Mai phet loei kha', thai: 'ไม่เผ็ดเลยค่ะ' },
  { category: 'Restaurant', french: 'Un peu épicé', phonetic: 'Phet nit noi kha', thai: 'เผ็ดนิดหน่อยค่ะ' },
  { category: 'Restaurant', french: 'L’addition, s’il vous plaît', phonetic: 'Check bin kha', thai: 'เช็คบิลค่ะ' },
  { category: 'Restaurant', french: 'Sans sucre / Sans glaçons', phonetic: 'Mai sai nam-tan / Mai sai nam-khaeng', thai: 'ไม่ใส่น้ำตาล / ไม่ใส่น้ำแข็ง' },
  { category: 'Restaurant', french: 'C’est délicieux !', phonetic: 'Aroi mak kha', thai: 'อร่อยมากค่ะ' },

  { category: 'Transport & Prix', french: 'Combien ça coûte ?', phonetic: 'Tao rai kha?', thai: 'เท่าไหร่คะ' },
  { category: 'Transport & Prix', french: 'Mettez le compteur, s’il vous plaît', phonetic: 'Poet mi-toe duay kha', thai: 'เปิดมิเตอร์ด้วยค่ะ' },
  { category: 'Transport & Prix', french: 'Arrêtez-vous ici', phonetic: 'Jot tee nee kha', thai: 'จอดที่นี่ค่ะ' },
  { category: 'Transport & Prix', french: 'Où sont les toilettes ?', phonetic: 'Hong nam yoo tee nai kha?', thai: 'ห้องน้ำอยู่ที่ไหนคะ' },

  { category: 'Urgence', french: 'J’ai besoin d’aide', phonetic: 'Chuay duay kha', thai: 'ช่วยด้วยค่ะ' },
  { category: 'Urgence', french: 'Appelez un médecin / hôpital', phonetic: 'Riak mo / Rong phayaban', thai: 'เรียกหมอ / โรงพยาบาล' },
];

export const TRANSPORT_LINKS: TransportLink[] = [
  {
    name: 'SRT D-Ticket (Trains officiels)',
    subtitle: 'Bangkok ↔ Chiang Mai, Ayutthaya, Prachuap Khiri Khan',
    tip: 'Zéro frais de bagage pour votre valise. Réservez les couchettes de nuit en avance en décembre.',
    url: 'https://www.dticket.railway.co.th/DTicketPublicWeb/home/Home',
  },
  {
    name: '12Go.asia',
    subtitle: 'Comparateur Bus VIP, Trains, Ferries & Minivans',
    tip: 'Très pratique pour réserver les bus VIP, ferries vers les îles ou trajets vers les pays voisins.',
    url: 'https://12go.asia/fr',
  },
  {
    name: 'Nakhonchai Air',
    subtitle: 'Bus VIP longue distance (Bangkok ↔ Chiang Mai / Nord)',
    tip: 'Compagnie très réputée (~15–23 €), valise en soute incluse gratuitement.',
    url: 'https://www.nakhonchaiair.com/ncaweb/',
  },
  {
    name: 'Grab / Bolt (VTC sur place)',
    subtitle: 'Déplacements en ville sans négociation',
    tip: 'Privilégiez Grab ou Bolt plutôt que les taxis sans compteur. Bolt est souvent un peu moins cher.',
    url: 'https://www.grab.com/th/en/',
  },
];

export const SAFETY_TIPS: string[] = [
  'Ne laissez JAMAIS votre passeport original en caution pour louer un scooter (proposez une photocopie + dépôt en espèces).',
  'Pour les déplacements en taxi à Bangkok, exigez le compteur (« Meter ») ou passez directement par Grab / Bolt.',
  'Ne payez jamais pour le formulaire TDAC : seul le site officiel tdac.immigration.go.th est légitime et gratuit.',
  'Les batteries externes (powerbanks) doivent impérativement voyager en bagage cabine (interdites en soute).',
  'En vol interne low-cost (AirAsia, Nok Air, VietJet), vérifiez toujours si votre valise de 20 kg en soute est incluse avant de payer.',
];


