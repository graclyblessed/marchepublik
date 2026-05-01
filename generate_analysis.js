const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Header, Footer,
  AlignmentType, HeadingLevel, PageNumber, Table, TableRow, TableCell,
  WidthType, BorderStyle, ShadingType, PageBreak, SectionType,
  TableOfContents, LevelFormat, NumberFormat
} = require("docx");

// ── Palette: DS-1 Deep Sea ──
const P = {
  bg: "0B1C2C",
  primary: "FFFFFF",
  accent: "529286",
  body: "000000",
  secondary: "5B6B7D",
  surface: "F2F4F6",
};
const c = (hex) => hex.replace("#", "");

// ── Helper: safe text ──
function safeText(v, placeholder) {
  if (v === undefined || v === null || v === "" || String(v) === "NaN") return placeholder || "";
  return String(v);
}

// ── Borders ──
const NB = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const noBorders = { top: NB, bottom: NB, left: NB, right: NB };
const allNoBorders = { top: NB, bottom: NB, left: NB, right: NB, insideHorizontal: NB, insideVertical: NB };

// ── Table helpers ──
function headerCell(text, widthPct) {
  return new TableCell({
    width: { size: widthPct, type: WidthType.PERCENTAGE },
    shading: { type: ShadingType.CLEAR, fill: "529286" },
    borders: { top: NB, bottom: { style: BorderStyle.SINGLE, size: 2, color: "529286" }, left: NB, right: NB },
    margins: { top: 60, bottom: 60, left: 120, right: 120 },
    children: [new Paragraph({ children: [new TextRun({ text, bold: true, size: 21, color: "FFFFFF", font: { name: "Calibri" } })] })],
  });
}

function dataCell(text, widthPct, shaded = false) {
  return new TableCell({
    width: { size: widthPct, type: WidthType.PERCENTAGE },
    shading: shaded ? { type: ShadingType.CLEAR, fill: "F2F4F6" } : undefined,
    borders: { top: NB, bottom: NB, left: NB, right: NB, insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: "D0D0D0" } },
    margins: { top: 50, bottom: 50, left: 120, right: 120 },
    children: [new Paragraph({ spacing: { line: 276 }, children: [new TextRun({ text, size: 21, color: "000000", font: { name: "Calibri" } })] })],
  });
}

// ── Heading builder ──
function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 400, after: 200 },
    children: [new TextRun({ text, bold: true, size: 32, color: "0B1C2C", font: { name: "Times New Roman" } })],
  });
}
function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 300, after: 150 },
    children: [new TextRun({ text, bold: true, size: 28, color: "0B1C2C", font: { name: "Times New Roman" } })],
  });
}
function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 200, after: 100 },
    children: [new TextRun({ text, bold: true, size: 24, color: "2A4A5A", font: { name: "Times New Roman" } })],
  });
}

function body(text) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { firstLine: 480 },
    spacing: { line: 312, after: 100 },
    children: [new TextRun({ text, size: 24, color: "000000", font: { name: "Calibri" } })],
  });
}

function bodyBold(label, text) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { firstLine: 480 },
    spacing: { line: 312, after: 100 },
    children: [
      new TextRun({ text: label, bold: true, size: 24, color: "000000", font: { name: "Calibri" } }),
      new TextRun({ text, size: 24, color: "000000", font: { name: "Calibri" } }),
    ],
  });
}

function bullet(text) {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    indent: { left: 720 },
    spacing: { line: 312, after: 60 },
    children: [
      new TextRun({ text: "\u2022  ", size: 24, color: "529286", font: { name: "Calibri" } }),
      new TextRun({ text, size: 24, color: "000000", font: { name: "Calibri" } }),
    ],
  });
}

// ── Cover: R1 Pure Paragraph Left with DS-1 palette ──
function buildCover() {
  const padL = 1200, padR = 800;
  const title = "Analyse Compl\u00e8te du March\u00e9 26011";
  const subtitle = "Nettoyage des Locaux et du Linge \u2014 Antenne CNMSS Paris";
  const englishLabel = "RFP ANALYSIS REPORT";
  const metaLines = [
    "Acheteur : Caisse Nationale Militaire de S\u00e9curit\u00e9 Sociale (CNMSS)",
    "Site : 66 Rue Boissi\u00e8re, 75016 Paris",
    "R\u00e9f\u00e9rence : March\u00e9 26011 \u2014 Appel d\u2019Offre Ouvert",
    "Date : Mai 2026",
  ];
  const titlePt = 36;
  const titleSize = titlePt * 2;
  const spacing = { topSpacing: 3200, bottomSpacing: 2400, midSpacing: 800 };

  const accentLeft = { style: BorderStyle.SINGLE, size: 8, color: "529286", space: 12 };
  const children = [];

  children.push(new Paragraph({ spacing: { before: spacing.topSpacing } }));

  // English label
  children.push(new Paragraph({
    indent: { left: padL, right: padR }, spacing: { after: 500 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "529286", space: 8 } },
    children: [new TextRun({ text: englishLabel.split("").join("  "), size: 18, color: "529286", font: { name: "Calibri" }, characterSpacing: 40 })],
  }));

  // Title
  children.push(new Paragraph({
    indent: { left: padL },
    spacing: { after: 300, line: Math.ceil(titlePt * 23), lineRule: "atLeast" },
    children: [new TextRun({ text: title, size: titleSize, bold: true, color: "FFFFFF", font: { name: "Times New Roman" } })],
  }));

  // Subtitle
  children.push(new Paragraph({
    indent: { left: padL }, spacing: { after: 800 },
    children: [new TextRun({ text: subtitle, size: 24, color: "B0B8C0", font: { name: "Calibri" } })],
  }));

  // Meta lines
  for (const line of metaLines) {
    children.push(new Paragraph({
      indent: { left: padL + 200 }, spacing: { after: 80 },
      border: { left: accentLeft },
      children: [new TextRun({ text: line, size: 22, color: "90989F", font: { name: "Calibri" } })],
    }));
  }

  children.push(new Paragraph({ spacing: { before: spacing.bottomSpacing } }));

  // Footer
  children.push(new Paragraph({
    indent: { left: padL, right: padR },
    border: { top: { style: BorderStyle.SINGLE, size: 2, color: "529286", space: 8 } },
    spacing: { before: 200 },
    children: [
      new TextRun({ text: "Document confidentiel", size: 16, color: "687078", font: { name: "Calibri" } }),
      new TextRun({ text: "                                              ", size: 16 }),
      new TextRun({ text: "Mai 2026", size: 16, color: "687078", font: { name: "Calibri" } }),
    ],
  }));

  return [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: { type: "fixed" },
    borders: allNoBorders,
    rows: [new TableRow({
      height: { value: 16838, rule: "exact" },
      children: [new TableCell({
        shading: { type: ShadingType.CLEAR, fill: "0B1C2C" }, borders: noBorders,
        children,
      })],
    })],
  })];
}

