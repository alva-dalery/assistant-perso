export type PbaCategory = "emotionnel" | "mental" | "energie" | "corps";

export interface PbaPoint {
  step: 1 | 2 | 3 | 4 | 5;
  title: string;
  side?: "DROITE" | "GAUCHE" | "CENTRE";
  detail?: string;
}

export interface PbaCircuit {
  number: number;
  title: string;
  subtitle?: string;
  category: PbaCategory;
  ecranNeutre: boolean;
  points: PbaPoint[];
}

export const PBA_ROUTINE_NUMBERS = [10, 2, 4, 3, 7, 14];
export const PBA_OPTIONAL_NUMBERS = [6, 17];

export const PBA_GOLDEN_RULES: string[] = [
  "Ne pas stresser",
  "Ne pas ressasser",
  "Ne pas culpabiliser",
  "Se protéger des gens négatifs",
  "Vivre l'instant présent",
];

export const PBA_CIRCUITS: PbaCircuit[] = (
  [
  {
    number: 1,
    title: "Trop de pression = dépression",
    category: "emotionnel",
    ecranNeutre: true,
    points: [
      { step: 1, title: "Extérieur ongle gros orteil", side: "DROITE", detail: "Diagonale bas." },
      {
        step: 2,
        title: "Omoplate",
        side: "GAUCHE",
        detail: "Main droite posée sur épaule gauche, point sous le majeur.",
      },
      { step: 3, title: "Pouls", side: "DROITE", detail: "3 travers de doigt, creux." },
      { step: 4, title: "Fourchette", side: "GAUCHE" },
      { step: 5, title: "Axe médian", side: "CENTRE", detail: "Point entre les deux mamelons." },
    ],
  },
  {
    number: 2,
    title: "Mental négatif",
    subtitle: "Éponge absorbe extérieur",
    category: "mental",
    ecranNeutre: false,
    points: [
      {
        step: 1,
        title: "Cheville",
        side: "GAUCHE",
        detail: "5 cm au-dessus malléole intérieure, partie postérieure de l'os.",
      },
      { step: 2, title: "Fourchette", side: "DROITE" },
      {
        step: 3,
        title: "Pied",
        side: "DROITE",
        detail: "3e et 4e orteil, entre les tendons à 1 cm de la base.",
      },
      { step: 4, title: "Pouls", side: "GAUCHE", detail: "3 travers de doigt, creux." },
      { step: 5, title: "Fontanelle", side: "CENTRE", detail: "Reporter la hauteur du front." },
    ],
  },
  {
    number: 3,
    title: "Stress - Peur - Angoisse - Anxiété - Panique",
    category: "emotionnel",
    ecranNeutre: true,
    points: [
      { step: 1, title: "5e orteil", side: "DROITE" },
      { step: 2, title: "Pied", side: "DROITE", detail: "Creux du pied plié." },
      { step: 3, title: "Axe médian", side: "CENTRE", detail: "Point entre les deux mamelons." },
      { step: 4, title: "Montre", side: "GAUCHE" },
      { step: 5, title: "Extérieur ongle du gros orteil", side: "GAUCHE", detail: "Diagonale bas." },
    ],
  },
  {
    number: 4,
    title: "Ressasser - Lâcher-prise",
    category: "mental",
    ecranNeutre: false,
    points: [
      { step: 1, title: "Pubis", side: "CENTRE" },
      { step: 2, title: "Fontanelle", side: "CENTRE", detail: "Reporter la hauteur du front." },
      { step: 3, title: "Fourchette", side: "DROITE" },
      { step: 4, title: "Pouls", side: "GAUCHE", detail: "3 travers de doigt, creux." },
      {
        step: 5,
        title: "1er virage",
        side: "DROITE",
        detail: "Suivre le tibia sur la crête en remontant, crocheter sur l'os.",
      },
    ],
  },
  {
    number: 5,
    title: "Hyperémotivité",
    category: "emotionnel",
    ecranNeutre: true,
    points: [
      { step: 1, title: "Poulet", side: "DROITE", detail: "Reporter 3 doigts entre 2 tendons." },
      { step: 2, title: "Montre", side: "GAUCHE" },
      {
        step: 3,
        title: "La Lèpre",
        side: "DROITE",
        detail: "Coude à angle droit, dans la gouttière interne.",
      },
      {
        step: 4,
        title: "Faire du stop",
        side: "DROITE",
        detail: "Le pouce tombe dans le creux entre la clavicule et l'épaule.",
      },
      { step: 5, title: "Fontanelle", side: "CENTRE", detail: "Reporter la hauteur du front." },
    ],
  },
  {
    number: 6,
    title: "Effacement cicatrices énergétiques",
    subtitle: "Empreinte d'un choc, opération ou cicatrice",
    category: "energie",
    ecranNeutre: false,
    points: [
      {
        step: 1,
        title: "Bisou du cheval",
        side: "DROITE",
        detail: "De l'extrémité du fémur, remonter le long du pli du pantalon.",
      },
      {
        step: 2,
        title: "Péroné",
        side: "GAUCHE",
        detail: "Remonter l'extérieur de la jambe jusqu'au blocage, point sous et devant l'excroissance du péroné.",
      },
      { step: 3, title: "Madison", side: "DROITE", detail: "Dessus du pied, entre 1er et 2e tendon." },
      { step: 4, title: "Malléole", side: "DROITE", detail: "Juste dessous la malléole externe." },
      {
        step: 5,
        title: "Cheville",
        side: "GAUCHE",
        detail: "5 cm malléole intérieure, partie postérieure de l'os.",
      },
    ],
  },
  {
    number: 7,
    title: "Recharge des centres énergétiques en positif",
    category: "energie",
    ecranNeutre: true,
    points: [
      { step: 1, title: "Le poulet", side: "DROITE", detail: "3 doigts entre les 2 tendons." },
      { step: 2, title: "Sourcil", side: "GAUCHE", detail: "Dans la cavité, crocheter vers le haut." },
      {
        step: 3,
        title: "Avant-bras",
        side: "GAUCHE",
        detail: "Main gauche sur épaule droite, 1/3 de ligne coude/pouce dans la dépression.",
      },
      {
        step: 4,
        title: "Bisou du cheval",
        side: "DROITE",
        detail: "De l'extrémité du fémur, remonter le long du pli du pantalon.",
      },
      { step: 5, title: "4e orteil", side: "GAUCHE" },
    ],
  },
  {
    number: 8,
    title: "Expression - Trac",
    category: "emotionnel",
    ecranNeutre: true,
    points: [
      {
        step: 1,
        title: "Péroné",
        side: "GAUCHE",
        detail: "Remonter l'extérieur de la jambe jusqu'au blocage, point sous et devant l'excroissance du péroné.",
      },
      {
        step: 2,
        title: "Cheville",
        side: "DROITE",
        detail: "5 cm malléole intérieure, partie postérieure de l'os.",
      },
      { step: 3, title: "Montre", side: "GAUCHE" },
      {
        step: 4,
        title: "1er virage",
        side: "DROITE",
        detail: "Suivre le tibia sur la crête en remontant, crocheter sur l'os.",
      },
      { step: 5, title: "Sourcil", side: "GAUCHE", detail: "Dans la cavité." },
    ],
  },
  {
    number: 9,
    title: "Système hormonal",
    subtitle: "Harmoniser Yin et Yang",
    category: "energie",
    ecranNeutre: true,
    points: [
      { step: 1, title: "Sommet de la voûte plantaire", side: "DROITE" },
      {
        step: 2,
        title: "Bisou du cheval",
        side: "GAUCHE",
        detail: "De l'extrémité du fémur, remonter le long du pli du pantalon de 5 cm.",
      },
      { step: 3, title: "Fourchette", side: "DROITE" },
      {
        step: 4,
        title: "1er virage",
        side: "DROITE",
        detail: "Suivre le tibia sur la crête en remontant, crocheter sur l'os.",
      },
      { step: 5, title: "5e orteil", side: "DROITE" },
    ],
  },
  {
    number: 10,
    title: "Contrariété - Contrer la colère",
    category: "emotionnel",
    ecranNeutre: true,
    points: [
      { step: 1, title: "Nombril", side: "DROITE", detail: "1 cm en haut et 2 cm à droite." },
      { step: 2, title: "Fourchette", side: "DROITE" },
      {
        step: 3,
        title: "Péroné",
        side: "GAUCHE",
        detail: "Remonter l'extérieur de la jambe jusqu'au blocage, point sous et devant l'excroissance du péroné.",
      },
      {
        step: 4,
        title: "Cheville",
        side: "GAUCHE",
        detail: "5 cm malléole intérieure, partie postérieure de l'os.",
      },
      {
        step: 5,
        title: "Pied",
        side: "GAUCHE",
        detail: "3e et 4e orteil, entre tendons à 1 cm de la base.",
      },
    ],
  },
  {
    number: 11,
    title: "Difficulté à se concentrer",
    subtitle: "Rétablir la coordination cerveau droit / gauche",
    category: "mental",
    ecranNeutre: false,
    points: [
      { step: 1, title: "Menton", side: "CENTRE" },
      { step: 2, title: "Hanche", side: "DROITE", detail: "Entre nombril et sommet de la hanche droite." },
      { step: 3, title: "Montre", side: "GAUCHE", detail: "3 doigts du pli du poignet." },
      {
        step: 4,
        title: "1er virage",
        side: "DROITE",
        detail: "Suivre le tibia sur la crête en remontant, crocheter sur l'os.",
      },
      {
        step: 5,
        title: "Pied",
        side: "GAUCHE",
        detail: "3e et 4e orteil, entre tendons à 1 cm de la base.",
      },
    ],
  },
  {
    number: 12,
    title: "Allergies - Électromagnétisme",
    subtitle: "Rétablir l'élément éther",
    category: "energie",
    ecranNeutre: false,
    points: [
      { step: 1, title: "Pouls", side: "GAUCHE", detail: "3 travers de doigt, creux." },
      { step: 2, title: "Montre", side: "DROITE" },
      { step: 3, title: "Madison", side: "GAUCHE", detail: "Dessus du pied, entre 1er et 2e tendons." },
      {
        step: 4,
        title: "Arrière coude",
        side: "GAUCHE",
        detail: "Bras levé, crochetez dans le creux arrière.",
      },
      {
        step: 5,
        title: "1er virage",
        side: "DROITE",
        detail: "Suivre le tibia sur la crête en remontant, crocheter sur l'os.",
      },
    ],
  },
  {
    number: 13,
    title: "Eczéma",
    category: "corps",
    ecranNeutre: true,
    points: [
      { step: 1, title: "Extérieur pied", side: "DROITE", detail: "Devant la bosse, le long du pied." },
      { step: 2, title: "Pouls", side: "GAUCHE", detail: "3 travers de doigts, creux." },
      { step: 3, title: "Montre", side: "DROITE", detail: "3 travers de doigts." },
      { step: 4, title: "Poulet", side: "GAUCHE", detail: "3 doigts entre 2 tendons." },
      { step: 5, title: "Fontanelle", side: "CENTRE", detail: "Reporter la hauteur du front." },
    ],
  },
  {
    number: 14,
    title: "Acné / Luminescence de la peau du visage",
    category: "corps",
    ecranNeutre: true,
    points: [
      {
        step: 1,
        title: "Cheville",
        side: "GAUCHE",
        detail: "5 cm malléole intérieure, partie postérieure de l'os.",
      },
      { step: 2, title: "Sourcil", side: "DROITE", detail: "Dans la cavité, crocheter vers le haut." },
      { step: 3, title: "Fourchette", side: "GAUCHE" },
      {
        step: 4,
        title: "En avant oreille",
        side: "DROITE",
        detail: "Dans le creux quand on ouvre la bouche.",
      },
      { step: 5, title: "Oreille", side: "GAUCHE", detail: "Reporter une hauteur, axe extrémité." },
    ],
  },
  {
    number: 15,
    title: "Vessie (énurésie - cystite) — Culpabilité",
    category: "corps",
    ecranNeutre: false,
    points: [
      { step: 1, title: "Extérieur pied", side: "GAUCHE", detail: "Devant la bosse, le long du pied." },
      { step: 2, title: "Cheville intérieure", side: "DROITE", detail: "Derrière la malléole." },
      {
        step: 3,
        title: "La Lèpre",
        side: "GAUCHE",
        detail: "Coude à angle droit, dans la gouttière interne.",
      },
      {
        step: 4,
        title: "1er virage",
        side: "DROITE",
        detail: "Suivre le tibia sur la crête en remontant, crocheter sur l'os.",
      },
      {
        step: 5,
        title: "Cheville",
        side: "GAUCHE",
        detail: "5 cm malléole intérieure, partie postérieure de l'os.",
      },
    ],
  },
  {
    number: 16,
    title: "Côlon",
    subtitle: "Diarrhée - colique - tourista - mal. Crohn",
    category: "corps",
    ecranNeutre: true,
    points: [
      { step: 1, title: "Ombilic", side: "GAUCHE", detail: "À mi-chemin flanc gauche." },
      { step: 2, title: "Fourchette", side: "DROITE" },
      { step: 3, title: "Madison", side: "GAUCHE", detail: "Dessus du pied, entre 1er et 2e tendons." },
      {
        step: 4,
        title: "Extérieur cheville",
        side: "GAUCHE",
        detail: "Bord postérieur du péroné, 5 cm au-dessus malléole.",
      },
      {
        step: 5,
        title: "Cheville",
        side: "DROITE",
        detail: "5 cm malléole intérieure, partie postérieure de l'os.",
      },
    ],
  },
  {
    number: 17,
    title: "Thyroïde",
    subtitle: "Perturbation des non-dits",
    category: "corps",
    ecranNeutre: false,
    points: [
      { step: 1, title: "Poignet", side: "GAUCHE", detail: "Au bout du radius, sur l'os." },
      {
        step: 2,
        title: "Avant-bras",
        side: "DROITE",
        detail: "Main droite sur épaule gauche, à 1/3 de ligne coude/pouce dans la dépression.",
      },
      { step: 3, title: "Petit doigt", side: "GAUCHE", detail: "Appuyer sur l'ongle avec l'ongle." },
      { step: 4, title: "Cou-de-pied", side: "GAUCHE" },
      {
        step: 5,
        title: "Cheville",
        side: "DROITE",
        detail: "5 cm malléole intérieure, partie postérieure de l'os.",
      },
    ],
  },
  {
    number: 18,
    title: "Créativité - Pancréas",
    category: "corps",
    ecranNeutre: true,
    points: [
      {
        step: 1,
        title: "Soutien-gorge",
        side: "DROITE",
        detail: "Pouce auto-stop, on rentre sous la côte.",
      },
      { step: 2, title: "Pubis", side: "CENTRE" },
      { step: 3, title: "Intérieur cheville", side: "GAUCHE", detail: "En arrière de la malléole." },
      { step: 4, title: "Pouls", side: "DROITE", detail: "3 travers de doigt, creux." },
      {
        step: 5,
        title: "1er virage",
        side: "GAUCHE",
        detail: "Suivre le tibia sur la crête en remontant, crocheter l'os.",
      },
    ],
  },
  {
    number: 19,
    title: "Plexus sacré",
    subtitle: "Enracinement - Détermination - Choix - Sciatique",
    category: "energie",
    ecranNeutre: true,
    points: [
      {
        step: 1,
        title: "Pied",
        side: "GAUCHE",
        detail: "3e et 4e orteil, entre tendons à 1 cm de la base.",
      },
      { step: 2, title: "Intérieur cheville", side: "DROITE", detail: "Sous la malléole interne." },
      {
        step: 3,
        title: "Intérieur cheville",
        side: "DROITE",
        detail: "5 cm malléole intérieure, partie postérieure de l'os.",
      },
      {
        step: 4,
        title: "1er virage",
        side: "DROITE",
        detail: "Suivre le tibia sur la crête en remontant, crocheter sur l'os.",
      },
      { step: 5, title: "Sourcil", side: "GAUCHE", detail: "Dans la cavité, crocheter vers le haut." },
    ],
  },
  {
    number: 20,
    title: "Plexus solaire",
    subtitle: "Estomac / Anxiété",
    category: "emotionnel",
    ecranNeutre: true,
    points: [
      {
        step: 1,
        title: "Dernière côte flottante",
        side: "GAUCHE",
        detail: "Point à la verticale de l'aisselle.",
      },
      {
        step: 2,
        title: "Cheville",
        side: "GAUCHE",
        detail: "5 cm malléole intérieure, partie postérieure de l'os.",
      },
      { step: 3, title: "Sourcil", side: "GAUCHE", detail: "Dans la cavité, crocheter vers le haut." },
      {
        step: 4,
        title: "1er virage",
        side: "DROITE",
        detail: "Suivre le tibia sur la crête en remontant, crocheter sur l'os.",
      },
      { step: 5, title: "Montre", side: "DROITE" },
    ],
  },
  {
    number: 21,
    title: "Sentiment d'impuissance - Perte libido",
    category: "emotionnel",
    ecranNeutre: true,
    points: [
      { step: 1, title: "Intérieur genou", side: "GAUCHE", detail: "Au bout du pli de flexion." },
      {
        step: 2,
        title: "Bisou du cheval",
        side: "GAUCHE",
        detail: "De l'extrémité du fémur, remonter le long du pli du pantalon de 5 cm.",
      },
      {
        step: 3,
        title: "Extérieur cheville",
        side: "DROITE",
        detail: "Partie postérieure du péroné, 5 cm au-dessus de la malléole.",
      },
      { step: 4, title: "Intérieur cheville", side: "GAUCHE", detail: "En arrière de la malléole." },
      { step: 5, title: "Fontanelle", side: "CENTRE", detail: "Reporter la hauteur du front." },
    ],
  },
  {
    number: 22,
    title: "Développer l'intuition - Recentrage",
    category: "mental",
    ecranNeutre: true,
    points: [
      { step: 1, title: "Entre pubis et nombril", side: "CENTRE" },
      { step: 2, title: "Fontanelle", side: "CENTRE", detail: "Reporter la hauteur du front." },
      {
        step: 3,
        title: "Cheville",
        side: "GAUCHE",
        detail: "5 cm malléole intérieure, partie postérieure de l'os.",
      },
      {
        step: 4,
        title: "1er virage",
        side: "DROITE",
        detail: "Suivre le tibia sur la crête en remontant, crocheter sur l'os.",
      },
      { step: 5, title: "5e orteil", side: "GAUCHE" },
    ],
  },
] as PbaCircuit[]
).sort((a, b) => {
  const order = [11, 10, 2, 12, 1, 4, 3, 5, 6, 7, 9, 8, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
  return order.indexOf(a.number) - order.indexOf(b.number);
});

export interface EftPoint {
  step: number;
  code: string;
  name: string;
  location: string;
  phraseHint: string;
}

export const EFT_POINTS: EftPoint[] = [
  {
    step: 1,
    code: "PK",
    name: "Point Karaté (Préparation)",
    location: "Tranche externe de la main (entre le poignet et la base de l'auriculaire).",
    phraseHint: "Répétez 3 fois la phrase de préparation en tapotant doucement.",
  },
  {
    step: 2,
    code: "SC",
    name: "Sommet du crâne",
    location: "Tout en haut de la tête, au centre.",
    phraseHint: "Phrase de rappel courte (ex. « cette tension »).",
  },
  {
    step: 3,
    code: "DS",
    name: "Début du sourcil",
    location: "Bord interne du sourcil, juste au-dessus du nez.",
    phraseHint: "Tapotez 5 à 7 fois tout en respirant.",
  },
  {
    step: 4,
    code: "CO",
    name: "Coin de l'œil",
    location: "Sur l'os au bord externe de l'œil.",
    phraseHint: "Nommez ce que vous ressentez sans jugement.",
  },
  {
    step: 5,
    code: "SO",
    name: "Sous l'œil",
    location: "Sur l'os de la pommette, juste sous la pupille.",
    phraseHint: "Continuez la phrase de rappel.",
  },
  {
    step: 6,
    code: "SN",
    name: "Sous le nez",
    location: "Dans le creux entre la base du nez et la lèvre supérieure.",
    phraseHint: "Relâchez les épaules.",
  },
  {
    step: 7,
    code: "ME",
    name: "Creux du menton",
    location: "Entre la lèvre inférieure et la pointe du menton.",
    phraseHint: "Expirez lentement.",
  },
  {
    step: 8,
    code: "CL",
    name: "Sous la clavicule",
    location: "2-3 cm sous le début de la clavicule, près du sternum.",
    phraseHint: "Tapotez avec 2 ou 3 doigts.",
  },
  {
    step: 9,
    code: "SB",
    name: "Sous le bras",
    location: "Sur le côté du buste, à environ 10 cm sous l'aisselle.",
    phraseHint: "Terminez la ronde par une grande inspiration et une longue expiration.",
  },
];
