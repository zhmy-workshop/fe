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
  authSignIn: string;
  authRegister: string;
  authSignOut: string;
  authAccount: string;
  authModalTitleLogin: string;
  authModalTitleRegister: string;
  authTabLogin: string;
  authTabRegister: string;
  authNameLabel: string;
  authNamePlaceholder: string;
  authEmailLabel: string;
  authEmailPlaceholder: string;
  authPasswordLabel: string;
  authPasswordHint: string;
  authSubmitLogin: string;
  authSubmitRegister: string;
  authSubmitting: string;
  authSwitchToRegister: string;
  authSwitchToLogin: string;
  authErrInvalid: string;
  authErrExists: string;
  authErrRateLimit: string;
  authErrGeneric: string;
  authErrNetwork: string;
  guestGateBadge: string;
  guestGateTitle: string;
  guestGateDesc: string;
  guestGateCtaRegister: string;
  guestGateCtaLogin: string;
  guestShowcaseTitle: string;
  guestPerks: string[];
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
  buildingHeight: string;
  showFrame: string;
  wireframe: string;
  previewHint: string;
  previewEmptyTitle: string;
  previewEmptyDesc: string;
  previewLoading: string;
  previewErrRateLimit: string;
  previewErrSession: string;
  previewErrGeneric: string;
  sourceLiveDem: string;
  sourceLiveOsm: string;
  sourceFallback: string;
  fallbackNotice: string;
  orderBarTitle: string;
  orderBarDesc: string;
  addToOrder: string;
  addedToOrder: string;
  totalPrice: string;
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
    authSignIn: 'Prijavi se',
    authRegister: 'Registruj se',
    authSignOut: 'Odjavi se',
    authAccount: 'Nalog',
    authModalTitleLogin: 'Prijavi se u 3D Map Studio',
    authModalTitleRegister: 'Napravi besplatan nalog',
    authTabLogin: 'Prijava',
    authTabRegister: 'Registracija',
    authNameLabel: 'Ime i prezime',
    authNamePlaceholder: 'npr. Marko Petrović',
    authEmailLabel: 'Email adresa',
    authEmailPlaceholder: 'ti@primer.rs',
    authPasswordLabel: 'Lozinka',
    authPasswordHint: 'Najmanje 8 karaktera.',
    authSubmitLogin: 'Prijavi se',
    authSubmitRegister: 'Kreiraj nalog i otključaj studio',
    authSubmitting: 'Sačekaj...',
    authSwitchToRegister: 'Nemaš nalog? Registruj se besplatno',
    authSwitchToLogin: 'Već imaš nalog? Prijavi se',
    authErrInvalid: 'Pogrešan email ili lozinka.',
    authErrExists: 'Nalog sa ovom email adresom već postoji.',
    authErrRateLimit: 'Previše pokušaja. Pokušaj ponovo za minut.',
    authErrGeneric: 'Došlo je do greške. Pokušaj ponovo.',
    authErrNetwork: 'Nije moguće povezivanje sa serverom. Proveri da li je API pokrenut.',
    guestGateBadge: 'Samo za registrovane korisnike · Besplatan nalog',
    guestGateTitle: 'Otključaj interaktivni 3D Map Studio',
    guestGateDesc:
      'Gosti mogu da pogledaju naše izdvojene radove. Za biranje sopstvene lokacije, rotiranje 3D pregleda i prilagođavanje slojeva potreban je besplatan nalog.',
    guestGateCtaRegister: 'Registruj se besplatno',
    guestGateCtaLogin: 'Već imam nalog — Prijavi se',
    guestShowcaseTitle: 'Izdvojeni radovi iz radionice',
    guestPerks: [
      'Interaktivni 3D pregled bilo koje lokacije na svetu',
      'Kombinovanje reljefa, reka, zelenila, ulica i zgrada',
      'Prilagođavanje rama, drveta, posvete i izreza za vodu',
    ],
    heroBadge: 'Ručna izrada u Srbiji · 3D štampa + masivno drvo',
    heroTitle: 'Tvoje omiljeno mesto na mapi, pretvoreno u 3D reljef u drvenom ramu.',
    heroSubtitle:
      'Izaberi bilo koju planinu, reku, grad ili kraj na mapi. Pogledaj 3D pregled u drvenom ramu, a naša radionica ručno izrađuje finalni reljef od PLA materijala ili masivnog drveta.',
    heroCtaPrimary: 'Otvori 3D Map Studio',
    heroCtaSecondary: 'Pogledaj celu radionicu',
    heroStats: {
      wood: 'Masivni hrast, orah i jasen',
      export: 'Zaštićena izrada u radionici',
      madeIn: 'žmi_radionica · Srbija',
    },
    studioEyebrow: 'Interaktivni konfigurator u drvenom ramu',
    studioTitle: 'Napravi svoju 3D mapu',
    studioDesc:
      'Pomeri i zumiraj mapu da izabereš kadar, podesi drveni ram, materijal i posvetu, pa dodaj gotov rad u porudžbinu.',
    step1Title: '1. Izaberi oblast na mapi',
    step2Title: '2. 3D pregled u drvenom ramu',
    step3Title: '3. Podesi ram i materijal',
    searchPlaceholder: 'Pretraži mesto (npr. Beograd, Tara, Zlatibor, Novi Sad...)',
    searchButton: 'Nađi',
    searching: 'Tražim...',
    presetsLabel: 'Brzi izbor:',
    areaLabel: 'Izabrana oblast',
    generateBtn: 'Generiši 3D pregled ove oblasti',
    generatingTerrain: 'Učitavam reljefne podatke...',
    generatingCity: 'Učitavam ulice i zgrade...',
    modeLabel: 'Tip mape',
    modeTerrain: 'Reljef / Topografija',
    modeTerrainDesc: 'Planine, doline, reke i obale',
    modeCity: 'Gradska mapa',
    modeCityDesc: 'Ulice, reke, parkovi i 3D zgrade',
    frameSizeLabel: 'Dimenzija drvenog rama',
    woodFinishLabel: 'Vrsta drveta',
    reliefMaterialLabel: 'Materijal mape (3D štampa / CNC)',
    engravingLabel: 'Gravura na ramu / pločici',
    plaqueTitlePlaceholder: 'Naziv (npr. PLANINA TARA)',
    plaqueSubtitlePlaceholder: 'Podnaslov ili koordinate',
    makerSettingsToggle: 'Dodatno podešavanje reljefa',
    baseThickness: 'Debljina osnove (mm)',
    maxReliefHeight: 'Maks. visina reljefa (mm)',
    exaggeration: 'Vertikalno naglašavanje',
    smoothing: 'Glađenje reljefa',
    buildingHeight: 'Skala visine zgrada',
    showFrame: 'Prikaži drveni ram',
    wireframe: 'Mreža (Wireframe)',
    previewHint: 'Prevuci za rotaciju · Skrol za zum · Desni klik za pomeranje',
    previewEmptyTitle: 'Spreman za tvoj 3D pregled',
    previewEmptyDesc: 'Izaberi oblast i klikni „Generiši” da učitaš zaštićeni 3D pregled.',
    previewLoading: 'Generišem zaštićeni 3D pregled na serveru...',
    previewErrRateLimit: 'Dostignut je limit pregleda po minutu. Sačekaj trenutak pa pokušaj ponovo.',
    previewErrSession: 'Sesija je istekla. Prijavi se ponovo da nastaviš prilagođavanje.',
    previewErrGeneric: 'Nije uspelo učitavanje 3D pregleda. Pokušaj ponovo.',
    sourceLiveDem: 'Realni reljef (server)',
    sourceLiveOsm: 'Realni podaci grada (server)',
    sourceFallback: 'Demo pregled',
    fallbackNotice:
      'Spoljni servis trenutno nije odgovorio — prikazan je proceduralni pregled. Klikni ponovo „Generiši” za ponovni pokušaj.',
    orderBarTitle: 'Tvoja konfiguracija je spremna',
    orderBarDesc:
      'Produkcionu pripremu (3D štampa / CNC) radimo isključivo u našoj radionici nakon potvrde porudžbine.',
    addToOrder: 'Dodaj u porudžbinu',
    addedToOrder: 'Dodato u porudžbinu!',
    totalPrice: 'Okvirna cena gotovog rada',
    statsTriangles: 'Trouglovi (pregled)',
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
        title: '2. Zaštićena priprema u radionici',
        desc: 'Naš server priprema tačne produkcione fajlove samo za potvrđene porudžbine i našu radionicu.',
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
      'Proseca reke i jezera potpuno kroz reljef kako bi se ispod ubacio sjajni akril, folija ili epoksi sloj.',
    colorStyleLabel: 'Prikaz boja u 3D pregledu',
    colorStyleNatural: 'Prirodne boje',
    colorStyleMaterial: 'Jedan materijal',
    naturalColorsToggle: 'Prirodne boje',
    generatingUnified: 'Generišem reljef i gradske slojeve...',
  },
  en: {
    brandTagline: 'Wood · 3D Print · CNC · Serbia',
    navStudio: '3D Map Studio',
    navCollection: 'Workshop',
    navProcess: 'How It’s Made',
    navOrder: 'Order',
    authSignIn: 'Sign In',
    authRegister: 'Register',
    authSignOut: 'Sign Out',
    authAccount: 'Account',
    authModalTitleLogin: 'Sign in to 3D Map Studio',
    authModalTitleRegister: 'Create your free account',
    authTabLogin: 'Sign In',
    authTabRegister: 'Register',
    authNameLabel: 'Full name',
    authNamePlaceholder: 'e.g. Marko Petrović',
    authEmailLabel: 'Email address',
    authEmailPlaceholder: 'you@example.com',
    authPasswordLabel: 'Password',
    authPasswordHint: 'At least 8 characters.',
    authSubmitLogin: 'Sign In',
    authSubmitRegister: 'Create Account & Unlock Studio',
    authSubmitting: 'Please wait...',
    authSwitchToRegister: 'New here? Create a free account',
    authSwitchToLogin: 'Already have an account? Sign in',
    authErrInvalid: 'Incorrect email or password.',
    authErrExists: 'An account with this email already exists.',
    authErrRateLimit: 'Too many attempts. Please try again in a minute.',
    authErrGeneric: 'Something went wrong. Please try again.',
    authErrNetwork: 'Could not reach the backend server. Make sure the API is running.',
    guestGateBadge: 'Registered Members Only · Free Account',
    guestGateTitle: 'Unlock the Interactive 3D Map Studio',
    guestGateDesc:
      'Guests can browse our curated workshop showcases. Create a free account to pick any location on Earth, orbit live 3D previews, and customize layers and frames.',
    guestGateCtaRegister: 'Create Free Account',
    guestGateCtaLogin: 'I Have an Account — Sign In',
    guestShowcaseTitle: 'Curated Workshop Showcases',
    guestPerks: [
      'Interactive 3D previews of any location on Earth',
      'Combine terrain elevation, rivers, parks, roads & buildings',
      'Customize solid wood frames, finishes, engraving & glossy water cutouts',
    ],
    heroBadge: 'Handcrafted in Serbia · 3D Print & CNC + Solid Wood',
    heroTitle: 'Turn any place on Earth into a framed 3D relief map.',
    heroSubtitle:
      'Pick any mountain, river, coastline, or city block. Preview your piece inside a solid wood frame while our workshop handles precision 3D printing and CNC carving.',
    heroCtaPrimary: 'Launch 3D Map Studio',
    heroCtaSecondary: 'Explore the Workshop',
    heroStats: {
      wood: 'Solid Oak, Walnut & Ash',
      export: 'Protected Workshop Fabrication',
      madeIn: 'žmi_radionica · Serbia',
    },
    studioEyebrow: 'Interactive Configurator in Solid Wood Frame',
    studioTitle: 'Design Your Custom 3D Map',
    studioDesc:
      'Pan and zoom to frame your exact location, choose your wooden frame and material, and add your finished piece to your order.',
    step1Title: '1. Select Area on Map',
    step2Title: '2. Live 3D Framed Preview',
    step3Title: '3. Frame & Material',
    searchPlaceholder: 'Search any place (e.g. Belgrade, Tara, Alps, Paris...)',
    searchButton: 'Find',
    searching: 'Searching...',
    presetsLabel: 'Quick picks:',
    areaLabel: 'Selected footprint',
    generateBtn: 'Generate 3D Preview from Selection',
    generatingTerrain: 'Loading elevation preview...',
    generatingCity: 'Loading streets & buildings...',
    modeLabel: 'Map Mode',
    modeTerrain: 'Terrain / Topographic',
    modeTerrainDesc: 'Mountains, valleys, rivers & coasts',
    modeCity: 'City Map',
    modeCityDesc: 'Streets, water, parks & 3D buildings',
    frameSizeLabel: 'Wooden Frame Size',
    woodFinishLabel: 'Wood Species',
    reliefMaterialLabel: 'Map Material (3D Print / CNC)',
    engravingLabel: 'Frame Plaque Engraving',
    plaqueTitlePlaceholder: 'Title (e.g. TARA MOUNTAIN)',
    plaqueSubtitlePlaceholder: 'Subtitle or coordinates',
    makerSettingsToggle: 'Advanced Relief Options',
    baseThickness: 'Base Plate Thickness (mm)',
    maxReliefHeight: 'Max Relief Height (mm)',
    exaggeration: 'Vertical Exaggeration',
    smoothing: 'Terrain Smoothing',
    buildingHeight: 'Building Height Scale',
    showFrame: 'Show Wood Frame',
    wireframe: 'Wireframe',
    previewHint: 'Drag to orbit · Scroll to zoom · Right-drag to pan',
    previewEmptyTitle: 'Ready for your 3D preview',
    previewEmptyDesc: 'Frame an area and click Generate to load your protected 3D preview.',
    previewLoading: 'Generating protected 3D preview on server...',
    previewErrRateLimit: 'Preview rate limit reached for this minute. Please wait a moment and try again.',
    previewErrSession: 'Your session expired. Please sign in again to continue customizing.',
    previewErrGeneric: 'Could not load 3D preview. Please try again.',
    sourceLiveDem: 'Live Elevation (server)',
    sourceLiveOsm: 'Live City Data (server)',
    sourceFallback: 'Demo Preview',
    fallbackNotice:
      'External map data service did not respond — showing procedural preview. Click Generate again to retry live fetch.',
    orderBarTitle: 'Your configuration is ready',
    orderBarDesc:
      'Production files for 3D printing and CNC carving are generated securely in our workshop after your order is confirmed.',
    addToOrder: 'Add to Order',
    addedToOrder: 'Added to Order!',
    totalPrice: 'Estimated Finished Piece',
    statsTriangles: 'Triangles (preview)',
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
        title: '2. Protected Workshop Prep',
        desc: 'Our private backend prepares high-resolution fabrication files strictly for confirmed orders inside our workshop.',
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
      'Cuts rivers and lakes completely through so you can place a glossy acrylic, foil, or resin layer beneath.',
    colorStyleLabel: '3D Preview Coloring',
    colorStyleNatural: 'Natural Colors',
    colorStyleMaterial: 'Single Material',
    naturalColorsToggle: 'Natural Colors',
    generatingUnified: 'Generating terrain & city layers...',
  },
};