// ── BODY CONTENT ──
function buildBody() {
  const content = [];

  // ── 1. Executive Summary ──
  content.push(h1("1. R\u00e9sum\u00e9 Ex\u00e9cutif"));
  content.push(body("Le pr\u00e9sent document constitue une analyse exhaustive du march\u00e9 public n\u00b026011, lanc\u00e9 par la Caisse Nationale Militaire de S\u00e9curit\u00e9 Sociale (CNMSS) pour le nettoyage des locaux et du linge de son antenne parisienne situ\u00e9e au 66 rue Boissi\u00e8re, 75016 Paris. Ce march\u00e9 est un appel d\u2019offres ouvert au titre de l\u2019article R 2124-2 du d\u00e9cret 2018-1075, d\u2019un montant maximum de 200 000 euros HT toutes reconductions comprises, pour une dur\u00e9e initiale de 12 mois \u00e0 compter du 1er octobre 2026, reconductible tacitement trois fois pour une dur\u00e9e totale maximale de 48 mois."));
  content.push(body("L\u2019analyse r\u00e9v\u00e8le un march\u00e9 de taille modeste mais strat\u00e9giquement int\u00e9ressant, caract\u00e9ris\u00e9 par un site class\u00e9 b\u00e2timent de France avec mobiliers anciens n\u00e9cessitant des soins particuliers, un environnement de d\u00e9fense relevant du minist\u00e8re des Arm\u00e9es (habilitation de s\u00e9curit\u00e9 requise), et une clause sociale imposant l\u2019accueil d\u2019un militaire bless\u00e9 en stage. Le march\u00e9 est composite : un poste forfaitaire pour le nettoyage r\u00e9current des locaux et chambres (poste 1) et un poste \u00e0 bons de commande pour le linge et les prestations ponctuelles (poste 2)."));
  content.push(body("Les crit\u00e8res de s\u00e9lection sont domin\u00e9s par le prix (60 points), suivis de la valeur technique (30 points) et de la politique environnementale et sociale (10 points). Cette pond\u00e9ration souligne qu\u2019une offre comp\u00e9titive sur le plan tarifaire est indispensable, mais que la qualit\u00e9 de l\u2019organisation technique et la d\u00e9marche environnementale constituent des diff\u00e9renciateurs d\u00e9cisifs. Les 33 lignes de non-conformit\u00e9, chacune sanctionn\u00e9e de 10 euros HT par occurrence sans plafond mensuel, imposent une rigueur op\u00e9rationnelle absolue pour \u00e9viter toute \u00e9rosion de la marge."));

  // ── 2. Pr\u00e9sentation du March\u00e9 ──
  content.push(h1("2. Pr\u00e9sentation du March\u00e9"));

  content.push(h2("2.1 Identification de l\u2019Acheteur"));
  content.push(body("L\u2019acheteur est la Caisse Nationale Militaire de S\u00e9curit\u00e9 Sociale (CNMSS), un organisme de s\u00e9curit\u00e9 sociale dont le si\u00e8ge est situ\u00e9 au 247 avenue Jacques Cartier, 83090 Toulon Cedex 9 (SIRET : 180 090 045 00014). La CNMSS d\u00e9pend du minist\u00e8re des Arm\u00e9es, ce qui implique des r\u00e8gles de s\u00e9curit\u00e9 sp\u00e9cifiques pour l\u2019acc\u00e8s aux sites, notamment une enqu\u00eate administrative (contr\u00f4le primaire) pour tout le personnel intervenant. Le correspondant technique est M. David Hernandez, chef du bureau approvisionnement et suivi des actifs, joignable \u00e0 magasin@cnmss.fr, et le bureau achats est contactable \u00e0 serviceachat@cnmss.fr."));

  content.push(h2("2.2 Objet et P\u00e9rim\u00e8tre"));
  content.push(body("Le march\u00e9 porte sur le nettoyage des locaux et du linge de l\u2019antenne de la CNMSS \u00e0 Paris. Il s\u2019agit d\u2019un march\u00e9 composite comprenant deux postes distincts. Le poste 1 couvre les prestations forfaitaires de nettoyage r\u00e9current des locaux (bureaux, salles de r\u00e9union, escaliers, hall, circulations, sanitaires, cuisine) et des quatre chambres de passage. Le poste 2 est un accord-cadre ex\u00e9cut\u00e9 \u00e0 bon de commande couvrant le nettoyage du linge (draps, housses, taies, couettes, serviettes, rideaux, voilages), les prestations de nettoyage ponctuelles (d\u00e9sinfection COVID, nettoyage de la marquise, vitrerie) et les interventions exceptionnelles."));

  // Key figures table
  content.push(h2("2.3 Donn\u00e9es Cl\u00e9s du March\u00e9"));
  content.push(new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: allNoBorders,
    rows: [
      new TableRow({ children: [headerCell("Param\u00e8tre", 40), headerCell("D\u00e9tail", 60)] }),
      new TableRow({ children: [dataCell("R\u00e9f\u00e9rence", 40, true), dataCell("March\u00e9 n\u00b0 26011", 60, true)] }),
      new TableRow({ children: [dataCell("Proc\u00e9dure", 40), dataCell("Appel d\u2019offres ouvert (art. R 2124-2, d\u00e9cret 2018-1075)", 60)] }),
      new TableRow({ children: [dataCell("Acheteur", 40, true), dataCell("CNMSS \u2014 Minist\u00e8re des Arm\u00e9es", 60, true)] }),
      new TableRow({ children: [dataCell("Site", 40), dataCell("66 Rue Boissi\u00e8re, 75016 Paris (class\u00e9 b\u00e2timent de France)", 60)] }),
      new TableRow({ children: [dataCell("Dur\u00e9e initiale", 40, true), dataCell("12 mois \u00e0 compter du 01/10/2026", 60, true)] }),
      new TableRow({ children: [dataCell("Reconduction", 40), dataCell("3 fois par tacite reconduction (max 48 mois)", 60)] }),
      new TableRow({ children: [dataCell("Montant maximum", 40, true), dataCell("200 000 euros HT (toutes ann\u00e9es confondues)", 60, true)] }),
      new TableRow({ children: [dataCell("Date limite r\u00e9ponse", 40), dataCell("03/06/2026", 60)] }),
      new TableRow({ children: [dataCell("Allotissement", 40, true), dataCell("Non alloti (volume de linge insuffisant pour lots s\u00e9par\u00e9s)", 60, true)] }),
      new TableRow({ children: [dataCell("Personnel actuel", 40), dataCell("1 agent CDI (140,86 h/mois, 5h30/jour)", 60)] }),
    ],
  }));

  // ── 3. Analyse des Exigences Techniques ──
  content.push(h1("3. Analyse des Exigences Techniques (CCTP)"));

  content.push(h2("3.1 Surfaces et Locaux"));
  content.push(body("Le site comprend une surface totale de 784 m\u00e8tres carr\u00e9s de locaux principaux r\u00e9partis en diff\u00e9rents types de rev\u00eatements : 370 m\u00b2 de parquet, 370 m\u00b2 de sol souple, 90 m\u00b2 de carrelage et 44 m\u00b2 d\u2019autres surfaces, auxquels s\u2019ajoutent les escaliers. Les quatre chambres de passage repr\u00e9sentent 144 m\u00b2 suppl\u00e9mentaires (40 m\u00b2 de parquet, 90 m\u00b2 de carrelage, 14 m\u00b2 de sol souple), chacune \u00e9quip\u00e9e d\u2019une salle d\u2019eau avec douche et WC. Le site dispose de cinq blocs sanitaires (RDC : 3 dont un PMR, 1er \u00e9tage : 1, 2\u00e8me \u00e9tage : 1), d\u2019une cour de 95 m\u00b2, d\u2019un trottoir de 4 m\u00b2 devant l\u2019entr\u00e9e, et de 90 fen\u00eatres repr\u00e9sentant 152,19 m\u00b2 de vitrerie (soit 304,38 m\u00b2 au total sur deux faces)."));
  content.push(body("La diversit\u00e9 des rev\u00eatements (parquet, carrelage, sol souple, moquette) exige une expertise technique polyvalente et des produits adapt\u00e9s \u00e0 chaque type de surface. Le statut de b\u00e2timent de France et la pr\u00e9sence de mobiliers anciens imposent des pr\u00e9cautions particuli\u00e8res pour le d\u00e9poussi\u00e9rage et le nettoyage, avec des produits et chiffons sp\u00e9cifiques pour la pr\u00e9servation du patrimoine mobilier. La Dume du personnel sortant indique qu\u2019un agent assure actuellement la prestation du poste 1 avec un temps de travail quotidien estim\u00e9 \u00e0 5h30, ce qui constitue une r\u00e9f\u00e9rence essentielle pour le dimensionnement de l\u2019offre."));

  content.push(h2("3.2 Fr\u00e9quences et P\u00e9riodicit\u00e9s"));
  content.push(body("Le CCTP d\u00e9finit un calendrier d\u2019interventions structur\u00e9 en cinq niveaux de fr\u00e9quence. Le nettoyage journalier, du lundi au vendredi, couvre l\u2019ensemble des locaux et des chambres : a\u00e9ration, balayage et lavage des sols, vidage des corbeilles et poubelles, d\u00e9poussi\u00e9rage des meubles et plinthes, d\u00e9sinfection des combin\u00e9s t\u00e9l\u00e9phoniques, nettoyage des garnitures, extinction des lumi\u00e8res et fermeture des fen\u00eatres, ainsi que des t\u00e2ches sp\u00e9cifiques du matin (sortie des poubelles d\u00e8s 6h00, ouverture des volets avant 8h30, nettoyage des vitres d\u2019accueil, du trottoir et des abords contre les d\u00e9jections canines sur 46 ml). Le nettoyage hebdomadaire comprend le lustrage des parquets, le lavage des sols de la cuisine et le lavage au jet de la cour (95 m\u00b2). Le nettoyage mensuel porte sur la vitrerie des fen\u00eatres, portes et cloisons (152,19 m\u00b2), le nettoyage des surfaces plastiques en lino. Le nettoyage trimestriel concerne les dessus de meubles, et le nettoyage semestriel inclut les luminaires, lustres en cristal, le shampouinage des moquettes, le lavage des carrelages muraux et de la marquise."));
  content.push(body("Les horaires d\u2019intervention sont strictement cadr\u00e9s : les prestations r\u00e9currentes s\u2019effectuent du lundi au vendredi de 13h30 \u00e0 18h00. Les sorties de poubelles doivent intervenir entre 6h00 et 6h30, avec rentr\u00e9e entre 7h00 et 7h30 conform\u00e9ment \u00e0 l\u2019arr\u00eat\u00e9 municipal. Les livraisons de linge sont possibles du lundi au jeudi de 9h00 \u00e0 16h00 et le vendredi de 9h00 \u00e0 15h00. Il est formellement interdit de p\u00e9n\u00e9trer dans les locaux en dehors de ces cr\u00e9neaux, et aucune remise de cl\u00e9s n\u2019est pr\u00e9vue au titulaire."));

  content.push(h2("3.3 Consommables et Produits"));
  content.push(body("Le titulaire fournit l\u2019int\u00e9gralit\u00e9 des produits, mat\u00e9riels et consommables n\u00e9cessaires \u00e0 l\u2019ex\u00e9cution des prestations, y compris l\u2019installation et l\u2019entretien des distributeurs de papier toilette (rouleaux 400 m, 2 plis, 16,5 g/pli), de distributeurs automatiques de savon \u00e0 pile (cartouche 800 g, gel transparent), d\u2019essuie-mains muraux, de gel hydroalcoolique (normes EN13727 et EN14476, inodore, pH neutre), de d\u00e9sodorisants sanitaires, de balayettes de cuvette, de r\u00e9ceptacles d\u2019hygi\u00e8ne f\u00e9minine (vidage et remplacement hebdomadaire), de cubes urinoirs d\u00e9tartrants et de sacs poubelles transparents. Les produits nettoyants multi-usages et sanitaires doivent r\u00e9pondre aux exigences de l\u2019\u00e9colabel europ\u00e9en ou \u00e9quivalent, et le titulaire doit communiquer les fiches de donn\u00e9es de s\u00e9curit\u00e9 (FDS) pour chaque produit."));

  content.push(h2("3.4 Poste 2 \u2014 Linge et Prestations Ponctuelles"));
  content.push(body("Le nettoyage du linge concerne les articles des quatre chambres de passage : draps (simple et housse simple et double), housses de couette, taies d\u2019oreiller et de traversin, couettes, couvertures, al\u00e8ses, dessus de lit, oreillers, traversins, serviettes \u00e9ponge, draps de bain, gants de toilette, tapis de bain et de cuisine, torchons, nappes, pavillons, ainsi que les rideaux et voilages (d\u00e9crochage et installation inclus). Le d\u00e9lai de livraison est de cinq jours ouvr\u00e9s maximum apr\u00e8s r\u00e9ception du bon de commande. Les quantit\u00e9s estimatives annuelles issues du DQE permettent de dimensionner l\u2019offre : serviettes \u00e9ponge (150 unit\u00e9s), draps housse double (150), draps de bain (150), taies d\u2019oreiller (150), taies de traversin (150), tapis de bain (150), drap housse simple (75), drap lit simple (75), gants de toilette (100)."));
  content.push(body("Les prestations ponctuelles incluent le nettoyage de la marquise (2 faces), la d\u00e9sinfection de type COVID (4 unit\u00e9s d\u2019\u0153uvre par zone), le nettoyage locaux (900 m\u00b2 estim\u00e9s), le nettoyage sanitaire (30 m\u00b2), le nettoyage classique (10 fois/an) et sp\u00e9cifique (6 fois/an) de la cour, la vitrerie (100 m\u00b2), et les nettoyages en conservation des encadrements de fen\u00eatres, garde-corps en pierre (24 ml), grilles de sous-sol, et garde-corps m\u00e9talliques (22 ml)."));

  // ── 4. Analyse Administrative et Financi\u00e8re ──
  content.push(h1("4. Analyse Administrative et Financi\u00e8re (CCAP)"));

  content.push(h2("4.1 R\u00e9gime Juridique et Obligations"));
  content.push(body("Le march\u00e9 est soumis au CCAG/FCS approuv\u00e9 par l\u2019arr\u00eat\u00e9 du 30 mars 2021, avec plusieurs d\u00e9rogations significatives. Le titulaire est tenu \u00e0 une obligation de r\u00e9sultat et non de moyens, ce qui signifie qu\u2019il engage sa responsabilit\u00e9 sur la qualit\u00e9 des prestations sans pouvoir invoquer les seuls moyens mis en \u0153uvre. L\u2019obligation de conseil est permanente : le titulaire doit proposer toute optimisation de nature \u00e0 r\u00e9duire les co\u00fbts. La reprise du personnel sortant est obligatoire en application de l\u2019article L.1224-1 du code du travail et de la Convention collective nationale de la propret\u00e9 du 26 juillet 2011. Le titulaire doit \u00e9galement remettre dans les trois mois suivant la notification un plan de continuit\u00e9 d\u2019activit\u00e9 (PCA). La sous-traitance totale est interdite, mais une sous-traitance partielle est possible sous r\u00e9serve d\u2019acceptation et d\u2019agr\u00e9ment par la CNMSS."));

  content.push(h2("4.2 Clause Sociale \u2014 Militaire Bless\u00e9"));
  content.push(body("L\u2019article L.2112-2 du code de la commande publique impose au titulaire d\u2019accueillir au minimum un militaire bless\u00e9 identifi\u00e9 par D\u00e9fense Mobilit\u00e9 pour un stage de d\u00e9couverte non r\u00e9mun\u00e9r\u00e9 d\u2019un mois (4 semaines). Le titulaire doit fournir une fiche de stage et une convention de stage lors de la remise de son offre. Ce stage peut se d\u00e9rouler en immersion compl\u00e8te dans les locaux de l\u2019entreprise ou sur le lieu d\u2019ex\u00e9cution des prestations. Bien qu\u2019il n\u2019y ait pas d\u2019obligation de former ou de recruter le stagiaire \u00e0 l\u2019issue du stage, cette d\u00e9marche repr\u00e9sente un signal fort d\u2019engagement citoyen qui peut \u00eatre valoris\u00e9 dans la notation technique et environnementale."));

  content.push(h2("4.3 R\u00e9vision des Prix et Modalit\u00e9s Financi\u00e8res"));
  content.push(body("Les prix sont r\u00e9visables annuellement \u00e0 la date anniversaire selon la formule : P = Po [0,15 + 0,85 (IPP / IPPo)], o\u00f9 l\u2019indice utilis\u00e9 est l\u2019IPP (Indice des Prix de Production des Services) s\u00e9rie CPF 81.21 \u2014 Nettoyage courant, march\u00e9 public, base 2021, identifiant INSEE 010766785. La r\u00e9vision ne s\u2019applique que si la variation annuelle atteint ou d\u00e9passe 3 %. Les factures sont transmises via Chorus Pro (SIRET CNMSS : 180 090 045 00014, code service 77), avec un d\u00e9lai de paiement de 30 jours. Le taux de TVA en vigueur s\u2019applique au fait g\u00e9n\u00e9rateur. Aucune retenue de garantie n\u2019est pratiqu\u00e9e, et une avance est accord\u00e9e de plein droit (option B du CCAG/FCS) puisque le montant d\u00e9passe 50 000 euros HT."));

  content.push(h2("4.4 P\u00e9nalit\u00e9s et R\u00e9factions"));
  content.push(body("Le r\u00e9gime de sanctions est particuli\u00e8rement rigoureux. Le tableau de non-conformit\u00e9 (annexe 1 au CCAP) \u00e9num\u00e8re 33 manquements possibles, chacun sanctionn\u00e9 de 10 euros HT par occurrence et par fr\u00e9quence attendue. Le compteur est remis \u00e0 z\u00e9ro chaque mois mais le montant n\u2019est pas plafonn\u00e9, ce qui signifie qu\u2019un d\u00e9faut r\u00e9p\u00e9t\u00e9 quotidiennement sur plusieurs postes peut g\u00e9n\u00e9rer des r\u00e9factions tr\u00e8s significatives en fin de mois. Les p\u00e9nalit\u00e9s de retard s\u2019\u00e9l\u00e8vent \u00e0 50 euros HT par jour ouvr\u00e9 de retard pour les prestations journali\u00e8res et hebdomadaires, et 50 euros HT par semaine pour les prestations trimestrielles et semestrielles. Le seuil d\u2019exon\u00e9ration global est fix\u00e9 \u00e0 80 euros HT pour l\u2019ensemble du march\u00e9, ce qui est extr\u00eamement bas. La r\u00e9siliation est possible pour faute apr\u00e8s mise en demeure rest\u00e9e infructueuse."));

  // ── 5. Crit\u00e8res de Notation ──
  content.push(h1("5. Analyse des Crit\u00e8res de Notation"));

  content.push(h2("5.1 R\u00e9partition des Points"));

  content.push(new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: allNoBorders,
    rows: [
      new TableRow({ children: [headerCell("Crit\u00e8re", 25), headerCell("Sous-crit\u00e8re", 35), headerCell("Points", 15), headerCell("Pond\u00e9ration", 25)] }),
      new TableRow({ children: [dataCell("Prix", 25, true), dataCell("Offre financi\u00e8re la plus avantageuse (formule RC)", 35, true), dataCell("60", 15, true), dataCell("60 %", 25, true)] }),
      new TableRow({ children: [dataCell("Technique", 25), dataCell("Organisation g\u00e9n\u00e9rale : traitement r\u00e9clamations (5 pts) + continuit\u00e9 activit\u00e9 (10 pts)", 35), dataCell("15", 15), dataCell("15 %", 25)] }),
      new TableRow({ children: [dataCell("", 25, true), dataCell("Organisation technique : encadrement (5 pts) + process linge/bobines (10 pts)", 35, true), dataCell("15", 15, true), dataCell("15 %", 25, true)] }),
      new TableRow({ children: [dataCell("Enviro. et social", 25), dataCell("Politique environnementale", 35), dataCell("10", 15), dataCell("10 %", 25)] }),
      new TableRow({ children: [dataCell("Total", 25, true), dataCell("", 35, true), dataCell("100", 15, true), dataCell("100 %", 25, true)] }),
    ],
  }));

  content.push(h2("5.2 Crit\u00e8re Prix (60 points)"));
  content.push(body("La notation du prix suit la formule d\u00e9taill\u00e9e dans le r\u00e8glement de consultation (RC). Le prix de la prestation forfaitaire (DPGF, poste 1) et les prix unitaires du BPU (poste 2) sont combin\u00e9s. Le DQE fournit les quantit\u00e9s estimatives pour le poste 2, permettant de calculer un montant total estim\u00e9. La formule de notation du prix est g\u00e9n\u00e9ralement de type \u00ab note = 60 \u00d7 (Pmin / P) \u00bb o\u00f9 Pmin est l\u2019offre la moins disante et P l\u2019offre \u00e9valu\u00e9e. Le ratio 60/30/10 conf\u00e8re un avantage d\u00e9cisif \u00e0 l\u2019offre la plus comp\u00e9titive. L\u2019actualisation des prix via la formule de r\u00e9vision (IPP CPF 81.21) doit \u00eatre int\u00e9gr\u00e9e dans la simulation de rentabilit\u00e9 sur 4 ans."));

  content.push(h2("5.3 Crit\u00e8re Technique (30 points)"));
  content.push(body("Le sous-crit\u00e8re d\u2019organisation g\u00e9n\u00e9rale (15 points) \u00e9value deux dimensions. La proc\u00e9dure de traitement d\u2019une r\u00e9clamation (5 pts) doit d\u00e9crire le circuit de r\u00e9solution, les d\u00e9lais de r\u00e9ponse, les mesures correctives et les indicateurs de suivi. La continuit\u00e9 de l\u2019activit\u00e9 (10 pts) est le c\u0153ur du crit\u00e8re : elle doit couvrir la gestion de l\u2019absent\u00e9isme (remplacement en 2 jours ouvr\u00e9s, conform\u00e9ment au CCTP), les plans de contingence pour gr\u00e8ves, arr\u00eats de travail et perturbations de transport, ainsi que le PCA obligatoire. Le sous-crit\u00e8re d\u2019organisation technique (15 points) porte d\u2019une part sur la qualification et l\u2019organisation de l\u2019encadrement (5 pts) : profil du responsable non-\u0153uvrant, taux d\u2019encadrement, fr\u00e9quence de passage sur site, nombre de salari\u00e9s et de sites sous sa responsabilit\u00e9, CV des managers ; et d\u2019autre part sur le processus de nettoyage des bobines d\u2019essuie-mains et du linge (10 pts) : description du circuit de lavage, d\u00e9sinfection, d\u00e9bact\u00e9rianisation, les certifications et normes appliqu\u00e9es."));

  content.push(h2("5.4 Crit\u00e8re Environnemental et Social (10 points)"));
  content.push(body("Le crit\u00e8re environnemental \u00e9value la politique environnementale du candidat dans le cadre du march\u00e9, incluant les choix des techniques et proc\u00e9dures de nettoyage, le dosage des produits, la consommation en eau et en \u00e9nergie des mat\u00e9riels utilis\u00e9s. Les produits doivent r\u00e9pondre \u00e0 l\u2019\u00e9colabel europ\u00e9en ou \u00e9quivalent. Le contr\u00f4le r\u00e9gulier par le CNMSS garantit l\u2019utilisation effective des produits \u00e9co-labellis\u00e9s. La clause sociale du militaire bless\u00e9, bien que mentionn\u00e9e dans le CCAP, est un crit\u00e8re \u00e0 fournir (fiche de stage + convention) mais sa notation est int\u00e9gr\u00e9e dans les 10 points environnementaux et sociaux. Une politique environnementale structur\u00e9e (ISO 14001, d\u00e9marche HPE, r\u00e9duction de la consommation d\u2019eau, microfibre, monodose) constitue un levier de diff\u00e9renciation significatif."));

  // ── 6. Estimation Financi\u00e8re ──
  content.push(h1("6. Analyse Financi\u00e8re et Estimation"));

  content.push(h2("6.1 Structure de l\u2019Offre Financi\u00e8re"));
  content.push(body("L\u2019offre financi\u00e8re se d\u00e9compose en deux volets. Le DPGF (D\u00e9composition du Prix Global et Forfaitaire) couvre les 11 lignes de prestations forfaitaires annuelles du poste 1 : nettoyage journalier des locaux, approvisionnement consommables, lustrage parquets et lavage cuisine (hebdomadaire), nettoyage vitrerie (mensuel), nettoyage dessus meubles (trimestriel), nettoyage luminaires et moquettes (semestriel), op\u00e9rations journali\u00e8res sp\u00e9cifiques, entretien journalier des chambres, produits h\u00f4tellerie, vitrerie chambres (mensuel). Le BPU (Bordereau des Prix Unitaires) comprend l\u2019onglet 1 (13 lignes de prestations ponctuelles) et l\u2019onglet 2 (32 lignes de linge et voilages). Le DQE fournit les quantit\u00e9s estimatives annuelles pour le poste 2, permettant un chiffrage pr\u00e9cis."));

  content.push(h2("6.2 \u00c9l\u00e9ments de Chiffrage \u2014 Rep\u00e8re de Co\u00fbt"));
  content.push(body("Le personnel sortant est un agent CDI avec 140,86 heures mensuelles et un salaire brut mensuel de 1 770,61 euros, soit environ 21 247 euros bruts annuels. Avec la prime conventionnelle de 22 670 euros et les charges patronales (environ 42 % dans le secteur de la propret\u00e9), la masse salariale annuelle charg\u00e9e s\u2019\u00e9tablit aux alentours de 35 000 euros. En ajoutant les consommables (estimation 3 000 \u00e0 5 000 euros par an : papier toilette, essuie-mains, savon, gel hydroalcoolique, d\u00e9sodorisants, sacs, balayettes), les produits d\u2019entretien (1 500 \u00e0 2 500 euros), les frais de structure et d\u2019encadrement (4 000 \u00e0 8 000 euros selon taux d\u2019encadrement), le co\u00fbt annuel du poste 1 peut \u00eatre estim\u00e9 entre 43 500 et 50 500 euros HT."));

  content.push(body("Pour le poste 2, le DQE permet de projeter les volumes annuels. Le linge repr\u00e9sente le poste le plus significatif en volume : environ 1 500 pi\u00e8ces de linge courant (draps, taies, serviettes, draps de bain, tapis) et 10 couettes par an, auxquels s\u2019ajoutent les rideaux et voilages (14 pi\u00e8ces diff\u00e9rentes, nettoy\u00e9s 1 \u00e0 2 fois par an). Les prestations ponctuelles de nettoyage et d\u00e9sinfection repr\u00e9sentent un volume modeste mais r\u00e9gulier. Sur la base des prix de march\u00e9 du nettoyage professionnel \u00e0 Paris, le chiffre d\u2019affaires annuel estim\u00e9 du poste 2 se situe entre 3 000 et 8 000 euros HT selon le r\u00e9el usage des chambres."));

  content.push(h2("6.3 Budget Annuel Estim\u00e9 et Strat\u00e9gie Tarifaire"));
  content.push(body("En consolidant poste 1 et poste 2, le chiffre d\u2019affaires annuel estim\u00e9 se situe entre 46 500 et 58 500 euros HT. Sur 4 ans, cela repr\u00e9sente un total de 186 000 \u00e0 234 000 euros HT, ce qui est coh\u00e9rent avec le plafond de 200 000 euros HT (lequel int\u00e8gre un coefficient de prudence sur les quantit\u00e9s du poste 2). La strat\u00e9gie tarifaire optimale consiste \u00e0 calibrer le DPGF au plus juste sur le poste 1 (o\u00f9 les co\u00fbts sont pr\u00e9visibles) et \u00e0 positionner les prix unitaires du BPU de mani\u00e8re comp\u00e9titive sur les articles \u00e0 fort volume (linge courant) tout en margeant les prestations \u00e0 faible probabilit\u00e9 (nettoyage sp\u00e9cifique cour, vitrerie ext\u00e9rieure)."));

  // ── 7. Risques ──
  content.push(h1("7. Analyse des Risques"));

  content.push(new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: allNoBorders,
    rows: [
      new TableRow({ children: [headerCell("Risque", 25), headerCell("Description", 35), headerCell("Impact", 15), headerCell("Probabilit\u00e9", 15), headerCell("Mitigation", 15)] }),
      new TableRow({ children: [
        dataCell("R\u00e9factions cumul\u00e9es", 25, true),
        dataCell("33 NC \u00e0 10 euros HT, sans plafond mensuel, remise \u00e0 z\u00e9ro chaque mois", 35, true),
        dataCell("\u00c9lev\u00e9", 15, true),
        dataCell("Moyenne", 15, true),
        dataCell("Check-list qualit\u00e9 quotidienne, formation agent, supervision r\u00e9guli\u00e8re", 15, true),
      ] }),
      new TableRow({ children: [
        dataCell("D\u00e9passement budget linge", 25),
        dataCell("Volum\u00e9trie r\u00e9elle sup\u00e9rieure aux estimations du DQE", 35),
        dataCell("Mod\u00e9r\u00e9", 15),
        dataCell("Faible", 15),
        dataCell("Suivi mensuel des BdC, r\u00e9vision BPU si n\u00e9cessaire via avenant", 15),
      ] }),
      new TableRow({ children: [
        dataCell("Absence non remplac\u00e9e", 25, true),
        dataCell("Remplacement obligatoire sous 2 jours, p\u00e9nalit\u00e9 50 euros/jour", 35, true),
        dataCell("\u00c9lev\u00e9", 15, true),
        dataCell("Moyenne", 15, true),
        dataCell("R\u00e9serve d\u2019agents form\u00e9s, plan de continuit\u00e9, multi-comp\u00e9tences", 15, true),
      ] }),
      new TableRow({ children: [
        dataCell("Endommagement mobilier ancien", 25),
        dataCell("D\u00e9gradations sur patrimoine class\u00e9 b\u00e2timent de France", 35),
        dataCell("\u00c9lev\u00e9", 15),
        dataCell("Faible", 15),
        dataCell("Formation sp\u00e9cifique, produits adapt\u00e9s, protocole conservatoire", 15),
      ] }),
      new TableRow({ children: [
        dataCell("Non-respect \u00e9colabel", 25, true),
        dataCell("Contr\u00f4les al\u00e9atoires de la CNMSS sur les produits utilis\u00e9s", 35, true),
        dataCell("Mod\u00e9r\u00e9", 15, true),
        dataCell("Faible", 15, true),
        dataCell("Tra\u00e7abilit\u00e9 des produits, stockage d\u00e9di\u00e9 sur site", 15, true),
      ] }),
      new TableRow({ children: [
        dataCell("Habilitation s\u00e9curit\u00e9", 25),
        dataCell("Enqu\u00eate administrative (60 jours) retardant le d\u00e9marrage", 35),
        dataCell("Mod\u00e9r\u00e9", 15),
        dataCell("Moyenne", 15),
        dataCell("Anticiper les demandes d\u2019habilitation d\u00e8s la notification", 15),
      ] }),
    ],
  }));

  // ── 8. Recommandations Strat\u00e9giques ──
  content.push(h1("8. Recommandations Strat\u00e9giques"));

  content.push(h2("8.1 Positionnement Prix"));
  content.push(body("Compte tenu de la pond\u00e9ration \u00e0 60 % du crit\u00e8re prix, l\u2019offre doit \u00eatre particuli\u00e8rement agressive sur le tarif. Le DPGF doit \u00eatre cal\u00e9 sur la base d\u2019un co\u00fbt mati\u00e8re optimis\u00e9 : reprise du personnel sortant aux conditions conventionnelles, approvisionnement consommables via centrales d\u2019achat pour obtenir les meilleurs co\u00fbts unitaires, mutualisation des tourn\u00e9es de livraison de linge avec d\u2019autres sites parisiens. L\u2019objectif est de se positionner dans les 10 % d\u2019offres les moins disantes pour maximiser la note prix. Sur le BPU, les prix unitaires des articles \u00e0 fort volume (linge courant) doivent \u00eatre align\u00e9s sur les co\u00fbts de blanchisserie industrielle, tandis que les prestations \u00e0 faible probabilit\u00e9 d\u2019activation (nettoyage en conservation des garde-corps, d\u00e9sinfection COVID) peuvent supporter une marge plus confortable sans impacter significativement le score."));

  content.push(h2("8.2 Diff\u00e9renciation Technique"));
  content.push(body("Le crit\u00e8re technique \u00e0 30 points offre un espace de diff\u00e9renciation substantiel. Pour maximiser les 10 points de continuit\u00e9 d\u2019activit\u00e9, le m\u00e9moire technique doit pr\u00e9senter un plan de contingence d\u00e9taill\u00e9 couvrant au minimum les sc\u00e9narios suivants : absence maladie (remplacement en 24h via r\u00e9serve d\u2019agents, ligne t\u00e9l\u00e9phonique d\u2019astreinte), gr\u00e8ve des transports (h\u00e9bergement temporaire ou v\u00e9hicule de service, protocole de service minimum), cas de force majeure (mobilisation d\u2019\u00e9quipes mobiles). Le taux d\u2019encadrement doit \u00eatre mis en avant : un encadrant non-\u0153uvrant avec un ratio de supervision adapt\u00e9 (au minimum une visite hebdomadaire sur site) et des comptes-rendus qualit\u00e9 syst\u00e9matiques. Pour les 10 points du processus linge, la d\u00e9marche doit d\u00e9tailler les certifications (ISO 9001, NF Service), les protocoles de d\u00e9sinfection (NF EN 14065 gestion du risque biologique en blanchisserie), et le suivi qualit\u00e9 (contr\u00f4les bact\u00e9riologiques, tra\u00e7abilit\u00e9 des lots)."));

  content.push(h2("8.3 Politique Environnementale"));
  content.push(body("Les 10 points environnementaux doivent \u00eatre trait\u00e9s de mani\u00e8re structur\u00e9e. Le m\u00e9moire doit pr\u00e9senter une d\u00e9marche environnementale formalis\u00e9e : utilisation exclusive de produits \u00e9colabellis\u00e9s (Ecolabel EU, Ecocert), dosage pr\u00e9cis via syst\u00e8mes de dilution automatique pour r\u00e9duire la consommation d\u2019eau et de produits chimiques, mise en place de microfibres lavables pour \u00e9viter les chiffons jetables, sensibilisation \u00e9cologique du personnel, tri s\u00e9lectif renforc\u00e9, et suivi mensuel des consommations (eau, \u00e9nergie, produits) avec des indicateurs d\u2019am\u00e9lioration continue. Si l\u2019entreprise dispose d\u2019une certification ISO 14001 ou d\u2019un label HPE (Haute Qualit\u00e9 Environnementale), cela doit \u00eatre mis en avant d\u00e8s la premi\u00e8re page du m\u00e9moire."));

  content.push(h2("8.4 Clause Sociale et D\u00e9fense Mobilit\u00e9"));
  content.push(body("La fiche de stage et la convention doivent \u00eatre jointes \u00e0 l\u2019offre d\u00e8s le d\u00e9part. Le contenu du stage doit \u00eatre con\u00e7u pour valoriser les comp\u00e9tences du militaire bless\u00e9 : d\u00e9couverte des m\u00e9tiers de la propret\u00e9, gestion d\u2019\u00e9quipe, techniques de nettoyage sp\u00e9cifiques, gestion des stocks de consommables. Cette d\u00e9marche peut \u00eatre doublement valoris\u00e9e : dans le crit\u00e8re environnemental et social, mais aussi dans la continuit\u00e9 d\u2019activit\u00e9 (int\u00e9gration du stagiaire comme potentiel agent de remplacement). La collaboration avec D\u00e9fense Mobilit\u00e9 doit \u00eatre pr\u00e9sent\u00e9e comme un engagement citoyen sinc\u00e8re et non comme une simple contrainte r\u00e9glementaire."));

  // ── 9. Plan d\u2019Action ──
  content.push(h1("9. Plan d\u2019Action pour la R\u00e9ponse"));

  content.push(new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: allNoBorders,
    rows: [
      new TableRow({ children: [headerCell("\u00c9tape", 10), headerCell("Action", 40), headerCell("Responsable", 20), headerCell("D\u00e9lai", 15), headerCell("Statut", 15)] }),
      new TableRow({ children: [dataCell("1", 10, true), dataCell("Visite obligatoire du site et obtention de l\u2019attestation de visite", 40, true), dataCell("Direction technique", 20, true), dataCell("Imm\u00e9diat", 15, true), dataCell("Prioritaire", 15, true)] }),
      new TableRow({ children: [dataCell("2", 10), dataCell("Compl\u00e9ter le DPGF et le BPU avec prix comp\u00e9titifs", 40), dataCell("Direction financi\u00e8re", 20), dataCell("J-15", 15), dataCell("\u00c0 faire", 15)] }),
      new TableRow({ children: [dataCell("3", 10, true), dataCell("R\u00e9diger le m\u00e9moire technique selon le cadre impos\u00e9", 40, true), dataCell("Responsable m\u00e9thode", 20, true), dataCell("J-20", 15, true), dataCell("\u00c0 faire", 15, true)] }),
      new TableRow({ children: [dataCell("4", 10), dataCell("Pr\u00e9parer la fiche de stage et convention D\u00e9fense Mobilit\u00e9", 40), dataCell("DRH", 20), dataCell("J-15", 15), dataCell("\u00c0 faire", 15)] }),
      new TableRow({ children: [dataCell("5", 10, true), dataCell("Remplir l\u2019attestation de non-implication (Russie) et le DUME", 40, true), dataCell("Direction juridique", 20, true), dataCell("J-10", 15, true), dataCell("\u00c0 faire", 15, true)] }),
      new TableRow({ children: [dataCell("6", 10), dataCell("Signer l\u2019acte d\u2019engagement et assembler le dossier", 40), dataCell("Direction g\u00e9n\u00e9rale", 20), dataCell("J-3", 15), dataCell("\u00c0 faire", 15)] }),
      new TableRow({ children: [dataCell("7", 10, true), dataCell("Transmettre l\u2019offre sur la PLACE avant le 03/06/2026", 40, true), dataCell("Direction g\u00e9n\u00e9rale", 20, true), dataCell("03/06/2026", 15, true), dataCell("Critique", 15, true)] }),
    ],
  }));

  content.push(body("La premi\u00e8re action prioritaire est la visite obligatoire du site, condition d\u00e9clar\u00e9e dans le RC. L\u2019attestation de visite sign\u00e9e est un pi\u00e8ce obligatoire du dossier. Le m\u00e9moire technique doit \u00eatre imp\u00e9rativement structur\u00e9 selon le cadre impos\u00e9 (annexe 5 du CCTP), en r\u00e9pondant \u00e0 chaque sous-crit\u00e8re point par point. L\u2019acte d\u2019engagement (AE) doit \u00eatre rempli int\u00e9gralement avec les prix du DPGF et du BPU, sign\u00e9 et paraph\u00e9 conform\u00e9ment aux exigences du RC."));

  return content;
}

