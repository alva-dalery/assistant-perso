import {
  UserProfile,
  EmailDraft,
  ClothingItem,
  OutfitSuggestion,
  HealthData,
  RecipeItem,
  PantryItem,
  WorkoutSession,
  DisputeCase,
  PersonalProject,
} from "@/types";

export const initialUserProfile: UserProfile = {
  name: "Alva",
  energyToday: "medium",
  focusMode: false,
  morphology: "Silhouette V (Épaules dessinées, taille plus fine)",
  colorimetrySeason: "Automne Chaud (Tons terre, terracotta, olive, camel)",
  tdahNotes: "Préfère les micro-actions de 10 min, les validations en 1 clic et zéro culpabilisation.",
  emailWritingStyle: "Chaleureux, direct, professionnel sans lourdeur académique, tutoiement bienveillant ou vouvoiement cordial selon le contexte.",
};

export const initialEmails: EmailDraft[] = [
  {
    id: "mail-1",
    sender: "Marc Lefèvre",
    senderEmail: "marc.lefevre@agence-conseil.fr",
    subject: "Disponibilité pour le point d'étape du projet jeudi ?",
    receivedDate: "Aujourd'hui à 14:15",
    summary: "Demande de caler un point d'étape de 30 min jeudi après-midi.",
    suggestedReply: `Bonjour Marc,

Merci pour ton message. 

Jeudi après-midi me convient tout à fait. Je suis disponible à 14h30 ou à 16h si cela s'insère bien dans ton agenda. 

Dis-moi ce qui t'arrange le mieux et je te confirme le lien visio.

Bonne fin de journée,
Alva`,
    status: "pending_review",
    urgency: "haute",
  },
  {
    id: "mail-2",
    sender: "Claire D.",
    senderEmail: "claire@atelier-artisan.com",
    subject: "Devis pour le liner et la tuyauterie du bain nordique",
    receivedDate: "Hier à 18:30",
    summary: "Envoi du devis ajusté avec le raccord inox résistant à la chaleur.",
    suggestedReply: `Bonjour Claire,

Bien reçu le devis avec le raccord inox spécifique. C'est exactement ce qu'il nous fallait pour garantir la durabilité de l'installation du poêle.

Je valide la proposition. Peux-tu m'indiquer le délai de livraison estimé une fois le bon signé ?

Bien cordialement,
Alva`,
    status: "pending_review",
    urgency: "normale",
  },
];

export const initialClothes: ClothingItem[] = [
  {
    id: "c-1",
    name: "Surchemise en flanelle épaisse Terracotta",
    category: "veste",
    color: "Terracotta / Rouille",
    tags: ["chaud", "casual", "chic"],
    season: "mi-saison",
    morphoMatch: true,
    colorimetryMatch: true,
  },
  {
    id: "c-2",
    name: "T-shirt col rond écru coton lourd 240g",
    category: "haut",
    color: "Écru / Crème",
    tags: ["basique", "confort"],
    season: "toutes",
    morphoMatch: true,
    colorimetryMatch: true,
  },
  {
    id: "c-3",
    name: "Pantalon Chino coupe droite Kaki Olive",
    category: "bas",
    color: "Vert Olive",
    tags: ["polyvalent", "stretch"],
    season: "toutes",
    morphoMatch: true,
    colorimetryMatch: true,
  },
  {
    id: "c-4",
    name: "Bottines en cuir suédé marron cognac",
    category: "chaussures",
    color: "Cognac / Camel",
    tags: ["élégant", "imperméable"],
    season: "mi-saison",
    morphoMatch: true,
    colorimetryMatch: true,
  },
  {
    id: "c-5",
    name: "Pull en mérinos col montant Bleu Marine profond",
    category: "haut",
    color: "Bleu Marine",
    tags: ["respirant", "thermorégulateur"],
    season: "hiver",
    morphoMatch: true,
    colorimetryMatch: false, // Exemple : moins idéal selon la colorimétrie
  },
];

export const initialOutfits: OutfitSuggestion[] = [
  {
    id: "outfit-1",
    title: "Look Automne Confort & Propre",
    occasion: "Journée active & Réunions informelles",
    temperatureRange: "14°C - 19°C (Météo du jour)",
    whyItWorks: "Le col écru illumine le visage, la surchemise terracotta réchauffe le teint et structure le haut du corps.",
    items: [initialClothes[0], initialClothes[1], initialClothes[2], initialClothes[3]],
  },
];

export const initialHealthData: HealthData = {
  sleepScore: 86,
  sleepHours: 7.8,
  restingHr: 58,
  hrv: 62,
  steps: 6420,
  mindfulnessMinutes: 10,
  energyLevel: "medium",
  supplements: [
    {
      id: "sup-1",
      name: "Magnésium Bisglycinate + B6",
      timing: "matin",
      benefit: "Soutien neurotransmetteurs, réduction de l'anxiété et tension musculaire",
      taken: true,
    },
    {
      id: "sup-2",
      name: "Oméga-3 EPA concentré (2000mg)",
      timing: "matin",
      benefit: "Fluidité membranaire neuronale & régulation du focus TDAH",
      taken: true,
    },
    {
      id: "sup-3",
      name: "L-Tyrosine (500mg à jeun)",
      timing: "matin",
      benefit: "Précurseur de la dopamine pour faciliter le démarrage des tâches",
      taken: true,
    },
    {
      id: "sup-4",
      name: "Ashwagandha KSM-66 ou Théaninate",
      timing: "soir",
      benefit: "Apaisement du système nerveux sympathique (anti-TAG)",
      taken: false,
    },
  ],
};

export const initialPantry: PantryItem[] = [
  { id: "p-1", name: "Oeufs Bio plein air (x6)", category: "frais", quantity: "4 restants", status: "disponible", yukaScore: 90, yukaVerdict: "Excellent", imageUrl: "/food/oeufs-bio.jpg" },
  { id: "p-2", name: "Avocats Hass mûrs", category: "frais", quantity: "2 pièces", status: "disponible", yukaScore: 85, yukaVerdict: "Excellent", imageUrl: "/food/avocats.jpg" },
  { id: "p-3", name: "Pain au levain de seigle tranché", category: "epicerie", quantity: "1/2 pain", status: "disponible", yukaScore: 78, yukaVerdict: "Bon", imageUrl: "/food/pain-levain.jpg" },
  { id: "p-4", name: "Filets de saumon sauvage surgelés", category: "surgeles", quantity: "2 portions", status: "disponible", yukaScore: 94, yukaVerdict: "Excellent", imageUrl: "/food/saumon.jpg" },
  { id: "p-5", name: "Graines de courge & noix de cajou", category: "epicerie", quantity: "1 sachet", status: "bientot_fini", yukaScore: 88, yukaVerdict: "Excellent", imageUrl: "/food/graines-cajou.jpg" },
  { id: "p-6", name: "Huile d'olive vierge extra pressée à froid", category: "epicerie", quantity: "1 bouteille", status: "disponible", yukaScore: 95, yukaVerdict: "Excellent", imageUrl: "/food/huile-olive.jpg" },
];

export const initialRecipes: RecipeItem[] = [
  {
    id: "rec-1",
    title: "Bowl Dopamine & Oméga-3 Anti-Coup de Pompe",
    timeMinutes: 12,
    brainBenefit: "Protéines digestes + Bons lipides = Zéro pic glycémique, concentration stable.",
    costEstimatedEur: 4.80,
    ingredients: [
      { name: "2 oeufs mollets ou pochés", inStock: true, yukaScore: 90 },
      { name: "1/2 avocat en tranches", inStock: true, yukaScore: 85 },
      { name: "1 tranche de pain seigle au levain grillée", inStock: true, yukaScore: 78 },
      { name: "Poignée de jeunes pousses d'épinards", inStock: false, yukaScore: 95 },
      { name: "Graines de courge torréfiées au tamari", inStock: true, yukaScore: 88 },
    ],
    instructions: [
      "Faire cuire les oeufs 6 min dans l'eau bouillante pour un coeur coulant.",
      "Toaster la tranche de pain au levain.",
      "Dresser l'avocat et les pousses d'épinards assaisonnées d'huile d'olive.",
      "Déposer les oeufs et parsemer de graines croquantes.",
    ],
  },
];

