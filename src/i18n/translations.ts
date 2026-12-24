import { Currency, Language } from '../types/map';

const RSD_PER_EUR = 117.2;

export function formatPrice(priceRsd: number, currency: Currency): string {
  if (currency === 'EUR') {
    const eur = Math.round(priceRsd / RSD_PER_EUR);
    return `€${eur}`;
  }
  return `${Math.round(priceRsd).toLocaleString('sr-RS')} RSD`;
}

export interface Dictionary {
  brandTagline: string;
  navStudio: string;
  navCollection: string;
  navProcess: string;
  navOrder: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaPrimary: string;
  heroCtaSecondary: string;
  heroStats: {
    wood: string;
    export: string;
    madeIn: string;
  };
  studioEyebrow: string;
  studioTitle: string;
  studioDesc: string;
  step1Title: string;
  step2Title: string;
  step3Title: string;
  searchPlaceholder: string;
  searchButton: string;
  searching: string;
  presetsLabel: string;
  areaLabel: string;
  generateBtn: string;
  generatingTerrain: string;
  generatingCity: string;
  modeLabel: string;
  modeTerrain: string;
  modeTerrainDesc: string;
  modeCity: string;
  modeCityDesc: string;
  frameSizeLabel: string;
  woodFinishLabel: string;
  reliefMaterialLabel: string;
  engravingLabel: string;
  plaqueTitlePlaceholder: string;
  plaqueSubtitlePlaceholder: string;
  makerSettingsToggle: string;
  baseThickness: string;
  maxReliefHeight: string;
  exaggeration: string;
  smoothing: string;
  meshResolution: string;
  contourLayers: string;
  buildingHeight: string;
  showFrame: string;
  wireframe: string;
  previewHint: string;
  sourceLiveDem: string;
  sourceLiveOsm: string;
  sourceFallback: string;
  fallbackNotice: string;
  exportSectionTitle: string;
  exportSectionDesc: string;
  exportStlTitle: string;
  exportStlDesc: string;
  exportHeightmapTitle: string;
  exportHeightmapDesc: string;
  exportSvgTitle: string;
  exportSvgDesc: string;
  exportSpecTitle: string;
  exportSpecDesc: string;
  downloadBtn: string;
  exporting: string;
  addToOrder: string;
  addedToOrder: string;
  totalPrice: string;
  fabricationNotesTitle: string;
  fabricationNotes: string[];
  statsTriangles: string;
  statsPrintSize: string;
  statsElevation: string;
  statsCityObjects: string;
  collectionEyebrow: string;
  collectionTitle: string;
  collectionSubtitle: string;
  comingSoon: string;
  activeNow: string;
  processEyebrow: string;
  processTitle: string;
  processSteps: Array<{ title: string; desc: string }>;
  drawerTitle: string;
  drawerEmpty: string;
  drawerRemove: string;
  drawerTotal: string;
  drawerCopyOrder: string;
  drawerCopied: string;
  drawerDownloadAllSpec: string;
  footerRights: string;
  footerNote: string;
  cityTooLargeHint: string;
  layersLabel: string;
  layerElevation: string;
  layerWater: string;
  layerGreenery: string;
  layerRoads: string;
  layerBuildings: string;
  waterCutoutLabel: string;
  waterCutoutHint: string;
  colorStyleLabel: string;
  colorStyleNatural: string;
  colorStyleMaterial: string;
  naturalColorsToggle: string;
  generatingUnified: string;
}

