import Foundation

/// Expands French search queries (accent-insensitive) into English SF Symbol keywords.
enum FrenchSearchHelper {
    private static let dictionary: [(fr: String, en: [String])] = [
        // Dossiers, fichiers, admin, finance
        ("dossier", ["folder"]),
        ("fichier", ["doc", "document"]),
        ("document", ["doc", "text"]),
        ("facture", ["receipt", "doc", "eurosign", "dollarsign"]),
        ("devis", ["receipt", "doc", "signature"]),
        ("argent", ["banknote", "eurosign", "dollarsign", "creditcard"]),
        ("finance", ["chart", "eurosign", "banknote", "wallet"]),
        ("euro", ["eurosign"]),
        ("banque", ["building.columns", "banknote", "creditcard"]),
        ("administratif", ["building.columns", "doc", "folder"]),
        ("archive", ["archivebox"]),
        ("corbeille", ["trash"]),
        ("poubelle", ["trash"]),
        ("modele", ["star", "doc", "square.on.square"]),
        ("gabarit", ["ruler", "square.on.square"]),
        ("trier", ["tray", "line.3.horizontal.decrease"]),
        ("etiquette", ["tag"]),
        ("travail", ["briefcase", "hammer", "wrench"]),
        ("projet", ["hammer", "folder", "sparkles"]),
        ("bureau", ["desktopcomputer", "menubar", "briefcase"]),
        ("maison", ["house"]),
        ("accueil", ["house"]),
        ("telechargement", ["arrow.down", "icloud.and.arrow.down"]),
        ("telecharger", ["arrow.down"]),
        ("import", ["square.and.arrow.down"]),
        ("export", ["square.and.arrow.up"]),
        ("partage", ["square.and.arrow.up", "person.2"]),

        // Médias, photo, vidéo, musique, livres
        ("video", ["film", "video", "play", "tv"]),
        ("film", ["film", "movieclapper"]),
        ("cinema", ["film", "popcorn", "tv"]),
        ("musique", ["music", "headphones", "speaker"]),
        ("audio", ["headphones", "waveform", "speaker", "mic"]),
        ("son", ["speaker", "waveform", "music"]),
        ("casque", ["headphones", "airpodsmax"]),
        ("micro", ["mic"]),
        ("image", ["photo", "camera"]),
        ("photo", ["photo", "camera"]),
        ("appareil", ["camera"]),
        ("camera", ["camera", "video"]),
        ("livre", ["book", "books.vertical"]),
        ("bibliotheque", ["books.vertical", "book"]),
        ("lecture", ["book", "play"]),
        ("television", ["tv"]),
        ("ecran", ["display", "tv", "macbook"]),

        // Design & Création
        ("design", ["pencil.and.ruler", "paintpalette", "paintbrush", "bezier"]),
        ("dessin", ["pencil", "scribble", "paintbrush"]),
        ("crayon", ["pencil"]),
        ("stylo", ["pencil", "pen"]),
        ("pinceau", ["paintbrush"]),
        ("palette", ["paintpalette"]),
        ("couleur", ["paintpalette", "eyedropper"]),
        ("regle", ["ruler"]),
        ("outil", ["wrench", "hammer", "screwdriver"]),
        ("marteau", ["hammer"]),
        ("cle", ["key", "wrench"]),
        ("ciseaux", ["scissors"]),

        // Tech, dev, IA, réseau
        ("code", ["chevron", "curlybraces", "terminal"]),
        ("developpement", ["chevron", "terminal", "hammer"]),
        ("ordinateur", ["laptopcomputer", "desktopcomputer", "macbook"]),
        ("serveur", ["server.rack", "externaldrive"]),
        ("disque", ["externaldrive", "internaldrive", "opticaldisc"]),
        ("nuage", ["cloud", "icloud"]),
        ("reseau", ["network", "wifi", "globe"]),
        ("internet", ["globe", "safari", "network"]),
        ("parametres", ["gear", "gearshape", "slider"]),
        ("reglages", ["gear", "gearshape", "slider"]),
        ("automatisation", ["gearshape.2", "bolt", "wand"]),
        ("intelligence", ["sparkles", "brain"]),
        ("etincelle", ["sparkles"]),
        ("magie", ["wand", "sparkles"]),
        ("cerveau", ["brain"]),
        ("jeu", ["gamecontroller", "dice"]),

        // Communication
        ("mail", ["envelope"]),
        ("courrier", ["envelope"]),
        ("lettre", ["envelope", "textformat"]),
        ("message", ["message", "bubble"]),
        ("discussion", ["bubble", "message"]),
        ("telephone", ["phone"]),
        ("appel", ["phone"]),
        ("contact", ["person", "person.crop"]),
        ("personne", ["person"]),
        ("utilisateur", ["person"]),
        ("groupe", ["person.2", "person.3"]),
        ("equipe", ["person.2", "person.3"]),

        // Sécurité, temps, calendrier
        ("securite", ["lock", "shield", "key"]),
        ("cadenas", ["lock"]),
        ("verrou", ["lock"]),
        ("bouclier", ["shield"]),
        ("calendrier", ["calendar"]),
        ("date", ["calendar"]),
        ("horloge", ["clock"]),
        ("heure", ["clock"]),
        ("temps", ["clock", "hourglass", "timer"]),
        ("minuteur", ["timer"]),
        ("reveil", ["alarm"]),
        ("cloche", ["bell"]),
        ("notification", ["bell"]),

        // Divers, nature, voyage, commerce
        ("etoile", ["star"]),
        ("favori", ["star", "heart", "bookmark"]),
        ("coeur", ["heart"]),
        ("signet", ["bookmark"]),
        ("marque-page", ["bookmark"]),
        ("drapeau", ["flag"]),
        ("epingle", ["pin", "mappin"]),
        ("carte", ["map", "creditcard"]),
        ("voyage", ["airplane", "suitcase", "globe"]),
        ("avion", ["airplane"]),
        ("voiture", ["car"]),
        ("velo", ["bicycle"]),
        ("train", ["tram"]),
        ("montagne", ["mountain"]),
        ("nature", ["leaf", "tree", "mountain"]),
        ("arbre", ["tree"]),
        ("feuille", ["leaf"]),
        ("fleur", ["camera.macro", "leaf"]),
        ("soleil", ["sun"]),
        ("lune", ["moon"]),
        ("pluie", ["cloud.rain"]),
        ("neige", ["snowflake"]),
        ("feu", ["flame"]),
        ("flamme", ["flame"]),
        ("eclair", ["bolt"]),
        ("energie", ["bolt", "battery"]),
        ("cadeau", ["gift"]),
        ("achat", ["cart", "bag"]),
        ("vente", ["tag", "bag", "cart"]),
        ("boutique", ["storefront", "bag"]),
        ("panier", ["cart"]),
        ("sac", ["bag"]),
        ("valise", ["suitcase"]),
        ("recherche", ["magnifyingglass"]),
        ("loupe", ["magnifyingglass"]),
        ("œil", ["eye"]),
        ("oeil", ["eye"]),
        ("valide", ["checkmark"]),
        ("erreur", ["xmark", "exclamationmark"]),
        ("attention", ["exclamationmark.triangle"]),
        ("info", ["info.circle"]),
        ("aide", ["questionmark.circle"]),
        ("fleche", ["arrow"]),
        ("cercle", ["circle"]),
        ("carre", ["square"]),
        ("triangle", ["triangle"]),
        ("sport", ["figure.run", "dumbbell", "trophy"]),
        ("coupe", ["trophy"]),
        ("sante", ["heart", "cross", "stethoscope"]),
        ("nourriture", ["fork.knife", "cup.and.saucer"]),
        ("cafe", ["cup.and.saucer"])
    ]

    /// Normalizes a string (lowercase, diacritic-insensitive).
    static func normalize(_ text: String) -> String {
        text.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: .current)
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }

    /// Returns all search tokens (original normalized query + matching English SF Symbol terms).
    static func expandedTerms(for rawQuery: String) -> [String] {
        let normalized = normalize(rawQuery)
        guard !normalized.isEmpty else { return [] }

        var terms: [String] = [normalized]
        for entry in dictionary {
            if entry.fr.hasPrefix(normalized) || normalized.contains(entry.fr) {
                terms.append(contentsOf: entry.en)
            }
        }
        return Array(Set(terms))
    }
}