export const initialWorkouts: WorkoutSession[] = [
  {
    id: "w-low",
    title: "Déverrouillage & Régulation Nerveuse (Anti-Blocage TDAH)",
    durationMinutes: 8,
    energyLevelRequired: "low",
    focus: "Mobilité douce, respiration diaphragmatique & décharge de cortisol",
    exercises: [
      { name: "Respiration 4-7-8 au sol", durationOrReps: "2 minutes", tip: "Calme l'amygdale et fait baisser le stress instantanément" },
      { name: "Chat-Chameau (Cat-Cow) lent", durationOrReps: "10 cycles fluides", tip: "Mobilise la colonne vertébrale sans forcer" },
      { name: "Posture de l'enfant avec étirement des épaules", durationOrReps: "2 minutes", tip: "Détente profonde du bas du dos" },
      { name: "Squats au poids du corps doux", durationOrReps: "10 répétitions", tip: "Rappeler au cerveau que le corps est en mouvement" },
    ],
  },
  {
    id: "w-med",
    title: "Circuit Dopamine & Renforcement Express",
    durationMinutes: 20,
    energyLevelRequired: "medium",
    focus: "Gainage, jambes et cardio modéré pour stimuler la clarté mentale",
    exercises: [
      { name: "Fentes alternées lentes", durationOrReps: "12 répétitions / jambe", tip: "Garde le dos bien droit" },
      { name: "Pompes surélevées ou au sol", durationOrReps: "10 à 12 répétitions", tip: "Contraction contrôlée des pectoraux et gainage" },
      { name: "Planche dynamique (toucher épaules)", durationOrReps: "45 secondes", tip: "Évite de balancer le bassin" },
      { name: "Jumping Jacks modérés ou Shadow Boxing", durationOrReps: "60 secondes", tip: "Libération endorphinique immédiate" },
    ],
  },
  {
    id: "w-high",
    title: "Session Puissance & Cardio TDAH (Plein Régime)",
    durationMinutes: 35,
    energyLevelRequired: "high",
    focus: "Dépense énergétique complète, renforcement fonctionnel & endorphines maximales",
    exercises: [
      { name: "Échauffement articulaire dynamique", durationOrReps: "3 minutes", tip: "Rotations chevilles, genoux, hanches et épaules" },
      { name: "Squats sautés ou Squats profonds", durationOrReps: "15 répétitions", tip: "Amorti souple sur l'avant du pied" },
      { name: "Burpees adaptés sans choc", durationOrReps: "10 répétitions", tip: "Rythme soutenu pour faire monter le cardio" },
      { name: "Mountain Climbers rythmés", durationOrReps: "45 secondes", tip: "Gainage fort et genoux vers les coudes" },
      { name: "Étirements longs et retour au calme", durationOrReps: "4 minutes", tip: "Respiration ventrale pour réguler le rythme cardiaque" },
    ],
  },
];