export const translations: Record<Language, Dictionary> = {
  sr: {
    brandTagline: 'Drvo · 3D Štampa · CNC · Srbija',
    navStudio: '3D Map Studio',
    navCollection: 'Kolekcija',
    navProcess: 'Kako nastaje',
    navOrder: 'Porudžbina',
    heroBadge: 'Ručna izrada u Srbiji · 3D štampa + masivno drvo',
    heroTitle: 'Tvoje omiljeno mesto na mapi, pretvoreno u 3D reljef u drvenom ramu.',
    heroSubtitle:
      'Izaberi bilo koju planinu, reku, grad ili kraj na mapi. Naš studio odmah pravi 3D model sa realnim visinama ili zgradama i izvozi fajlove spremne za 3D štampač ili CNC mašinu.',
    heroCtaPrimary: 'Otvori 3D Map Studio',
    heroCtaSecondary: 'Pogledaj celu radionicu',
    heroStats: {
      wood: 'Masivni hrast, orah i jasen',
      export: 'STL · 16-bit PNG · Slojeviti SVG',
      madeIn: 'žmi_radionica · Srbija',
    },
    studioEyebrow: 'Interaktivni konfigurator & CAM/3D izvoz',
    studioTitle: 'Napravi svoju 3D mapu',
    studioDesc:
      'Pomeri i zumiraj mapu da izabereš kadar, podesi drveni ram i materijal, a zatim preuzmi produkcione fajlove za štampu ili CNC obradu.',
    step1Title: '1. Izaberi oblast na mapi',
    step2Title: '2. 3D pregled u drvenom ramu',
    step3Title: '3. Podesi ram, materijal i izvoz',
    searchPlaceholder: 'Pretraži mesto (npr. Beograd, Tara, Zlatibor, Novi Sad...)',
    searchButton: 'Nađi',
    searching: 'Tražim...',
    presetsLabel: 'Brzi izbor:',
    areaLabel: 'Izabrana oblast',
    generateBtn: 'Generiši 3D model iz ove oblasti',
    generatingTerrain: 'Učitavam reljefne podatke (DEM)...',
    generatingCity: 'Učitavam ulice i zgrade (OpenStreetMap)...',
    modeLabel: 'Tip mape',
    modeTerrain: 'Reljef / Topografija',
    modeTerrainDesc: 'Planine, doline, reke i obale (realni DEM podaci)',
    modeCity: 'Gradska mapa',
    modeCityDesc: 'Ulice, reke, parkovi i 3D zgrade (OpenStreetMap)',
    frameSizeLabel: 'Dimenzija drvenog rama',
    woodFinishLabel: 'Vrsta drveta',
    reliefMaterialLabel: 'Materijal mape (3D štampa / CNC)',
    engravingLabel: 'Gravura na ramu / pločici',
    plaqueTitlePlaceholder: 'Naziv (npr. PLANINA TARA)',
    plaqueSubtitlePlaceholder: 'Podnaslov ili koordinate',
    makerSettingsToggle: 'Parametri za 3D štampu & CNC (Radionica)',
    baseThickness: 'Debljina osnove (mm)',
    maxReliefHeight: 'Maks. visina reljefa (mm)',
    exaggeration: 'Vertikalno naglašavanje',
    smoothing: 'Glađenje reljefa',
    meshResolution: 'Rezolucija mreže (tačke)',
    contourLayers: 'Broj CNC/laser slojeva (SVG)',
    buildingHeight: 'Skala visine zgrada',
    showFrame: 'Prikaži drveni ram',
    wireframe: 'Mreža (Wireframe)',
    previewHint: 'Prevuci za rotaciju · Skrol za zum · Desni klik za pomeranje',
    sourceLiveDem: 'Realni DEM reljef (AWS Terrarium)',
    sourceLiveOsm: 'Realni podaci grada (OpenStreetMap)',
    sourceFallback: 'Demo reljef (offline/ograničen API)',
    fallbackNotice:
      'Spoljni servis trenutno nije odgovorio — prikazan je proceduralni pregled. Klikni ponovo „Generiši” za ponovni pokušaj.',
    exportSectionTitle: 'Produkcija: fajlovi za 3D štampač i CNC',
    exportSectionDesc:
      'Svi fajlovi su skalirani u tačnim milimetrima kako bi mapa savršeno legla u izabrani drveni ram.',
    exportStlTitle: 'Binarni STL (3D štampa & 3D CNC)',
    exportStlDesc: 'Zatvoreno (watertight) telo u mm — spremno za Bambu Studio, PrusaSlicer, Cura ili Aspire.',
    exportHeightmapTitle: '16-bit PNG Heightmap (CNC reljef)',
    exportHeightmapDesc: 'Glatka 16-bitna mapa visine bez stepenica — za Vectric Aspire, VCarve, Carveco ili Fusion 360.',
    exportSvgTitle: 'Slojeviti SVG (2.5D CNC & Laser)',
    exportSvgDesc: 'Izohipse ili gradski slojevi u mm — za sečenje špera, graviranje i slojevite drvene mape.',
    exportSpecTitle: 'Radni nalog (JSON specifikacija)',
    exportSpecDesc: 'Sve mere rama, koordinate, materijal i podešavanja za proizvodnju u radionici.',
    downloadBtn: 'Preuzmi',
    exporting: 'Generišem...',
    addToOrder: 'Dodaj u porudžbinu',
    addedToOrder: 'Dodato u porudžbinu!',
    totalPrice: 'Okvirna cena gotovog rada',
    fabricationNotesTitle: 'Preporuka za izradu u radionici',
    fabricationNotes: [
      '3D štampa: 0.12–0.16 mm sloj, 15% gyroid ispuna, 3 perimetra, mat PLA za fin reljef.',
      'CNC drvo: grubo glodanje 6 mm ravnim glodalom, fino završno 1.5–2 mm kuglastim (ball-nose) uz 8–10% stepover.',
      'Drveni ram: falc (rabbet) dubine 6–8 mm sa tolerancijom +0.5 mm oko mape za lako uklapanje.',
    ],
    statsTriangles: 'Trouglovi (STL)',
    statsPrintSize: 'Dimenzija umetka',
    statsElevation: 'Nadmorska visina',
    statsCityObjects: 'Zgrade / Ulice',
    collectionEyebrow: 'Šta sve pravimo u žmi_radionica',
    collectionTitle: 'Jedna radionica, četiri priče od drveta i 3D štampe',
    collectionSubtitle:
      'Krenuli smo od 3D mapa u drvenim ramovima, a uskoro dodajemo i konfiguratore za igračke, 3D štampu po meri i dečiji nameštaj.',
    comingSoon: 'Uskoro u prodavnici',
    activeNow: 'Aktivno sada',
    processEyebrow: 'Od koordinate do zida',
    processTitle: 'Kako nastaje jedna žmi_radionica 3D mapa',
    processSteps: [
      {
        title: '1. Izbor vaše priče',
        desc: 'Kupac na mapi odabere grad u kom je rođen, planinu na koju voli da ide ili omiljenu obalu, zajedno sa posvetom.',
      },
      {
        title: '2. Automatska 3D / CNC priprema',
        desc: 'Sistem pretvara geografske podatke u tačan STL model, 16-bitnu mapu visine za CNC i slojeviti SVG za laser.',
      },
      {
        title: '3. Štampa ili CNC rezbarenje',
        desc: 'Mapa se štampa u mat filamentu visoke rezolucije ili se precizno rezbari na CNC mašini u bukvi, orahu ili šperu.',
      },
      {
        title: '4. Ručno urađen drveni ram',
        desc: 'Svaku mapu ugrađujemo u ram od sušenog masivnog drveta, zaštićen prirodnim uljem i spreman za kačenje.',
      },
    ],
    drawerTitle: 'Tvoja porudžbina — žmi_radionica',
    drawerEmpty: 'Još nisi dodao nijednu 3D mapu. Konfiguriši oblast u studiju i klikni „Dodaj u porudžbinu”.',
    drawerRemove: 'Ukloni',
    drawerTotal: 'Ukupno',
    drawerCopyOrder: 'Kopiraj rezime porudžbine',
    drawerCopied: 'Kopirano! Spreman za slanje',
    drawerDownloadAllSpec: 'Preuzmi JSON porudžbine',
    footerRights: '© 2026 žmi_radionica · Sva prava zadržana',
    footerNote: 'Napravljeno za 3D štampu, CNC radionicu i ručnu obradu drveta u Srbiji.',
    cityTooLargeHint:
      'Savet: Za gradsku mapu sa zgradama, zumiraj bliže (širina oblasti ispod ~4 km) za najbolje detalje.',
    layersLabel: 'Slojevi mape (kombinuj reljef + grad)',
    layerElevation: 'Reljef / Visine',
    layerWater: 'Voda i reke',
    layerGreenery: 'Zelenilo',
    layerRoads: 'Ulice i putevi',
    layerBuildings: '3D Zgrade (≤ 4 km)',
    waterCutoutLabel: 'Izrez za vodu (otvor do dna za sjajni sloj)',
    waterCutoutHint:
      'Proseca reke i jezera potpuno kroz reljef (Z = 0) kako bi se ispod ubacio sjajni akril, folija ili epoksi sloj.',
    colorStyleLabel: 'Prikaz boja u 3D pregledu',
    colorStyleNatural: 'Prirodne boje',
    colorStyleMaterial: 'Jedan materijal',
    naturalColorsToggle: 'Prirodne boje',
    generatingUnified: 'Učitavam reljef i OpenStreetMap slojeve...',
  },
  en: {
    brandTagline: 'Wood · 3D Print · CNC · Serbia',
    navStudio: '3D Map Studio',
    navCollection: 'Workshop',
    navProcess: 'How It’s Made',
    navOrder: 'Order',
    heroBadge: 'Handcrafted in Serbia · 3D Print & CNC + Solid Wood',
    heroTitle: 'Turn any place on Earth into a framed 3D relief map.',
    heroSubtitle:
      'Pick any mountain, river, coastline, or city block on the map. Our studio generates a real elevation or 3D building model and exports print-ready STL, 16-bit CNC heightmaps, and layered SVGs.',
    heroCtaPrimary: 'Launch 3D Map Studio',
    heroCtaSecondary: 'Explore the Workshop',
    heroStats: {
      wood: 'Solid Oak, Walnut & Ash',
      export: 'STL · 16-bit PNG · Layered SVG',
      madeIn: 'žmi_radionica · Serbia',
    },
    studioEyebrow: 'Interactive Configurator & CAM/3D Export',
    studioTitle: 'Design Your Custom 3D Map',
    studioDesc:
      'Pan and zoom to frame your exact location, choose your wooden frame and material, and export production-ready files for 3D printing or CNC.',
    step1Title: '1. Select Area on Map',
    step2Title: '2. Live 3D Framed Preview',
    step3Title: '3. Frame, Material & Fabrication',
    searchPlaceholder: 'Search any place (e.g. Belgrade, Tara, Alps, Paris...)',
    searchButton: 'Find',
    searching: 'Searching...',
    presetsLabel: 'Quick picks:',
    areaLabel: 'Selected footprint',
    generateBtn: 'Generate 3D Model from Selection',
    generatingTerrain: 'Fetching elevation tiles (DEM)...',
    generatingCity: 'Fetching streets & buildings (OpenStreetMap)...',
    modeLabel: 'Map Mode',
    modeTerrain: 'Terrain / Topographic',
    modeTerrainDesc: 'Mountains, valleys, rivers & coasts (real DEM elevation)',
    modeCity: 'City Map',
    modeCityDesc: 'Streets, water, parks & 3D buildings (OpenStreetMap)',
    frameSizeLabel: 'Wooden Frame Size',
    woodFinishLabel: 'Wood Species',
    reliefMaterialLabel: 'Map Material (3D Print / CNC)',
    engravingLabel: 'Frame Plaque Engraving',
    plaqueTitlePlaceholder: 'Title (e.g. TARA MOUNTAIN)',
    plaqueSubtitlePlaceholder: 'Subtitle or coordinates',
    makerSettingsToggle: '3D Print & CNC Parameters (Maker Controls)',
    baseThickness: 'Base Plate Thickness (mm)',
    maxReliefHeight: 'Max Relief Height (mm)',
    exaggeration: 'Vertical Exaggeration',
    smoothing: 'Terrain Smoothing',
    meshResolution: 'Mesh Resolution (grid)',
    contourLayers: 'CNC / Laser Contour Layers (SVG)',
    buildingHeight: 'Building Height Scale',
    showFrame: 'Show Wood Frame',
    wireframe: 'Wireframe',
    previewHint: 'Drag to orbit · Scroll to zoom · Right-drag to pan',
    sourceLiveDem: 'Live DEM Terrain (AWS Terrarium)',
    sourceLiveOsm: 'Live City Geometry (OpenStreetMap)',
    sourceFallback: 'Demo Geometry (offline/API rate-limited)',
    fallbackNotice:
      'External map data service did not respond — showing procedural preview. Click Generate again to retry live fetch.',
    exportSectionTitle: 'Production Exports: 3D Printer & CNC',
    exportSectionDesc:
      'All exports are scaled in exact physical millimeters to drop straight into the chosen wooden frame rabbet.',
    exportStlTitle: 'Binary STL (3D Print & 3D CNC)',
    exportStlDesc: 'Watertight manifold solid in mm — ready for Bambu Studio, PrusaSlicer, Cura, or Vectric Aspire.',
    exportHeightmapTitle: '16-bit PNG Heightmap (CNC Relief)',
    exportHeightmapDesc: 'Smooth 65,535-level grayscale heightmap — no stair-stepping in Aspire, VCarve, Carveco, or Fusion 360.',
    exportSvgTitle: 'Layered SVG (2.5D CNC & Laser)',
    exportSvgDesc: 'True-scale millimeter contour slices or separated city layers for plywood/acrylic laser & router cutting.',
    exportSpecTitle: 'Workshop Job Sheet (JSON)',
    exportSpecDesc: 'Exact frame cut dimensions, geo-bounds, engraving text, and slicer/CNC settings for fulfillment.',
    downloadBtn: 'Download',
    exporting: 'Exporting...',
    addToOrder: 'Add to Order',
    addedToOrder: 'Added to Order!',
    totalPrice: 'Estimated Finished Piece',
    fabricationNotesTitle: 'Workshop Fabrication Guidelines',
    fabricationNotes: [
      '3D Print: 0.12–0.16 mm layer height, 15% gyroid infill, 3 walls, matte PLA for crisp shadow relief.',
      'CNC Wood: 6 mm flat endmill roughing pass, 1.5–2 mm tapered ball-nose finishing at 8–10% stepover.',
      'Wood Frame: Mill a 6–8 mm rabbet with +0.5 mm clearance around the insert dimensions for clean fitment.',
    ],
    statsTriangles: 'Triangles (STL)',
    statsPrintSize: 'Insert Footprint',
    statsElevation: 'Elevation Range',
    statsCityObjects: 'Buildings / Roads',
    collectionEyebrow: 'Inside žmi_radionica',
    collectionTitle: 'One Workshop, Four Craft Lines',
    collectionSubtitle:
      'We’re launching with custom framed 3D maps first, expanding next into wooden toys, bespoke 3D prints, and Montessori-inspired kids furniture.',
    comingSoon: 'Coming Soon',
    activeNow: 'Live Now',
    processEyebrow: 'From Coordinate to Wall',
    processTitle: 'How Every žmi_radionica Map Is Crafted',
    processSteps: [
      {
        title: '1. Pick Your Meaning',
        desc: 'Choose a hometown, favorite hike, mountain range, or coastline and personalize the wooden frame plaque.',
      },
      {
        title: '2. Instant 3D & CAM Prep',
        desc: 'Geographic elevation and OpenStreetMap vectors become watertight STLs, 16-bit CNC heightmaps, and layered SVGs.',
      },
      {
        title: '3. Precision 3D Print or CNC',
        desc: 'We print high-resolution matte topographic reliefs or CNC-carve solid beech, walnut, and birch layers.',
      },
      {
        title: '4. Hand-Finished Wood Frame',
        desc: 'Each piece is fitted into a mitered solid-wood frame hand-rubbed with natural hardwax oil.',
      },
    ],
    drawerTitle: 'Your Order — žmi_radionica',
    drawerEmpty: 'Your order list is empty. Configure a custom 3D map in the studio and click “Add to Order”.',
    drawerRemove: 'Remove',
    drawerTotal: 'Total',
    drawerCopyOrder: 'Copy Order Summary',
    drawerCopied: 'Copied! Ready to send',
    drawerDownloadAllSpec: 'Download Order JSON',
    footerRights: '© 2026 žmi_radionica · All rights reserved',
    footerNote: 'Crafted for 3D printing, CNC carving, and woodworking in Serbia.',
    cityTooLargeHint:
      'Tip: For crisp 3D buildings in City mode, zoom in closer (selection width under ~4 km).',
    layersLabel: 'Map Layers (combine terrain + city)',
    layerElevation: 'Elevation Relief',
    layerWater: 'Water & Rivers',
    layerGreenery: 'Greenery',
    layerRoads: 'Roads',
    layerBuildings: '3D Buildings (≤ 4 km)',
    waterCutoutLabel: 'Water Cutout (through-hole for glossy layer)',
    waterCutoutHint:
      'Cuts rivers and lakes completely through to Z = 0 so you can place a glossy acrylic, foil, or resin layer beneath.',
    colorStyleLabel: '3D Preview Coloring',
    colorStyleNatural: 'Natural Colors',
    colorStyleMaterial: 'Single Material',
    naturalColorsToggle: 'Natural Colors',
    generatingUnified: 'Fetching terrain & OpenStreetMap layers...',
  },
};
