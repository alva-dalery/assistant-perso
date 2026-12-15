import React from "react";

interface PbaPointDiagramProps {
  title: string;
  side?: "DROITE" | "GAUCHE" | "CENTRE";
  detail?: string;
  size?: "sm" | "md" | "lg" | "card";
}

type ImageName =
  | "head-front"
  | "torso-front"
  | "abdomen-front"
  | "back-upper"
  | "arm-elbow"
  | "hand-wrist"
  | "leg-front"
  | "foot-top"
  | "foot-sole";

interface PointSpec {
  image: ImageName;
  /** Coordonnée X (0..100%) sur l'image NON inversée */
  x: number;
  /** Coordonnée Y (0..100%) sur l'image NON inversée */
  y: number;
  /** Faut-il inverser horizontalement l'image (et le point) pour ce côté ? */
  flipX?: boolean;
  /** Faut-il inverser verticalement l'image (et le point) ? */
  flipY?: boolean;
  /** Symétrique : on garde le fond fixe et on choisit x selon DROITE/GAUCHE */
  xLeftOverride?: number;
  viewHint?: string;
}

function resolvePointSpec(
  title: string,
  side?: "DROITE" | "GAUCHE" | "CENTRE",
  detail?: string
): PointSpec {
  const t = `${title} ${detail ?? ""}`.toLowerCase();
  const isLeft = side === "GAUCHE";
  const isRight = side === "DROITE";

  // 1. TÊTE & VISAGE (symétrique de face : DROITE = x<50, GAUCHE = x>50)
  if (t.includes("fontanelle")) return { image: "head-front", x: 50, y: 11 };
  if (t.includes("menton")) return { image: "head-front", x: 50, y: 66 };
  if (t.includes("sourcil")) {
    return { image: "head-front", x: 41, xLeftOverride: 59, y: 35 };
  }
  if (t.includes("en avant oreille")) {
    return { image: "head-front", x: 32, xLeftOverride: 68, y: 43 };
  }
  if (t.includes("oreille")) {
    return { image: "head-front", x: 30, xLeftOverride: 70, y: 44 };
  }

  // 2. DOS (vue de dos : GAUCHE = x<50, DROITE = x>50)
  if (t.includes("omoplate")) {
    return { image: "back-upper", x: 64, xLeftOverride: 36, y: 46, viewHint: "Dos" };
  }

  // 3. TORSE & ABDOMEN (symétrique de face : DROITE = x<50, GAUCHE = x>50)
  if (t.includes("faire du stop")) {
    return { image: "torso-front", x: 37, xLeftOverride: 63, y: 20 };
  }
  if (t.includes("axe médian")) return { image: "torso-front", x: 50, y: 34 };
  if (t.includes("soutien-gorge")) {
    return { image: "torso-front", x: 41, xLeftOverride: 59, y: 44 };
  }
  if (t.includes("côte flottante")) {
    return { image: "torso-front", x: 38, xLeftOverride: 62, y: 48 };
  }
  if (t.includes("nombril") && t.includes("pubis")) {
    return { image: "abdomen-front", x: 50, y: 48 };
  }
  if (t.includes("ombilic")) {
    return { image: "abdomen-front", x: 38, xLeftOverride: 62, y: 36 };
  }
  if (t.includes("nombril")) {
    return { image: "abdomen-front", x: 42, xLeftOverride: 58, y: 30 };
  }
  if (t.includes("hanche")) {
    return { image: "abdomen-front", x: 34, xLeftOverride: 66, y: 42 };
  }
  if (t.includes("pubis")) return { image: "abdomen-front", x: 50, y: 61 };

  // 4. BRAS & COUDE (image de base = bras GAUCHE paume avant ; miroir si DROITE)
  if (t.includes("arrière coude")) {
    return { image: "arm-elbow", x: 53, y: 35, flipX: isRight, viewHint: "Arrière" };
  }
  if (t.includes("lèpre")) {
    return { image: "arm-elbow", x: 58, y: 36, flipX: isRight };
  }
  if (t.includes("avant-bras")) {
    return { image: "arm-elbow", x: 49, y: 49, flipX: isRight };
  }

  // 5. POIGNET & MAIN (image de base = main DROITE dos ; miroir si GAUCHE)
  if (t.includes("pouls")) {
    return { image: "hand-wrist", x: 47, y: 74, flipX: isLeft };
  }
  if (t.includes("montre")) {
    return { image: "hand-wrist", x: 50, y: 68, flipX: isLeft };
  }
  if (t.includes("poignet")) {
    return { image: "hand-wrist", x: 43, y: 66, flipX: isLeft };
  }
  if (t.includes("fourchette")) {
    return { image: "hand-wrist", x: 40, y: 44, flipX: isLeft };
  }
  if (t.includes("poulet")) {
    return { image: "hand-wrist", x: 51, y: 52, flipX: isLeft };
  }
  if (t.includes("petit doigt")) {
    return { image: "hand-wrist", x: 65, y: 28, flipX: isLeft };
  }

  // 6. JAMBE & CHEVILLE (image de base = jambe DROITE genou->pied ; miroir si GAUCHE)
  if (t.includes("bisou du cheval")) {
    return { image: "abdomen-front", x: 36, xLeftOverride: 64, y: 70 };
  }
  if (t.includes("intérieur genou")) {
    return { image: "leg-front", x: 57, y: 14, flipX: isLeft };
  }
  if (t.includes("1er virage")) {
    return { image: "leg-front", x: 51, y: 31, flipX: isLeft };
  }
  if (t.includes("péroné")) {
    return { image: "leg-front", x: 42, y: 26, flipX: isLeft };
  }
  if (t.includes("malléole") && t.includes("5 cm")) {
    return { image: "leg-front", x: 54, y: 58, flipX: isLeft };
  }
  if (t.includes("extérieur cheville")) {
    return { image: "leg-front", x: 46, y: 58, flipX: isLeft };
  }
  if (t.includes("cheville intérieure") || t.includes("intérieur cheville")) {
    return { image: "leg-front", x: 55, y: 70, flipX: isLeft };
  }
  if (t.includes("malléole")) {
    return { image: "leg-front", x: 45, y: 73, flipX: isLeft };
  }
  if (t.includes("cheville")) {
    return { image: "leg-front", x: 54, y: 58, flipX: isLeft };
  }

  // 7. PIED DESSUS & PLANTE
  if (t.includes("voûte plantaire") || t.includes("creux du pied")) {
    // image de base = plante pied GAUCHE ; miroir si DROITE
    return { image: "foot-sole", x: 49, y: 48, flipX: isRight, viewHint: "Plante" };
  }
  // foot-top = pied DROIT dessus ; miroir si GAUCHE
  if (t.includes("gros orteil")) {
    return { image: "foot-top", x: 37, y: 85, flipX: isLeft, flipY: true };
  }
  if (t.includes("5e orteil")) {
    return { image: "foot-top", x: 62, y: 74, flipX: isLeft, flipY: true };
  }
  if (t.includes("4e orteil")) {
    return { image: "foot-top", x: 58, y: 81, flipX: isLeft, flipY: true };
  }
  if (t.includes("madison")) {
    return { image: "foot-top", x: 44, y: 68, flipX: isLeft, flipY: true };
  }
  if (t.includes("extérieur pied")) {
    return { image: "foot-top", x: 62, y: 54, flipX: isLeft, flipY: true };
  }
  if (t.includes("cou-de-pied")) {
    return { image: "foot-top", x: 49, y: 46, flipX: isLeft, flipY: true };
  }
  if (t.includes("pied")) {
    return { image: "foot-top", x: 54, y: 70, flipX: isLeft, flipY: true };
  }

  return { image: "torso-front", x: 50, y: 50 };
}