export const initialDisputes: DisputeCase[] = [
  {
    id: "disp-allianz-perone",
    title: "Sinistre Corporel — Fracture du péroné (Wam Park / Allianz)",
    adversary: "Allianz (RC Pro Wam Park Condrieu)",
    referenceNumber: "2207GACNC00130 / B2250073846 / 22500000070720",
    status: "action_requise",
    nextDeadline: "16 Décembre 2026 (convocation Nouméa impossible)",
    localFolder: "Accident péroné",
    gmailKeywords: [
      "2207GACNC00130",
      "B2250073846",
      "22500000070720",
      "Allianz",
      "Maillaud",
      "Idoux",
      "péroné",
      "Wam Park",
      "expertise",
      "consolidation",
    ],
    summary:
      "Accident du 30/07/2022 au Wam Park de Condrieu (bascule d'un module gonflable sous-gonflé) : fracture du péroné gauche, ostéosynthèse (vis/plaque), 45 jours de plâtre sans appui, 3 mois d'arrêt de travail, 42 séances de kinésithérapie et ablation du matériel le 20/07/2023. Consolidation fixée le 23/01/2026. Résidence en région lyonnaise depuis juin 2026 : expertise médicale bloquée car Allianz a désigné 2 médecins à Nouméa.",
    actionRequired:
      "Envoyer le mail/LRAR à Allianz (sinistre.nc@sami-allianz.fr, corporel@allianz.fr, dpr.om@sami-allianz.fr) avec justificatif de domicile en région lyonnaise pour désigner un médecin expert à Lyon sous 15 jours et confirmer l'impossibilité d'honorer la convocation du 16/12/2026 à Nouméa.",
    kpis: [
      {
        label: "Frais santé avancés",
        value: "2 407,62 €",
        sub: "287 305 CFP (dont 254,12 € à charge)",
        tone: "neutral",
      },
      {
        label: "Pertes CA estimées",
        value: "20 893,98 €",
        sub: "2022 : 11 923,09 € · 2023 : 8 970,89 €",
        tone: "warning",
      },
      {
        label: "Provision reçue",
        value: "2 100,00 €",
        sub: "Versée le 03/02/2026 (sans décompte)",
        tone: "success",
      },
      {
        label: "Soins & arrêt",
        value: "2 op. / 42 kinés",
        sub: "45 j plâtre · 3 mois arrêt · consolidation 23/01/2026",
        tone: "neutral",
      },
    ],
    contacts: [
      {
        name: "Allianz Outre-Mer Solutions (ASSURPAC SARL)",
        role: "Gestionnaire sinistre RC Pro (Dossier 2207GACNC00130)",
        email: "sinistre.nc@sami-allianz.fr",
        phone: "+687 28 09 51",
      },
      {
        name: "Allianz FR — Service Corporel",
        role: "Gestion corporelle Métropole (Sinistre B2250073846)",
        email: "corporel@allianz.fr",
      },
      {
        name: "Service Défense Pénale & Recours (DPR)",
        role: "Garantie personnelle — Contrat NOH",
        email: "dpr.om@sami-allianz.fr",
      },
      {
        name: "Dr Claude MAILLAUD",
        role: "2e médecin expert désigné (Nouméa — convocation 16/12/2026)",
      },
      {
        name: "Dr Véronique IDOUX",
        role: "1er médecin expert désigné (Nouméa)",
      },
    ],
    blockers: [
      {
        title: "Expertise médicale localisée à Nouméa",
        detail:
          "Deux médecins de Nouméa ont été désignés (Dr IDOUX puis Dr MAILLAUD) alors que la victime réside en région lyonnaise depuis juin 2026 (> 16 000 km). Le RDV du 16/12/2026 à 13h30 est impossible à honorer.",
        severity: "haute",
      },
      {
        title: "Aucune réponse du service corporel depuis le 26/01/2026",
        detail:
          "Le certificat de consolidation a été envoyé le 26/01/2026 ; depuis, deux relances sans réponse (07/05 et 25/05) et un changement d'interlocuteur.",
        severity: "haute",
      },
      {
        title: "Garantie défense-recours (contrat NOH) sans suite",
        detail: "Dossier transmis au service DPR le 01/07/2026, aucune analyse communiquée.",
        severity: "moyenne",
      },
      {
        title: "Provision de 2 100 € non motivée",
        detail:
          "Aucun décompte des postes indemnisés n'a été fourni, face à 254,12 € de reste à charge, 424,74 € de frais pro fixes et 20 893,98 € de pertes de CA.",
        severity: "moyenne",
      },
    ],
    actionsPlan: [
      "Envoyer par mail/LRAR à sinistre.nc@sami-allianz.fr, corporel@allianz.fr et dpr.om@sami-allianz.fr la demande de désignation d'un expert à Lyon sous 15 jours avec justificatif de domicile, en actant l'impossibilité d'honorer le RDV du 16/12/2026.",
      "Relancer le service DPR (dpr.om@sami-allianz.fr) sur la mobilisation de la garantie défense-recours du contrat NOH.",
      "Exiger d'Allianz un point écrit détaillé sur l'indemnisation : postes retenus, décompte de la provision de 2 100 €, calendrier.",
      "Faire chiffrer les préjudices non chiffrés (souffrances endurées, préjudice esthétique/cicatrice, agrément, incidence pro, psychologique) par médecin traitant ou médecin de recours.",
      "Récupérer dans Gmail les 8 pièces manquantes du dossier (certificat consolidation, 3 radios, RIB BNC, contrat NOH, billet A/R, photo module).",
    ],
    financialItems: [
      {
        label: "Frais de santé avancés (pièces 01 à 20)",
        amount: "2 407,62 € (287 305 CFP)",
        note: "Non cumulé directement pour éviter double comptage avec remboursements mutuelle/CAFAT",
        status: "info",
      },
      {
        label: "Reste à charge sur frais de santé",
        amount: "254,12 € (30 325 CFP)",
        note: "Inclut taxi VSL 96 € et protège-plâtre 24,75 € non remboursés",
        status: "du",
      },
      {
        label: "Frais professionnels fixes (3 mois d'arrêt)",
        amount: "424,74 € (50 688 CFP)",
        note: "Adobe CC 59,99 € + Adobe Stock 35,99 € + Banque 13,92 € + RC Pro 31,68 €/mois",
        status: "du",
      },
      {
        label: "Perte de chiffre d'affaires 2022",
        amount: "11 923,09 € (1 422 803 CFP)",
        note: "3 mois d'arrêt complet + 2 mois à 50 % (CA 2022 : 23 846 € vs 2021 : 26 125 €)",
        status: "du",
      },
      {
        label: "Perte de chiffre d'affaires 2023 (estimation)",
        amount: "≥ 8 970,89 € (1 070 512 CFP)",
        note: "Répercussion des opportunités perdues et 2e opération (CA 2023 : 26 798 €)",
        status: "du",
      },
      {
        label: "Billet A/R Nouméa–Lyon + Temps de travail perdu",
        amount: "1 558,68 € + 48,5 h et 2,5 j",
        note: "SNCF remboursé (89,40 €) ; BlaBlaCar bon d'achat 8,24 €",
        status: "info",
      },
      {
        label: "Provision déjà versée par Allianz (03/02/2026)",
        amount: "− 2 100,00 €",
        note: "Solde net des postes chiffrés retenus après provision : 19 472,84 € (hors préjudices à évaluer)",
        status: "paye",
      },
    ],
    documents: [
      { code: "Synthèse", category: "00 - Synthèse & courriers", title: "Synthèse complète du sinistre (30/07/2022)", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/00%20-%20Synth%C3%A8se%20et%20courriers/SYNTH%C3%88SE%20-%20Sinistre%20du%2030-07-2022.md", status: "transmis" },
      { code: "Doléances", category: "00 - Synthèse & courriers", title: "Lettre de doléances du 16/08/2022", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/00%20-%20Synth%C3%A8se%20et%20courriers/Lettre%20de%20dol%C3%A9ances%20-%202022-08-16.pdf", status: "transmis" },
      { code: "Avenant", category: "00 - Synthèse & courriers", title: "Avenant à la lettre de doléances du 11/01/2026", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/00%20-%20Synth%C3%A8se%20et%20courriers/Avenant%20lettre%20de%20dol%C3%A9ances%20-%202026-01-11.pdf", status: "transmis" },
      { code: "Mail 12/11", category: "00 - Synthèse & courriers", title: "Projet de mail Allianz — expertise hors territoire (12/11/2026)", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/00%20-%20Synth%C3%A8se%20et%20courriers/Mail%20Allianz%20-%20expertise%20hors%20territoire%20-%2012-11-2026.md", status: "archive" },
      { code: "Excel", category: "00 - Synthèse & courriers", title: "Tableau récapitulatif des frais engagés et remboursés (.xlsx)", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/00%20-%20Synth%C3%A8se%20et%20courriers/Tableau%20Excel%20r%C3%A9capitulatif%20des%20frais%20engag%C3%A9s%20et%20des%20sommes%20rembours%C3%A9es.xlsx", status: "transmis" },

      { code: "Nov 2026", category: "01 - Correspondance Allianz", title: "Convocation expertise 16/12/2026 — Dr MAILLAUD (Nouméa)", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/01%20-%20Correspondance%20assurance%20Allianz/2026-11%20-%20Convocation%20expertise%2016-12-2026%20-%20Dr%20MAILLAUD%20(Noum%C3%A9a).pdf", status: "transmis" },
      { code: "Sep 2026", category: "01 - Correspondance Allianz", title: "Expertise médicale — Dr IDOUX (Nouméa)", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/01%20-%20Correspondance%20assurance%20Allianz/2026-09%20-%20Expertise%20m%C3%A9dicale%20-%20Dr%20IDOUX%20(Noum%C3%A9a).pdf", status: "transmis" },
      { code: "Jul–Aoû 26", category: "01 - Correspondance Allianz", title: "DPR RC Pro (Allianz FR)", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/01%20-%20Correspondance%20assurance%20Allianz/2026-07%20%C3%A0%202026-08%20-%20DPR%20RC%20Pro%20(Allianz%20FR).pdf", status: "transmis" },
      { code: "Jan–Fév 26", category: "01 - Correspondance Allianz", title: "Certificat de consolidation et virement 2 100 €", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/01%20-%20Correspondance%20assurance%20Allianz/2026-01%20%C3%A0%202026-02%20-%20Certificat%20de%20consolidation%20et%20virement%202100%20EUR.pdf", status: "transmis" },
      { code: "2023–2026", category: "01 - Correspondance Allianz", title: "Suivi du dossier (RIB, avenant, relances)", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/01%20-%20Correspondance%20assurance%20Allianz/2023-02%20%C3%A0%202026-05%20-%20Suivi%20du%20dossier%20(RIB%2C%20avenant%2C%20relances).pdf", status: "transmis" },

      { code: "01", category: "02 - Frais de santé (01 à 20)", title: "Remboursement Urgences", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/01%20-%20Remboursement%20Urgences.pdf", status: "transmis" },
      { code: "02", category: "02 - Frais de santé (01 à 20)", title: "Taxi VSL — Lettre mutuelle de non-prise en charge", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/02%20-%20Taxi%20-%20Lettre%20mutuelle%20de%20non%20prise%20en%20charge.pdf", status: "transmis" },
      { code: "03", category: "02 - Frais de santé (01 à 20)", title: "Opération péroné (ostéosynthèse)", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/03%20-%20Op%C3%A9ration%20p%C3%A9ron%C3%A9.pdf", status: "transmis" },
      { code: "04", category: "02 - Frais de santé (01 à 20)", title: "Facture protège-plâtre étanche", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/04%20-%20Facture%20Prot%C3%A8ge%20platre%20%C3%A9tanche.pdf", status: "transmis" },
      { code: "05", category: "02 - Frais de santé (01 à 20)", title: "Visite de contrôle", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/05%20-%20Visite%20de%20controle.pdf", status: "transmis" },
      { code: "06", category: "02 - Frais de santé (01 à 20)", title: "Retrait du plâtre", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/06%20-%20Retrait%20du%20platre.pdf", status: "transmis" },
      { code: "07", category: "02 - Frais de santé (01 à 20)", title: "Location fauteuil roulant", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/07%20-%20Location%20fauteuil.pdf", status: "transmis" },
      { code: "08", category: "02 - Frais de santé (01 à 20)", title: "Facture Decathlon — Achat vêtements larges", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/08%20-%20Facture%20Decathlon%20-%20Achat%20v%C3%AAtements%20larges.pdf", status: "transmis" },
      { code: "09", category: "02 - Frais de santé (01 à 20)", title: "Kinésithérapie (France)", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/09%20-%20Kin%C3%A9%20(France).pdf", status: "transmis" },
      { code: "10", category: "02 - Frais de santé (01 à 20)", title: "Bas de contention — non-prise en charge mutuelle", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/10%20-%20Pharmacie%20-%20Bas%20de%20contention%20-%20Lettre%20mutuelle%20de%20non%20prise%20en%20charge.pdf", status: "transmis" },
      { code: "11", category: "02 - Frais de santé (01 à 20)", title: "Infirmières — Injections Lovenox", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/11%20-%20Infirm%C3%A8res%20-%20Injections%20Lovenox.pdf", status: "transmis" },
      { code: "12", category: "02 - Frais de santé (01 à 20)", title: "Laboratoire — Prises de sang", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/12%20-%20Laboratoire%20-%20Prises%20de%20sang.pdf", status: "transmis" },
      { code: "13", category: "02 - Frais de santé (01 à 20)", title: "Pharmacie", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/13%20-%20Pharmacie.pdf", status: "transmis" },
      { code: "14", category: "02 - Frais de santé (01 à 20)", title: "Kinésithérapie (Nouvelle-Calédonie)", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/14%20-%20Kin%C3%A9%20(NC).pdf", status: "transmis" },
      { code: "15", category: "02 - Frais de santé (01 à 20)", title: "Radiologie", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/15%20-%20Radiologie.pdf", status: "transmis" },
      { code: "16", category: "02 - Frais de santé (01 à 20)", title: "Chirurgien — RDV pré-opératoire", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/16%20-%20Chirurgien%20-%20RDV%20pr%C3%A9-op%C3%A9ratoire.pdf", status: "transmis" },
      { code: "17", category: "02 - Frais de santé (01 à 20)", title: "Anesthésiste — RDV pré-opératoire", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/17%20-%20Anesth%C3%A9siste%20-%20RDV%20pr%C3%A9-op%C3%A9ratoire.pdf", status: "transmis" },
      { code: "18", category: "02 - Frais de santé (01 à 20)", title: "Opération retrait matériel vis cheville", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/18%20-%20Op%C3%A9ration%20retrait%20mat%C3%A9riel%20vis%20cheville.pdf", status: "transmis" },
      { code: "19", category: "02 - Frais de santé (01 à 20)", title: "Pharmacie — Médicaments post-opératoires", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/19%20-%20Pharmacie%20-%20M%C3%A9dicaments%20post-op%C3%A9ratoire.pdf", status: "transmis" },
      { code: "20", category: "02 - Frais de santé (01 à 20)", title: "Kinésithérapie (NC) — Suite retrait matériel", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/02%20-%20Pi%C3%A8ces%20de%20frais%20de%20sant%C3%A9%20(01%20%C3%A0%2020)/20%20-%20Kin%C3%A9%20(NC)%20-%20Suite%20op%C3%A9ration%20retrait%20mat%C3%A9riel.pdf", status: "transmis" },

      { code: "22", category: "03 - Impact pro & fiscal (22 à 24)", title: "Avis d'arrêt de travail (3 mois)", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/03%20-%20Impact%20professionnel%20et%20fiscal%20(22%20%C3%A0%2024)/22%20-%20Avis%20d%27arr%C3%AAt%20de%20travail.pdf", status: "transmis" },
      { code: "23a–23g", category: "03 - Impact pro & fiscal (22 à 24)", title: "Avis d'imposition 2018 à 2024 (7 fichiers)", note: "Dossier 23 - Impôts (2018 à 2024)", status: "transmis" },
      { code: "24a", category: "03 - Impact pro & fiscal (22 à 24)", title: "Factures Adobe Creative Cloud Pro", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/03%20-%20Impact%20professionnel%20et%20fiscal%20(22%20%C3%A0%2024)/24%20-%20Frais%20professionnels/24a%20-%20Frais%20professionnels%20-%20Factures%20Adobe%20Creative%20Cloud%20Pro%20copie.pdf", status: "transmis" },
      { code: "24b", category: "03 - Impact pro & fiscal (22 à 24)", title: "Factures Adobe Stock", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/03%20-%20Impact%20professionnel%20et%20fiscal%20(22%20%C3%A0%2024)/24%20-%20Frais%20professionnels/24b%20-%20Frais%20professionnels%20-%20Factures%20Adobe%20Stock.pdf", status: "transmis" },
      { code: "24c", category: "03 - Impact pro & fiscal (22 à 24)", title: "Frais bancaires professionnels 2022", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/03%20-%20Impact%20professionnel%20et%20fiscal%20(22%20%C3%A0%2024)/24%20-%20Frais%20professionnels/24c%20-%20Frais%20professionnels%20-%20Frais%20bancaires%20professionnels%202022.pdf", status: "transmis" },
      { code: "24d", category: "03 - Impact pro & fiscal (22 à 24)", title: "Échéancier Assurance Responsabilité Professionnelle", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/03%20-%20Impact%20professionnel%20et%20fiscal%20(22%20%C3%A0%2024)/24%20-%20Frais%20professionnels/24d%20-%20Frais%20professionnels%20-%20%C3%89ch%C3%A9ancier%20frais%20Assurance%20Responsabilit%C3%A9%20Professionnelle.pdf", status: "transmis" },

      { code: "21", category: "04 - Situation financière & Photos (21 & 25)", title: "Attestation clôture compte PEL BNC", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/04%20-%20Situation%20financi%C3%A8re%20(pi%C3%A8ce%2021)/21%20-%20Attestation%20cloture%20compte%20PEL%20BNC.pdf", status: "transmis" },
      { code: "25", category: "04 - Situation financière & Photos (21 & 25)", title: "Photo de la cicatrice au 11/01/2026", fileUrl: "/api/disputes/file?path=Accident%20p%C3%A9ron%C3%A9/05%20-%20Photos%20(pi%C3%A8ce%2025)/25%20-%20Photo%20cicatrice%20au%2011-01-2026.JPG", status: "transmis" },

      { code: "Manquant", category: "À récupérer (Gmail)", title: "Certificat médical de consolidation du 23/01/2026", status: "a_recuperer", note: "À extraire des PJ Gmail (envoyé le 26/01)" },
      { code: "Manquant", category: "À récupérer (Gmail)", title: "3 comptes rendus de radiologie (02/11/2022, 29/09/2023, 05/01/2026)", status: "a_recuperer", note: "À extraire des PJ Gmail" },
      { code: "Manquant", category: "À récupérer (Gmail)", title: "RIB BNC, conditions contrat NOH, justificatifs billet A/R & photo module", status: "a_recuperer", note: "Cités dans les échanges" },
    ],
    history: [
      {
        date: "12 Novembre 2026",
        category: "Expertise",
        action: "Refus motivé au Dr MAILLAUD (hors du territoire) et projet de mail à Allianz pour expert à Lyon.",
        detail: "Rappel de la résidence en région lyonnaise depuis juin 2026 et de l'accord antérieur sur un expert lyonnais.",
      },
      {
        date: "10 Novembre 2026",
        category: "Expertise",
        action: "Convocation du Dr Claude MAILLAUD pour une expertise le 16/12/2026 à 13h30 à Nouméa.",
        detail: "2e médecin désigné à Nouméa (1 rue Lacave Laplagne, Trianon) — déplacement impossible (> 16 000 km).",
      },
      {
        date: "29 Septembre 2026",
        category: "Assurance",
        action: "Communication des références complètes du dossier à Allianz Outre-Mer.",
        detail: "Dossier 2207GACNC00130, contrat CP500000061534, sinistre B2250073846.",
      },
      {
        date: "22 Septembre 2026",
        category: "Assurance",
        action: "Allianz Outre-Mer demande le numéro de sinistre.",
      },
      {
        date: "21 Septembre 2026",
        category: "Expertise",
        action: "Demande de réattribution de l'expertise médicale en région lyonnaise.",
        detail: "Notification écrite de la résidence en Métropole depuis juin 2026.",
      },
      {
        date: "10 Septembre 2026",
        category: "Expertise",
        action: "Relance du Dr IDOUX (messages des 23/07 et 03/08 restés sans réponse).",
      },
      {
        date: "04 Août 2026",
        category: "Expertise",
        action: "Allianz FR annonce que le Dr Véronique IDOUX (Nouméa) doit examiner le dossier.",
      },
      {
        date: "01 Juillet 2026",
        category: "Assurance",
        action: "Dossier transmis au service Défense pénale et recours (DPR) pour le contrat NOH.",
      },
      {
        date: "07 & 25 Mai 2026",
        category: "Assurance",
        action: "Deux relances adressées à Allianz concernant les délais et pièces manquantes (sans réponse).",
      },
      {
        date: "03 Février 2026",
        category: "Assurance",
        action: "Réception d'un virement de provision de 2 100 € par Allianz (sans décompte détaillé).",
      },
      {
        date: "26 Janvier 2026",
        category: "Assurance",
        action: "Envoi à Allianz du certificat de consolidation et de 3 comptes rendus de radiologie.",
      },
      {
        date: "23 Janvier 2026",
        category: "Santé",
        action: "Certificat médical de consolidation établi (avec séquelles, ~3,5 ans après l'accident).",
      },
      {
        date: "11 Janvier 2026",
        category: "Juridique",
        action: "Envoi de l'avenant à la lettre de doléances + 36 pièces jointes.",
        detail: "2 407,62 € de frais avancés (254,12 € à charge), 20 893,98 € de pertes de CA, 424,74 € de frais pro, photo cicatrice (pièce 25).",
      },
      {
        date: "28 Juillet – 15 Septembre 2023",
        category: "Santé",
        action: "12 séances de kinésithérapie post-opératoires à Nouméa (séances 31 à 42, pièce 20).",
      },
      {
        date: "20 Juillet 2023",
        category: "Santé",
        action: "Ablation du matériel (vis et plaque) sous anesthésie générale à la Clinique Kuindo-Magnin (Nouméa, pièce 18).",
      },
      {
        date: "11 & 17 Juillet 2023",
        category: "Santé",
        action: "Consultations pré-opératoires : chirurgien Dr Walraff (pièce 16) et anesthésiste Dr Castanie (pièce 17).",
      },
      {
        date: "06 – 07 Février 2023",
        category: "Assurance",
        action: "Allianz demande un RIB pour verser les fonds ; RIB BNC transmis le 07/02 (aucun virement avant 2026).",
      },
      {
        date: "18 Novembre 2022",
        category: "Santé",
        action: "Radiographie de contrôle de la fracture au centre Le Kariba, Nouméa (pièce 15).",
      },
      {
        date: "07 Novembre – 02 Décembre 2022",
        category: "Professionnel",
        action: "Reprise d'activité indépendante à 50 % et fin des 10 dernières séances de kinésithérapie.",
      },
      {
        date: "29 Septembre – 02 Décembre 2022",
        category: "Santé",
        action: "25 séances de kinésithérapie à Nouméa (séances 6 à 30, cabinet P. Eschenbrenner, pièce 14) + fauteuil roulant le 30/09 (pièce 07).",
      },
      {
        date: "26 Septembre 2022",
        category: "Administratif",
        action: "Retour en Nouvelle-Calédonie pour poursuite des soins.",
      },
      {
        date: "13 – 23 Septembre 2022",
        category: "Santé",
        action: "Retrait du plâtre après 45 jours (13/09, pièce 06) puis 5 séances de kinésithérapie en France (pièce 09).",
      },
      {
        date: "16 Août 2022",
        category: "Juridique",
        action: "Envoi de la lettre de doléances (5 pages + 7 PJ) au Wam Park + visite de contrôle (pièce 05).",
      },
      {
        date: "01 Août – 06 Novembre 2022",
        category: "Professionnel",
        action: "Arrêt de travail de 3 mois (activité graphiste indépendante interrompue, pièce 22).",
      },
      {
        date: "01 – 02 Août 2022",
        category: "Santé",
        action: "Ostéosynthèse au CH Pierre Oudot (Bourgoin-Jallieu, pièce 03), taxi VSL 96 € (pièce 02), sortie le 02/08 et annulation trains/bus.",
      },
      {
        date: "30 – 31 Juillet 2022",
        category: "Accident",
        action: "Accident au Wam Park de Condrieu (module gonflable sous-gonflé) : fracture du péroné gauche, urgences HCL Lyon Sud (pièce 01), début Lovenox (pièce 11).",
      },
      {
        date: "21 Octobre 2021 & 16 Juillet 2022",
        category: "Administratif",
        action: "Réservation (21/10/2021) et arrivée en Métropole (16/07/2022) — billet A/R Nouméa–Lyon 1 558,68 €.",
      },
    ],
    draftedLetter: {
      subject:
        "Dossier 2207GACNC00130 / sinistre B2250073846 — Expertise médicale : impossibilité d'assister à la convocation du 16/12/2026 à Nouméa et demande de désignation d'un expert en métropole",
      legalBasis:
        "Responsabilité civile professionnelle (contrat CP500000061534) & garantie Défense Pénale et Recours (contrat NOH)",
      body: `Madame, Monsieur,

Je fais suite à la convocation reçue le 10 novembre 2026 du Docteur Claude MAILLAUD, qui me propose une expertise médicale le mercredi 16 décembre 2026 à 13 h 30 à Nouméa, dans le cadre du sinistre référencé ci-dessus.

1. Rappel de ma situation
Je réside depuis juin 2026 en métropole, dans la région lyonnaise, pour une durée indéterminée. Je vous ai informés de cette situation à plusieurs reprises (20/07/2026, 21/09/2026, 29/09/2026 et 12/11/2026). Le Docteur MAILLAUD est donc le deuxième médecin désigné à Nouméa, alors que ma localisation actuelle vous a été communiquée par écrit. Je ne peux pas me rendre à cette convocation qui suppose un déplacement de plus de 16 000 km.

2. Mes demandes
1. Désigner un médecin expert dans la région lyonnaise, comme vous l'avez indiqué être en mesure de le faire, dans un délai de quinze jours à compter de ce message.
2. Confirmer par écrit que mon absence à la convocation du 16 décembre 2026 ne constitue pas un refus de me soumettre à l'expertise et qu'aucune décision de clôture ou de forclusion ne sera prise de ce fait.
3. À défaut, si vous maintenez l'expertise à Nouméa, m'indiquer par écrit la prise en charge intégrale des frais de déplacement et d'hébergement.

3. Éléments déjà transmis
Pour mémoire, le certificat médical de consolidation du 23 janvier 2026 ainsi que les trois comptes rendus de radiologie de contrôle (02/11/2022, 29/09/2023 et 05/01/2026) vous ont été adressés le 26 janvier 2026.

Je vous remercie de bien vouloir m'accuser réception de ce message et de me faire connaître votre position par écrit.

Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.

Alva DALERY
Graphiste indépendante
alva.dalery@gmail.com
Tél. : +33 7 69 93 35 78 — +687 80 56 80
[Adresse actuelle dans la région lyonnaise — à compléter]`,
    },
  },
  {
    id: "disp-bnc-indigo",
    title: "Résiliation Forfait INDIGO — Prélèvements indus répétés",
    adversary: "Banque de Nouvelle Calédonie (BNC)",
    referenceNumber: "DALERY/BNC/INDIGO-2026",
    status: "attente_reponse",
    nextDeadline: "17 Décembre 2026 (échéance réponse 35 jours DSP2)",
    localFolder: "Résiliation carte BNC",
    gmailKeywords: [
      "INDIGO",
      "résiliation",
      "forfait",
      "carte",
      "anomalie",
      "3952",
      "3 952",
      "1976",
      "1941",
      "Angibaud",
      "Mace",
      "reclamations@bnc.nc",
      "réclamation",
    ],
    summary:
      "Forfait INDIGO résilié par accord écrit du 20/01/2026 avec restitution de la carte VISA le 21/01/2026. Malgré la reconnaissance écrite dès le 03/02/2026 d'une « anomalie de nos services informatiques », la BNC a continué de prélever les cotisations pendant 10 mois consécutifs (19 690 F débités, 15 738 F remboursés). Solde immédiat dû : 3 952 F XPF (Octobre + Novembre 2026).",
    actionRequired:
      "Attendre l'échéance du 17/12/2026 (délai DSP2 de 35 jours suite à la réclamation du 12/11 et à l'accusé du 21/11). Ne déposer aucun nouveau courrier avant cette date pour ne pas réinitialiser le compteur ; si un prélèvement tombe le 01/12 (solde -> 5 928 F), le contester par e-mail le jour même, puis saisir le Médiateur (TSA 31359, 75621 Paris Cedex) + signalement IEOM.",
    kpis: [
      {
        label: "Total débité indûment",
        value: "19 690 F XPF",
        sub: "10 échéances (Fév à Nov 2026)",
        tone: "neutral",
      },
      {
        label: "Total remboursé",
        value: "15 738 F XPF",
        sub: "8 échéances régularisées après relances",
        tone: "success",
      },
      {
        label: "Solde impayé dû",
        value: "3 952 F XPF",
        sub: "Octobre (1 976 F) + Novembre (1 976 F)",
        tone: "danger",
      },
      {
        label: "Suivi & réclamation",
        value: "10 mois / 5 relances",
        sub: "1 accusé (21/11) · 0 n° de dossier attribué",
        tone: "warning",
      },
    ],
    contacts: [
      {
        name: "Alizée ANGIBAUD",
        role: "Chargée de clientèle Pro / Particuliers — Agence Aloha Pro",
        email: "alizee.angibaud@bnc.nc",
        phone: "+687 25 57 02",
      },
      {
        name: "Loan MACE",
        role: "Assistante Technico-Commerciale — Agence Aloha Pro",
        email: "LOAN.MACE@bnc.nc",
        phone: "+687 23 97 18",
      },
      {
        name: "Service Réclamations BNC",
        role: "Direction Qualité et Satisfaction Clients",
        email: "reclamations@bnc.nc",
      },
      {
        name: "M. le Médiateur bancaire",
        role: "TSA 31359, 75621 Paris Cedex (saisine gratuite dès le 17–26/12/2026)",
      },
    ],
    blockers: [
      {
        title: "Prélèvement sans cause contractuelle (Répétition de l'indu)",
        detail:
          "Forfait résilié le 20/01/2026 et carte VISA restituée : toute cotisation postérieure est un paiement sans cause (art. 1302 Code civil). Ne pas invoquer l'art. L. 133-18 CMF (opérations non autorisées).",
        severity: "haute",
      },
      {
        title: "Inopposabilité de « l'anomalie informatique »",
        detail:
          "La banque est tenue à une obligation de résultat. La défaillance interne reconnue le 03/02/2026 et le 24/03/2026 ne peut être opposée à la cliente pendant 10 mois.",
        severity: "haute",
      },
      {
        title: "Manquement à l'exécution de bonne foi & trouble de jouissance",
        detail:
          "Art. 1104, 1231-1 et 1240 Code civil : 5 relances nécessaires pour des remboursements erratiques ; aucun n° de dossier attribué sur l'accusé du 21/11/2026.",
        severity: "moyenne",
      },
      {
        title: "Rectificatif audit Excel",
        detail:
          "Le tableur affichait 19 578 F en C38 (=SUM(C3:C33)) en omettant la taxe TOF de novembre (C34 = 112 F). Le total réel débité est bien 19 690 F et la créance exacte est 3 952 F XPF.",
        severity: "moyenne",
      },
    ],
    actionsPlan: [
      "Ne déposer aucune nouvelle réclamation formelle avant le 17/12/2026 pour ne pas réinitialiser le délai opposable de 35 jours (DSP2).",
      "Si besoin, envoyer un simple e-mail de 3 lignes demandant la référence de suivi suite à l'accusé du 21/11/2026 et rappelant l'échéance du 1er décembre.",
      "Surveiller le compte le 01/12/2026 : en cas de nouveau prélèvement (1 976 F), le contester par e-mail le jour même (solde porté à 5 928 F XPF).",
      "À compter du 17/12/2026 (ou 26/12/2026 depuis l'accusé du 21/11), saisir gratuitement M. le Médiateur (TSA 31359, 75621 Paris Cedex) et effectuer un signalement IEOM.",
    ],
    financialItems: [
      { label: "Novembre 2026 (02/11)", amount: "1 976 F (1 864 F + 112 F TOF)", note: "NON REMBOURSÉ — En souffrance", status: "du" },
      { label: "Octobre 2026 (01/10)", amount: "1 976 F (1 864 F + 112 F TOF)", note: "NON REMBOURSÉ — En souffrance", status: "du" },
      { label: "Septembre 2026", amount: "1 976 F", note: "Remboursé le 11/09/2026 (pack 3 mois : 5 928 F)", status: "paye" },
      { label: "Août 2026", amount: "1 976 F", note: "Remboursé le 11/09/2026 (pack 3 mois)", status: "paye" },
      { label: "Juillet 2026", amount: "1 976 F", note: "Remboursé le 11/09/2026 (pack 3 mois)", status: "paye" },
      { label: "Juin 2026", amount: "1 976 F", note: "Remboursé le 12/06/2026 (après 3e relance)", status: "paye" },
      { label: "Mai 2026", amount: "1 976 F", note: "Remboursé le 12/06/2026 (après 3e relance)", status: "paye" },
      { label: "Avril 2026 (tarif revalorisé)", amount: "1 976 F", note: "Remboursé le 10/04/2026", status: "paye" },
      { label: "Mars 2026", amount: "1 941 F", note: "Remboursé le 06/03/2026", status: "paye" },
      { label: "Février 2026", amount: "1 941 F", note: "Remboursé le 05/03/2026", status: "paye" },
    ],
    documents: [
      { code: "AR 21/11", category: "01 - Réclamations & preuves BNC", title: "Accusé de réception formulaire en ligne BNC (21/11/2026)", fileUrl: "/api/disputes/file?path=R%C3%A9siliation%20carte%20BNC/Gmail%20-%20BNC%20-%20Confirmation%20-%20Votre%20demande%20de%20r%C3%A9clamation.pdf", status: "transmis", note: "Catégorie Moyens de paiement, 4 PJ, sans n° de dossier" },
      { code: "LR 12/11", category: "01 - Réclamations & preuves BNC", title: "Réclamation formelle envoyée le 12/11/2026 (3 952 F)", fileUrl: "/api/disputes/file?path=R%C3%A9siliation%20carte%20BNC/Mail%20envoy%C3%A9%20le%2012:11:2026/Gmail%20-%20R%C3%89CLAMATION%20FORMELLE%20%E2%80%94%20Pr%C3%A9l%C3%A8vements%20indus%20r%C3%A9it%C3%A9r%C3%A9s%20depuis%2010%20mois%20sur%20forfait%20INDIGO%20r%C3%A9silie%CC%81%20le%2020_01_2026%20%E2%80%94%20Demande%20de%20remboursement%20imm%C3%A9diat%20(3%20952%20F)%20et%20de%20r%C3%A9siliation%20d%C3%A9finitive.pdf", status: "transmis", note: "Copie ANGIBAUD & MACE" },
      { code: "Gmail PDF", category: "01 - Réclamations & preuves BNC", title: "Fil complet des échanges Gmail — Frais bancaires (PDF)", fileUrl: "/api/disputes/file?path=R%C3%A9siliation%20carte%20BNC/Gmail%20-%20Frais%20bancaires.pdf", status: "transmis", note: "Contient les aveux écrits des 03/02 et 24/03" },
      { code: "Gmail TXT", category: "01 - Réclamations & preuves BNC", title: "Extraction texte du fil Gmail (gmail_thread_extracted.txt)", fileUrl: "/api/disputes/file?path=R%C3%A9siliation%20carte%20BNC/gmail_thread_extracted.txt", status: "archive" },

      { code: "Débits", category: "02 - Relevés & audit financier", title: "Liste des mouvements (débits)", fileUrl: "/api/disputes/file?path=R%C3%A9siliation%20carte%20BNC/Mail%20envoy%C3%A9%20le%2012:11:2026/Liste%20des%20mouvements%20(d%C3%A9bits)-1.pdf", status: "transmis", note: "Preuves des 10 prélèvements" },
      { code: "Crédits", category: "02 - Relevés & audit financier", title: "Liste des mouvements (crédits)", fileUrl: "/api/disputes/file?path=R%C3%A9siliation%20carte%20BNC/Mail%20envoy%C3%A9%20le%2012:11:2026/Liste%20des%20mouvements%20(cr%C3%A9dit)-2.pdf", status: "transmis", note: "Preuves des 8 remboursements" },
      { code: "Excel", category: "02 - Relevés & audit financier", title: "Frais bancaires abonnement résilié.xlsx (audité)", fileUrl: "/api/disputes/file?path=R%C3%A9siliation%20carte%20BNC/Frais%20bancaires%20abonnement%20r%C3%A9sili%C3%A9.xlsx", status: "archive", note: "Total réel 19 690 F / solde 3 952 F XPF" },

      { code: "Dossier Web", category: "03 - Dossier interactif", title: "Tableau de bord initial BNC (index.html)", fileUrl: "/api/disputes/file?path=R%C3%A9siliation%20carte%20BNC/index.html", status: "archive" },
    ],
    history: [
      {
        date: "21 Novembre 2026 — 21h41",
        category: "Preuve",
        action: "Accusé de réception obtenu via le formulaire en ligne BNC (sans n° de dossier).",
        detail: "Catégorie « Moyens de paiement », 4 PJ transmises ; mentionne une réclamation déjà enregistrée auprès du gestionnaire le 03/02/2026.",
      },
      {
        date: "12 Novembre 2026 — 15h06",
        category: "Réclamation",
        action: "Envoi de la réclamation formelle à reclamations@bnc.nc (copie ANGIBAUD & MACE, 3 PJ).",
        detail: "Demande : remboursement immédiat de 3 952 F, radiation définitive du contrat INDIGO et attestation écrite. Fait courir le délai DSP2 de 35 jours (17/12/2026).",
      },
      {
        date: "01 Octobre & 02 Novembre 2026",
        category: "Récidive",
        action: "Deux nouveaux prélèvements de 1 976 F (1 864 F + 112 F TOF) non remboursés.",
        detail: "Solde immédiat restant dû porté à 3 952 F XPF malgré la 4e relance.",
      },
      {
        date: "02 – 11 Septembre 2026",
        category: "Relance",
        action: "4e relance ferme d'Alva (02/09) suivie d'une régularisation partielle de 5 928 F le 11/09.",
        detail: "Couvre Juillet, Août et Septembre 2026, mais n'arrête pas les prélèvements suivants.",
      },
      {
        date: "08 – 12 Juin 2026",
        category: "Relance",
        action: "3e relance formelle (08/06) ; Loan MACE promet une régularisation et rembourse Mai + Juin (3 952 F) le 12/06.",
      },
      {
        date: "24 Mars – 10 Avril 2026",
        category: "Anomalie",
        action: "Loan MACE avertit par écrit que l'anomalie informatique persiste (24/03) ; débit d'avril (1 976 F) remboursé le 10/04.",
      },
      {
        date: "03 – 06 Mars 2026",
        category: "Relance",
        action: "2e prélèvement (1 941 F), relance le 03/03 ; Loan MACE rembourse Février + Mars (3 882 F) les 05/03 et 06/03.",
      },
      {
        date: "03 Février 2026",
        category: "Aveu BNC",
        action: "1re réclamation après prélèvement indu (1 941 F) ; Alizée ANGIBAUD reconnaît par écrit une « anomalie de nos services informatiques ».",
      },
      {
        date: "20 – 21 Janvier 2026",
        category: "Résiliation",
        action: "Accord contractuel transmis le 20/01 et confirmation de clôture par Alizée ANGIBAUD ; restitution de la carte VISA en agence le 21/01.",
      },
      {
        date: "12 Janvier 2026",
        category: "Proposition",
        action: "Alizée ANGIBAUD détaille le forfait INDIGO (25 381 F/an) et propose sa résiliation.",
      },
      {
        date: "09 Janvier 2026",
        category: "Demande",
        action: "Demande écrite initiale d'Alva DALERY pour résilier son forfait et restituer la carte VISA.",
      },
    ],
    draftedLetter: {
      subject:
        "Saisine du Médiateur — Prélèvements indus persistants sur forfait INDIGO résilié le 20/01/2026 (DALERY/BNC/INDIGO-2026)",
      legalBasis:
        "Répétition de l'indu (art. 1302 Code civil), exécution de bonne foi (art. 1104), obligation de résultat & DSP2 (délai 35 jours)",
      body: `Monsieur le Médiateur,
TSA 31359
75621 Paris Cedex

Objet : Demande de médiation — Banque de Nouvelle Calédonie (BNC) — Prélèvements indus persistants après résiliation du forfait INDIGO

Monsieur le Médiateur,

Je sollicite votre intervention concernant un différend persistant avec la Banque de Nouvelle Calédonie (BNC), agence Aloha Professionnels, relatif au maintien abusif de prélèvements sur un forfait INDIGO pourtant résilié le 20 janvier 2026.

Malgré l'accord de clôture confirmé par écrit le 20 janvier 2026, la restitution de ma carte VISA le 21 janvier 2026 et la reconnaissance par la banque dès le 3 février 2026 d'une « anomalie de nos services informatiques », les cotisations ont continué à être prélevées pendant 10 mois consécutifs (19 690 F débités, 15 738 F remboursés après 5 relances). Les mensualités d'octobre et novembre 2026 restent impayées pour un solde immédiat de 3 952 F XPF.

J'ai adressé une réclamation formelle le 12 novembre 2026 à reclamations@bnc.nc puis via le formulaire en ligne le 21 novembre 2026 (accusé de réception obtenu sans attribution de numéro de dossier). Le délai opposable de 35 jours (champ DSP2) étant expiré, je vous demande de bien vouloir intervenir auprès de la BNC afin d'obtenir :
1. Le remboursement intégral des sommes indûment prélevées restant dues (3 952 F XPF, ou tout prélèvement ultérieur).
2. La suppression définitive du forfait INDIGO et la délivrance d'une attestation écrite de radiation.

Vous trouverez ci-joint l'ensemble des échanges, relevés de mouvements et accusés de réception.

Je vous prie d'agréer, Monsieur le Médiateur, l'expression de mes salutations distinguées.

Alva DALERY`,
    },
  },
  {
    id: "disp-maman-faux-banquier",
    title: "Litige Bancaire Maman — Arnaque au Faux Banquier",
    adversary: "Banque concernée / Fraude Spoofing",
    referenceNumber: "Dossier Maman — Plainte gendarmerie à compléter",
    status: "action_requise",
    nextDeadline: "Réception des pièces (captures, relevés, PV)",
    actionRequired:
      "Récupérer les 13 pièces (PV gendarmerie, captures virements, relevés, journal d'appels) puis lancer le rappel de fonds (Recall) et la demande de remboursement DSP2.",
    summary:
      "Escroquerie téléphonique dite « au faux banquier » (probable spoofing / usurpation d'identité bancaire) subie par Véronique Dalery. Sous l'emprise et la manipulation de l'interlocuteur, elle a effectué un ou plusieurs virements. Un dépôt de plainte a été réalisé à la gendarmerie mais doit être complété avec les IBAN destinataires, heures exactes et numéros.",
    localFolder: "Litige Maman - Faux banquier",
    gmailKeywords: ["faux banquier", "plainte", "gendarmerie", "virement", "spoofing"],
    kpis: [
      { label: "Pièces reçues", value: "0 / 13", sub: "En attente de Maman", tone: "warning" },
      { label: "Plainte", value: "Déposée", sub: "À compléter (IBAN, heures)", tone: "neutral" },
      { label: "Recall bancaire", value: "À vérifier", sub: "Urgence maximale", tone: "danger" },
      { label: "Statut", value: "En attente", sub: "Créé le 26/11/2026", tone: "warning" },
    ],
    blockers: [
      {
        title: "13 pièces justificatives manquantes",
        detail: "PV complet, captures d'écran des virements (montants, heures, IBAN), ajouts bénéficiaires, relevés PDF, RIB et journal d'appels opérateur.",
        severity: "haute",
      },
      {
        title: "Vérification prise en main à distance",
        detail: "Contrôler si AnyDesk, TeamViewer ou un lien SMS a été installé sur le téléphone ou l'ordinateur.",
        severity: "haute",
      },
    ],
    actionsPlan: [
      "Envoyer à Maman le message récapitulatif pour récupérer les 13 pièces (scans, PDF, captures d'écran).",
      "Extraire les heures exactes, montants et IBAN destinataires dès réception des captures.",
      "Déposer un complément de plainte à la gendarmerie avec les éléments manquants.",
      "Adresser une mise en demeure de remboursement à la banque (art. L.133-18 et L.133-19 CMF — fraude par spoofing).",
    ],
    documents: [
      {
        code: "Dossier Web",
        category: "00 - Tableau de bord du dossier",
        title: "Suivi interactif Arnaque au Faux Banquier (index.html)",
        fileUrl: "/api/disputes/file?path=Litige%20Maman%20-%20Faux%20banquier/index.html",
        status: "archive",
        note: "Checklist des 13 pièces et message prêt pour Maman",
      },
    ],
    history: [
      { date: "26/11/2026", action: "Création du dossier de suivi", detail: "Préparation de la checklist des 13 pièces et du message rassurant à envoyer à Maman." },
      { date: "En attente", action: "Dépôt de plainte gendarmerie", detail: "Effectué — scan du PV et du récépissé attendu pour analyse." },
    ],
    draftedLetter: {
      subject: "Message pour Maman — Liste des documents à récupérer",
      legalBasis: "Code monétaire et financier (art. L.133-18, L.133-19) — Escroquerie par spoofing bancaire",
      body: `Coucou Maman,

Pour que je puisse bien reprendre tout ton dossier, compléter la plainte à la gendarmerie et préparer les démarches auprès de la banque, voici la liste de tout ce dont j'ai besoin que tu m'envoies (en scan, en PDF ou en capture d'écran) :

1. LA PLAINTE À LA GENDARMERIE
• Toutes les pages du procès-verbal et du récépissé de dépôt de plainte.

2. SUR TON APPLICATION BANCAIRE
• Les captures d'écran de chaque virement effectué pendant l'appel (montant, date/heure exacte, nom du bénéficiaire et IBAN).
• Les captures des confirmations d'ajout de nouveaux bénéficiaires (SMS, mail, notification).
• Tes relevés de compte en PDF du mois dernier et de ce mois-ci + ton RIB.

3. SUR TON TÉLÉPHONE
• Une capture d'écran de ton journal d'appels montrant les appels du faux banquier (numéro affiché, jour, heure, durée) + facture détaillée de ton opérateur.
• Les captures de tous les SMS / WhatsApp / e-mails reçus de cette personne.
• Vérifie qu'aucune application de contrôle à distance (AnyDesk, TeamViewer) n'a été installée.`,
    },
  },
  {
    id: "disp-maman-panneaux-solaires",
    title: "Litige Photovoltaïque Maman — EKO Habitations / VDE² / Cofidis",
    adversary: "EKO Habitations · VDE² · Cofidis",
    referenceNumber: "EKO 2652 / VDE² 262877 / Cofidis 407221639 / EDF OA BTA1563551",
    status: "action_requise",
    nextDeadline: "Récupérer bon de commande, facture & offre de prêt Cofidis",
    actionRequired:
      "Récupérer les pièces contractuelles manquantes (bon de commande signé, facture détaillée EKO, offre Cofidis avec TAEG) puis agir pour dol / démarchage abusif (personne vulnérable).",
    summary:
      "Installation photovoltaïque de 9 kWc (18 panneaux Bourgeois + 9 micro-onduleurs + batterie annoncée 4 kW) vendue 30 900 € TTC à Mme Véronique Dalery (née le 20/10/1962, personne vulnérable) suite à un démarchage téléphonique le 23/09/2025, financée par un crédit affecté Cofidis Projexio de 30 900 € sur 180 mois (avec report 6 mois et assurance à 0,21%/mois). Promesse trompeuse d'un « net 25 030 € soit 139 €/mois » et fausse urgence TVA au 15/10/2025.",
    localFolder: "Litige Maman - Panneaux solaires",
    gmailKeywords: ["EKO", "262877", "407221639", "BTA1563551", "photovoltaïque", "Cofidis", "VDE"],
    kpis: [
      { label: "Crédit Cofidis", value: "30 900 €", sub: "180 mois · 0 € d'apport", tone: "danger" },
      { label: "Promesse EKO", value: "139 €/mois", sub: "25 030 € « net » (trompeur)", tone: "warning" },
      { label: "Assurance prêt", value: "11 680 €", sub: "64,89 €/mois (0,21 %/mois)", tone: "danger" },
      { label: "Puissance posée", value: "9 kWc", sub: "En service Enedis 18/11/2025", tone: "neutral" },
    ],
    contacts: [
      { name: "Jordan — EKO Habitations", role: "Commercial / Vendeur installation" },
      { name: "Brigitte — Vos Démarches Éco Energy (VDE²)", role: "Mandataire TVA & EDF OA (Dossier 262877)", email: "recup.tva@vos-demarches-eco-energy.fr" },
      { name: "Serge MEDINA — VDE²", role: "Président (RCS Créteil 882 604 374)" },
      { name: "COFIDIS Projexio", role: "Organisme crédit affecté (ID 407221639)" },
      { name: "EDF Obligation d'Achat / Enedis", role: "Contrat BTA1563551 · Affaire 2587P4E091810" },
    ],
    blockers: [
      {
        title: "Bon de commande, facture détaillée et offre de prêt manquants",
        detail: "Le dossier ne contient ni le bon de commande signé, ni la facture détaillée d'EKO Habitations, ni le TAEG exact de l'offre Cofidis, ni la preuve de pose de la batterie.",
        severity: "haute",
      },
      {
        title: "Fausse urgence TVA & promesse financière trompeuse",
        detail: "Mail du 23/09/2025 annonçant 5 150 € de TVA récupérable avant le 15/10/2025 et un coût « net » de 139 €/mois en omettant intérêts, report de 6 mois et assurance.",
        severity: "haute",
      },
      {
        title: "Signes de désorientation de Mme Dalery",
        detail: "Le 25/03/2026, elle coche « Non » pour BTA et raccordement alors que l'installation tourne depuis le 18/11/2025.",
        severity: "moyenne",
      },
    ],
    actionsPlan: [
      "Exiger d'EKO Habitations et de Cofidis la copie du bon de commande, de la facture détaillée, de l'attestation de fin de travaux et du contrat de prêt complet (TAEG).",
      "Vérifier sur site la réalité du matériel posé (18 panneaux Bourgeois 500 W, 9 micro-onduleurs, batterie 4 kW / 6K).",
      "Faire vérifier l'état de vulnérabilité / consentement et chiffrer le préjudice réel (surévaluation + coût total du crédit).",
      "Préparer une action en nullité du contrat principal et du crédit affecté Cofidis (art. L.312-55 Code de la consommation) pour pratiques commerciales trompeuses.",
    ],
    financialItems: [
      { label: "Prix TTC installation (crédit Cofidis 180 mois)", amount: "30 900,00 €", note: "Apport 0 €, report 6 mois", status: "du" },
      { label: "Assurance emprunteur facultative (0,21 %/mois)", amount: "11 680,20 €", note: "64,89 €/mois sur 180 mois", status: "du" },
      { label: "Aides annoncées EKO (TVA 5 150 € + Prime EDF 720 €)", amount: "-5 870,00 €", note: "TVA incertaine / micro-BIC lourd", status: "info" },
      { label: "Facture annuelle EDF de référence (11 899 kWh)", amount: "2 835,17 €", note: "25/10/2024 – 24/10/2025 (~236 €/mois)", status: "info" },
    ],
    documents: [
      { code: "Synthèse Web", category: "00 - Récapitulatif interactif", title: "Récapitulatif complet du litige Photovoltaïque (HTML)", fileUrl: "/api/disputes/file?path=Litige%20Maman%20-%20Panneaux%20solaires/recapitulatif-litige.html", status: "archive", note: "Simulateur Cofidis, chronologie et analyse juridique" },
      { code: "Pièce 01", category: "01 - Vente & Crédit", title: "Mail EKO Habitations du 23/09/2025 (Jordan)", fileUrl: "/api/disputes/file?path=Litige%20Maman%20-%20Panneaux%20solaires/pieces/01_Mail_EKO_Habitations_23_09_2025.pdf", status: "transmis" },
      { code: "Pièce 02", category: "01 - Vente & Crédit", title: "Photo du mail EKO imprimé", fileUrl: "/api/disputes/file?path=Litige%20Maman%20-%20Panneaux%20solaires/pieces/02_Photo_Mail_EKO_Imprime.jpg", status: "archive" },
      { code: "Pièce 03", category: "01 - Vente & Crédit", title: "Lettre acceptation crédit COFIDIS 407221639 (30/09/2025)", fileUrl: "/api/disputes/file?path=Litige%20Maman%20-%20Panneaux%20solaires/pieces/03_Lettre_Credit_COFIDIS_407221639.jpg", status: "transmis" },
      { code: "Pièce 04", category: "02 - Mandats VDE²", title: "Fiche renseignements VDE² (Dossier 262877)", fileUrl: "/api/disputes/file?path=Litige%20Maman%20-%20Panneaux%20solaires/pieces/04_Fiche_Renseignements_VDEE_262877.pdf", status: "transmis" },
      { code: "Pièce 05", category: "02 - Mandats VDE²", title: "Mandat formalités fiscales VDE² (14/10/2025)", fileUrl: "/api/disputes/file?path=Litige%20Maman%20-%20Panneaux%20solaires/pieces/05_Mandat_Fiscal_VDEE_14_10_2025.pdf", status: "transmis" },
      { code: "Pièce 06", category: "02 - Mandats VDE²", title: "Lettre d'option à la TVA (14/10/2025)", fileUrl: "/api/disputes/file?path=Litige%20Maman%20-%20Panneaux%20solaires/pieces/06_Lettre_Option_TVA_14_10_2025.pdf", status: "transmis" },
      { code: "Pièce 07", category: "02 - Mandats VDE²", title: "Déclaration d'assujettissement à la TVA (14/10/2025)", fileUrl: "/api/disputes/file?path=Litige%20Maman%20-%20Panneaux%20solaires/pieces/07_Declaration_Assujettissement_TVA_14_10_2025.pdf", status: "transmis" },
      { code: "Pièce 08", category: "02 - Mandats VDE²", title: "Mandat de représentation EDF OA (03/11/2025)", fileUrl: "/api/disputes/file?path=Litige%20Maman%20-%20Panneaux%20solaires/pieces/08_Mandat_Representation_EDF_OA_03_11_2025.pdf", status: "transmis" },
      { code: "Pièce 09", category: "03 - EDF / Enedis", title: "EDF OA — Réception demande raccordement (29/10/2025)", fileUrl: "/api/disputes/file?path=Litige%20Maman%20-%20Panneaux%20solaires/pieces/09_EDF_OA_Reception_Raccordement_29_10_2025.pdf", status: "transmis" },
      { code: "Pièce 10", category: "03 - EDF / Enedis", title: "EDF OA — Mise en service Enedis (18/11/2025)", fileUrl: "/api/disputes/file?path=Litige%20Maman%20-%20Panneaux%20solaires/pieces/10_EDF_OA_Mise_En_Service_18_11_2025.pdf", status: "transmis" },
      { code: "Pièce 11", category: "03 - EDF / Enedis", title: "EDF OA — Contrat prêt pour signature Saygo (23/12/2025)", fileUrl: "/api/disputes/file?path=Litige%20Maman%20-%20Panneaux%20solaires/pieces/11_EDF_OA_Contrat_Saygo_23_12_2025.pdf", status: "transmis" },
      { code: "Pièce 12", category: "03 - EDF / Enedis", title: "Facture annuelle EDF (26/10/2025 — 2 835,17 €)", fileUrl: "/api/disputes/file?path=Litige%20Maman%20-%20Panneaux%20solaires/pieces/12_Facture_Annuelle_EDF_26_10_2025.pdf", status: "transmis" },
      { code: "Pièce 13", category: "03 - EDF / Enedis", title: "Attestation titulaire de contrat EDF (15/09/2025)", fileUrl: "/api/disputes/file?path=Litige%20Maman%20-%20Panneaux%20solaires/pieces/13_Attestation_Titulaire_EDF.jpg", status: "transmis" },
      { code: "Pièce 14", category: "03 - EDF / Enedis", title: "Chemise violette — Notes manuscrites Maman", fileUrl: "/api/disputes/file?path=Litige%20Maman%20-%20Panneaux%20solaires/pieces/14_Chemise_Notes_Manuscristes_Maman.jpg", status: "archive" },
    ],
    history: [
      { date: "15/09/2025", action: "Attestation titulaire EDF éditée", detail: "8 jours avant le mail récapitulatif d'EKO Habitations (Pièce 13)." },
      { date: "23/09/2025", action: "Mail récapitulatif EKO Habitations (Jordan)", detail: "30 900 € TTC, « net 25 030 € soit 139 €/mois », fausse urgence TVA au 15/10/2025 (Pièce 01)." },
      { date: "30/09/2025", action: "Acceptation crédit COFIDIS Projexio", detail: "30 900 € sur 180 mois, report 6 mois, assurance 0,21 %/mois (Pièce 03)." },
      { date: "14/10/2025", action: "Signature des mandats fiscaux VDE²", detail: "Mandat fiscal, option TVA et déclaration assujettissement TVA (Pièces 05, 06, 07)." },
      { date: "18/11/2025", action: "Mise en service Enedis (BTA1563551)", detail: "Installation raccordée et en production (Pièce 10)." },
      { date: "25/03/2026", action: "Envoi tardif des pièces à VDE²", detail: "Mme Dalery coche « Non » pour le BTA et le raccordement alors que l'installation tourne." },
      { date: "24/07/2026", action: "Transfert du dossier au fils", detail: "Envoi de tous les mails et photos pour reprise et défense du dossier." },
    ],
    draftedLetter: {
      subject: "Demande de communication de pièces contractuelles — Dossier Véronique DALERY (Crédit 407221639 / EKO 2652)",
      legalBasis: "Art. L.111-1, L.121-1, L.221-5 et L.312-55 du Code de la consommation (démarchage & crédit affecté)",
      body: `Madame, Monsieur,

Agissant pour le compte de ma mère, Madame Véronique DALERY (née le 20/10/1962, résidant au 32 A Avenue du Chater, 69340 Francheville), je vous prie de bien vouloir me communiquer sous huitaine l'intégralité des pièces contractuelles relatives à l'installation photovoltaïque de 9 kWc (dossier EKO 2652 / VDE² 262877) et au crédit affecté Cofidis Projexio n° 407221639 :

1. Copie intégrale du bon de commande signé et de ses conditions générales (incluant le formulaire de rétractation).
2. Facture détaillée de la société EKO Habitations précisant les références exactes des panneaux, micro-onduleurs et de la batterie.
3. Attestation de fin de travaux et procès-verbal de réception signés.
4. Offre préalable de crédit affecté Cofidis n° 407221639 comportant le TAEG et le tableau d'amortissement.

Dans l'attente de ces éléments, nous formulons toutes réserves quant à la régularité du démarchage et des informations financières communiquées lors de la souscription.

Veuillez agréer, Madame, Monsieur, mes salutations distinguées.`,
    },
  },
];

export const initialProjects: PersonalProject[] = [
  {
    id: "proj-1",
    title: "Bain Nordique DIY Extérieur (Bois & Poêle Inox)",
    category: "diy",
    summary: "Création d'un bain chaud scandinave en cèdre/mélèze avec isolation thermique et système de chauffage autonome au feu de bois.",
    budgetEstEur: 2400,
    budgetSpentEur: 650,
    currentStepIndex: 1,
    tasks: [
      { id: "t-1", title: "Plans 3D et dimensionnement (Ø 180cm, 4-5 personnes)", description: "Calcul du volume d'eau (environ 1400L) et charge au sol (1.5 tonne).", durationEst: "3h", completed: true },
      { id: "t-2", title: "Terrassement & dalle stabilisée en gravier compacté", description: "Décaisser sur 15cm, géotextile, pose de dalles gravillonnées de niveau.", durationEst: "1 week-end", completed: false },
      { id: "t-3", title: "Commande poêle à bois externe en inox 316L résistant chlore", description: "Comparatif des puissances (30kW recommandé pour monter à 38°C en 2h).", durationEst: "1h", completed: false },
      { id: "t-4", title: "Montage de la cuve en douglas rainuré-languette et cerclages inox", description: "Assemblage sur lambourdes imputrescibles et tension progressive des cerclages.", durationEst: "2 jours", completed: false },
      { id: "t-5", title: "Installation plomberie thermosiphon (sans pompe électrique)", description: "Raccordement pente ascendante naturelle de l'eau chaude vers le haut de cuve.", durationEst: "4h", completed: false },
    ],
  },
  {
    id: "proj-sidefolder",
    title: "SideFolder — Barre latérale & dossiers Finder macOS",
    category: "apps",
    summary: "Petite application macOS native en Swift/SwiftUI pour accéder rapidement à vos dossiers favoris et personnaliser la barre latérale du Finder.",
    localFolder: "projets/SideFolder",
    tags: ["Swift", "SwiftUI", "macOS 14+", "Finder"],
    budgetEstEur: 0,
    budgetSpentEur: 0,
    currentStepIndex: 2,
    tasks: [
      { id: "sf-1", title: "Architecture SwiftUI & FinderSidebarService", description: "Service d'accès aux favoris Finder et registre d'icônes.", durationEst: "Fait", completed: true },
      { id: "sf-2", title: "Script de compilation macOS (build_app.sh)", description: "Génération du bundle .app via Swift Package Manager.", durationEst: "Fait", completed: true },
      { id: "sf-3", title: "Tests ergonomiques & ajout au Dock / ouverture au démarrage", description: "Valider les raccourcis dossiers et l'utilisation quotidienne.", durationEst: "20 min", completed: false },
    ],
  },
  {
    id: "proj-callrecap",
    title: "CallRecap — App Enregistrement & Récap d'appels",
    category: "apps",
    summary: "Petite application macOS (MenuBar + fenêtre Historique) enregistrant les appels via ScreenCaptureKit/AVFoundation avec transcription et résumé IA.",
    localFolder: "projets/App Enregistrement appels",
    appUrl: "/docs/AUTORISATIONS_MAC.pdf",
    tags: ["Swift", "macOS 15", "ScreenCaptureKit", "IA"],
    budgetEstEur: 0,
    budgetSpentEur: 0,
    currentStepIndex: 2,
    tasks: [
      { id: "cr-1", title: "Capture audio & détection d'appels (CallMonitor / AudioRecorder)", description: "Enregistrement système + micro avec gestion des contacts.", durationEst: "Fait", completed: true },
      { id: "cr-2", title: "Génération de récapitulatifs IA (AIRecapService)", description: "Synthèse structurée des appels et sauvegarde dans l'historique.", durationEst: "Fait", completed: true },
      { id: "cr-3", title: "Finaliser les autorisations macOS (AUTORISATIONS_MAC.pdf)", description: "Valider Micro, Enregistrement d'écran et Contacts dans Réglages Système.", durationEst: "10 min", completed: false },
    ],
  },
];