// ── ASSEMBLE DOCUMENT ──
async function main() {
  const doc = new Document({
    styles: {
      default: {
        document: {
          run: { font: { name: "Calibri" }, size: 24, color: "000000" },
          paragraph: { spacing: { line: 312 } },
        },
      },
      heading1: {
        run: { font: { name: "Times New Roman" }, size: 32, bold: true, color: "0B1C2C" },
        paragraph: { spacing: { before: 400, after: 200 } },
      },
      heading2: {
        run: { font: { name: "Times New Roman" }, size: 28, bold: true, color: "0B1C2C" },
        paragraph: { spacing: { before: 300, after: 150 } },
      },
      heading3: {
        run: { font: { name: "Times New Roman" }, size: 24, bold: true, color: "2A4A5A" },
        paragraph: { spacing: { before: 200, after: 100 } },
      },
    },
    sections: [
      // Cover section
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 0, bottom: 0, left: 0, right: 0 },
          },
        },
        children: buildCover(),
      },
      // TOC section
      {
        properties: {
          type: SectionType.NEXT_PAGE,
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1440, bottom: 1440, left: 1701, right: 1417 },
            pageNumbers: { start: 1, formatType: NumberFormat.UPPER_ROMAN },
          },
        },
        footers: {
          default: new Footer({
            children: [new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ children: ["PAGE \\* ROMAN \\* MERGEFORMAT"], size: 18, color: "808080", font: { name: "Calibri" } })],
            })],
          }),
        },
        children: [
          new Paragraph({
            spacing: { after: 300 },
            children: [new TextRun({ text: "Table des Mati\u00e8res", size: 36, bold: true, color: "0B1C2C", font: { name: "Times New Roman" } })],
          }),
          new TableOfContents("Table des Mati\u00e8res", {
            hyperlink: true,
            headingStyleRange: "1-3",
          }),
          new Paragraph({
            spacing: { before: 200 },
            children: [new TextRun({ text: "Note : Faites un clic droit sur la table des mati\u00e8res et s\u00e9lectionnez \u00ab Mettre \u00e0 jour les champs \u00bb pour actualiser les num\u00e9ros de page.", size: 18, italics: true, color: "808080", font: { name: "Calibri" } })],
          }),
          new Paragraph({ children: [new PageBreak()] }),
        ],
      },
      // Body section
      {
        properties: {
          type: SectionType.NEXT_PAGE,
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1440, bottom: 1440, left: 1701, right: 1417 },
            pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL },
          },
        },
        headers: {
          default: new Header({
            children: [new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [new TextRun({ text: "Analyse March\u00e9 26011 \u2014 CNMSS Paris", size: 18, color: "808080", font: { name: "Calibri" } })],
            })],
          }),
        },
        footers: {
          default: new Footer({
            children: [new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ children: ["PAGE \\* arabic \\* MERGEFORMAT"], size: 18, color: "808080", font: { name: "Calibri" } })],
            })],
          }),
        },
        children: buildBody(),
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync("/home/z/my-project/download/Analyse_Marche_26011_CNMSS_Paris.docx", buffer);
  console.log("Document generated: /home/z/my-project/download/Analyse_Marche_26011_CNMSS_Paris.docx");
}

main().catch(console.error);