export const PbaPointDiagram: React.FC<PbaPointDiagramProps> = ({
  title,
  side,
  detail,
  size = "md",
}) => {
  const spec = resolvePointSpec(title, side, detail);
  const rawX =
    side === "GAUCHE" && spec.xLeftOverride !== undefined ? spec.xLeftOverride : spec.x;
  const displayX = spec.flipX ? 100 - rawX : rawX;
  const displayY = spec.flipY ? 100 - spec.y : spec.y;

  const dim =
    size === "lg"
      ? "h-56 w-56 rounded-3xl"
      : size === "card"
        ? "w-full aspect-square rounded-2xl"
        : size === "md"
          ? "h-[78px] w-[78px] rounded-2xl"
          : "h-14 w-14 rounded-xl";

  const dotSize = size === "lg" ? "h-4 w-4" : size === "card" ? "h-3.5 w-3.5" : "h-3 w-3";
  const haloSize = size === "lg" ? "h-9 w-9" : size === "card" ? "h-8 w-8" : "h-6 w-6";

  return (
    <div
      className={`${dim} bg-[#f8fafc] border border-slate-200/90 shrink-0 relative overflow-hidden shadow-xs`}
    >
      <img
        src={`/pba/${spec.image}.jpg`}
        alt={title}
        className={`w-full h-full object-cover select-none pointer-events-none ${
          spec.flipX ? "-scale-x-100" : ""
        } ${spec.flipY ? "-scale-y-100" : ""}`}
      />

      {/* Point cible corail pulsant */}
      <div
        style={{ left: `${displayX}%`, top: `${displayY}%` }}
        className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center"
      >
        <span className={`${haloSize} rounded-full bg-rose-500/30 animate-pulse absolute`} />
        <span
          className={`${dotSize} rounded-full bg-rose-600 border-2 border-white shadow-sm relative`}
        />
      </div>

      {spec.viewHint && (
        <span className="absolute top-2 right-2 text-[8px] font-bold px-1.5 py-0.5 rounded bg-slate-800/80 text-white leading-none">
          {spec.viewHint}
        </span>
      )}

      {side && (
        <span
          className={`absolute bottom-1 right-1 text-[9px] font-extrabold px-1.5 py-0.5 rounded leading-none shadow-sm ${
            side === "DROITE"
              ? "bg-sky-600 text-white"
              : side === "GAUCHE"
                ? "bg-rose-600 text-white"
                : "bg-amber-500 text-white"
          }`}
        >
          {side === "DROITE" ? "D" : side === "GAUCHE" ? "G" : "C"}
        </span>
      )}
    </div>
  );
};
