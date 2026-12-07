export type Language = "fr" | "en" | "es";

export interface ExperienceItem {
  id: string;
  role: Record<Language, string>;
  company: string;
  location: string;
  period: Record<Language, string>;
  contract: Record<Language, string>;
  highlights: Record<Language, string[]>;
  voicePrompt: Record<Language, string>;
}

export interface EducationItem {
  id: string;
  degree: Record<Language, string>;
  school: string;
  period: string;
  status?: Record<Language, string>;
}

export const CV_PDF_PATH = "/assets/aistudio/CV_2025_50cc5fc0.pdf";

export const UI_COPY: Record<
  Language,
  {
    navVoice: string;
    navExperience: string;
    navEducation: string;
    navProfile: string;
    viewCv: string;
    kicker: string;
    headline: string;
    lead: string;
    startCall: string;
    endCall: string;
    connecting: string;
    mute: string;
    unmute: string;
    listening: string;
    speaking: string;
    standby: string;
    transcriptTitle: string;
    transcriptEmpty: string;
    inputPlaceholder: string;
    send: string;
    askNeymar: string;
    suggestedHeading: string;
    metrics: Array<{ value: string; label: string }>;
    experienceHeading: string;
    experienceSub: string;
    educationHeading: string;
    educationSub: string;
    profileHeading: string;
    profileSub: string;
    contactLabel: string;
    qualitiesLabel: string;
    languagesLabel: string;
    softwareLabel: string;
    interestsLabel: string;
    mobilityLabel: string;
    mobilityValue: string;
    downloadCv: string;
    closeModal: string;
    youLabel: string;
    neymarLabel: string;
    voiceLabel: string;
    prompts: Array<{ label: string; text: string }>;
    qualities: string[];
    languages: Array<{ name: string; level: string }>;
    sports: string;
    travel: string;
    footerNote: string;
  }
> = {
  fr: {
    navVoice: "Assistant",
    navExperience: "Expériences",
    navEducation: "Formations",
    navProfile: "Profil",
    viewCv: "Voir le CV",
    kicker: "Assistant Vocal · Français · Anglais · Espagnol",
    headline: "PARLEZ À NEYMAR",
    lead: "L'assistant vocal professionnel de Florian Dang. Posez vos questions en direct sur son parcours chez Castorama, son Master Ingénieur d'Affaires ou sa recherche d'alternance de 24 mois dès septembre 2025.",
    startCall: "Démarrer l'appel",
    endCall: "Terminer",
    connecting: "Connexion…",
    mute: "Couper le micro",
    unmute: "Réactiver",
    listening: "À l'écoute",
    speaking: "Neymar parle",
    standby: "Prêt à démarrer",
    transcriptTitle: "Transcription en direct",
    transcriptEmpty: "Lancez un appel vocal ou sélectionnez une question pour discuter avec Neymar.",
    inputPlaceholder: "Écrire une question à Neymar…",
    send: "Envoyer",
    askNeymar: "Demander à Neymar",
    suggestedHeading: "Questions rapides",
    metrics: [
      { value: "3 ans", label: "Commerce & management chez Castorama" },
      { value: "24 mois", label: "Alternance Master dès sept. 2025" },
      { value: "3 sem. / 1 sem.", label: "Rythme entreprise / école" },
      { value: "FR · EN · ES", label: "Français natif, Anglais B2, Espagnol B1" },
    ],
    experienceHeading: "Expériences",
    experienceSub: "Gestion commerciale, management d'équipe et terrain retail.",
    educationHeading: "Formations",
    educationSub: "Du management du sport à l'ingénierie d'affaires.",
    profileHeading: "Profil & Contact",
    profileSub: "Basé à Massy (91300) · Disponible pour un contrat d'apprentissage de 24 mois.",
    contactLabel: "Coordonnées",
    qualitiesLabel: "Atouts",
    languagesLabel: "Langues",
    softwareLabel: "Logiciels",
    interestsLabel: "Centres d'intérêt",
    mobilityLabel: "Mobilité",
    mobilityValue: "Permis B (véhiculé)",
    downloadCv: "Télécharger le PDF",
    closeModal: "Fermer",
    youLabel: "Vous",
    neymarLabel: "Neymar",
    voiceLabel: "Voix",
    prompts: [
      {
        label: "Expérience chez Castorama",
        text: "Peux-tu me présenter en détail le rôle de Florian en tant que Chef de Rayon Stagiaire chez Castorama Fresnes ?",
      },
      {
        label: "Alternance septembre 2025",
        text: "Quel type de contrat d'apprentissage et quel rythme recherche Florian pour septembre 2025 ?",
      },
      {
        label: "Atouts et langues",
        text: "Quelles sont les qualités principales, les langues parlées et les centres d'intérêt de Florian ?",
      },
    ],
    qualities: ["Autonomie", "Esprit d'équipe", "Adaptabilité", "Dynamisme"],
    languages: [
      { name: "Français", level: "Maternelle" },
      { name: "Anglais", level: "B2" },
      { name: "Espagnol", level: "B1" },
    ],
    sports: "Football, Tennis (13 ans de pratique)",
    travel: "Vietnam, Canada, États-Unis, Royaume-Uni",
    footerNote: "Florian Dang · Commerce & Management · Massy, France",
  },
  en: {
    navVoice: "Voice",
    navExperience: "Experience",
    navEducation: "Education",
    navProfile: "Profile",
    viewCv: "View CV",
    kicker: "Voice Assistant · French · English · Spanish",
    headline: "TALK TO NEYMAR",
    lead: "Florian Dang's professional voice representative. Have a live conversation about his management track at Castorama, his Business Engineering Master's, or his 24-month apprenticeship search starting September 2025.",
    startCall: "Start Voice Call",
    endCall: "End Call",
    connecting: "Connecting…",
    mute: "Mute Mic",
    unmute: "Unmute",
    listening: "Listening",
    speaking: "Neymar speaking",
    standby: "Ready to connect",
    transcriptTitle: "Live Transcript",
    transcriptEmpty: "Start a voice call or choose a prompt to speak with Neymar in real time.",
    inputPlaceholder: "Type a message to Neymar…",
    send: "Send",
    askNeymar: "Ask Neymar",
    suggestedHeading: "Quick topics",
    metrics: [
      { value: "3 Years", label: "Retail & management at Castorama" },
      { value: "24 Months", label: "Master's apprenticeship from Sept. 2025" },
      { value: "3 Wks / 1 Wk", label: "Company / school schedule" },
      { value: "FR · EN · ES", label: "Native French, English B2, Spanish B1" },
    ],
    experienceHeading: "Experience",
    experienceSub: "Commercial performance, team leadership, and retail operations.",
    educationHeading: "Education",
    educationSub: "From Sports Management to Business Engineering.",
    profileHeading: "Profile & Contact",
    profileSub: "Based in Massy (91300, France) · Seeking a 24-month Commerce & Management apprenticeship.",
    contactLabel: "Contact",
    qualitiesLabel: "Strengths",
    languagesLabel: "Languages",
    softwareLabel: "Software",
    interestsLabel: "Interests",
    mobilityLabel: "Mobility",
    mobilityValue: "Driver's license B (own vehicle)",
    downloadCv: "Download PDF",
    closeModal: "Close",
    youLabel: "You",
    neymarLabel: "Neymar",
    voiceLabel: "Voice",
    prompts: [
      {
        label: "Castorama leadership",
        text: "Tell me about Florian's responsibilities as a Trainee Department Manager at Castorama Fresnes.",
      },
      {
        label: "2025 apprenticeship search",
        text: "What kind of apprenticeship contract and schedule is Florian looking for starting September 2025?",
      },
      {
        label: "Background & languages",
        text: "Summarize Florian's education, languages, and personal strengths.",
      },
    ],
    qualities: ["Autonomy", "Team spirit", "Adaptability", "Dynamism"],
    languages: [
      { name: "French", level: "Native" },
      { name: "English", level: "B2" },
      { name: "Spanish", level: "B1" },
    ],
    sports: "Football, Tennis (13 years of practice)",
    travel: "Vietnam, Canada, United States, United Kingdom",
    footerNote: "Florian Dang · Commerce & Management · Massy, France",
  },
  es: {
    navVoice: "Asistente",
    navExperience: "Experiencia",
    navEducation: "Formación",
    navProfile: "Perfil",
    viewCv: "Ver CV",
    kicker: "Asistente de Voz · Francés · Inglés · Español",
    headline: "HABLA CON NEYMAR",
    lead: "El asistente de voz profesional de Florian Dang. Conversa en directo sobre su experiencia en Castorama, su Máster en Ingeniería de Negocios o su búsqueda de un contrato de aprendizaje de 24 meses desde septiembre de 2025.",
    startCall: "Iniciar llamada",
    endCall: "Finalizar",
    connecting: "Conectando…",
    mute: "Silenciar",
    unmute: "Activar micro",
    listening: "Escuchando",
    speaking: "Neymar hablando",
    standby: "Listo para conectar",
    transcriptTitle: "Transcripción en vivo",
    transcriptEmpty: "Inicia una llamada de voz o elige una pregunta para conversar con Neymar.",
    inputPlaceholder: "Escribe una pregunta a Neymar…",
    send: "Enviar",
    askNeymar: "Preguntar a Neymar",
    suggestedHeading: "Temas rápidos",
    metrics: [
      { value: "3 años", label: "Comercio y gestión en Castorama" },
      { value: "24 meses", label: "Aprendizaje de Máster desde sept. 2025" },
      { value: "3 sem. / 1 sem.", label: "Ritmo empresa / escuela" },
      { value: "FR · EN · ES", label: "Francés nativo, Inglés B2, Español B1" },
    ],
    experienceHeading: "Experiencia",
    experienceSub: "Gestión comercial, liderazgo de equipos y operaciones retail.",
    educationHeading: "Formación",
    educationSub: "De la gestión deportiva a la ingeniería de negocios.",
    profileHeading: "Perfil y Contacto",
    profileSub: "Basado en Massy (91300, Francia) · Disponible para aprendizaje de 24 meses.",
    contactLabel: "Contacto",
    qualitiesLabel: "Cualidades",
    languagesLabel: "Idiomas",
    softwareLabel: "Herramientas",
    interestsLabel: "Intereses",
    mobilityLabel: "Movilidad",
    mobilityValue: "Permiso B (vehículo propio)",
    downloadCv: "Descargar PDF",
    closeModal: "Cerrar",
    youLabel: "Tú",
    neymarLabel: "Neymar",
    voiceLabel: "Voz",
    prompts: [
      {
        label: "Liderazgo en Castorama",
        text: "Háblame sobre el rol de Florian como Jefe de Sección en prácticas en Castorama Fresnes.",
      },
      {
        label: "Contrato septiembre 2025",
        text: "¿Qué contrato de aprendizaje y qué ritmo busca Florian a partir de septiembre de 2025?",
      },
      {
        label: "Formación e idiomas",
        text: "Resume la formación académica, los idiomas y los intereses de Florian.",
      },
    ],
    qualities: ["Autonomía", "Espíritu de equipo", "Adaptabilidad", "Dinamismo"],
    languages: [
      { name: "Francés", level: "Nativo" },
      { name: "Inglés", level: "B2" },
      { name: "Español", level: "B1" },
    ],
    sports: "Fútbol, Tenis (13 años de práctica)",
    travel: "Vietnam, Canadá, Estados Unidos, Reino Unido",
    footerNote: "Florian Dang · Comercio y Gestión · Massy, Francia",
  },
};

export const EXPERIENCES: ExperienceItem[] = [
  {
    id: "castorama-manager",
    role: {
      fr: "Chef de Rayon Stagiaire",
      en: "Trainee Department Manager",
      es: "Jefe de Sección en Prácticas",
    },
    company: "Castorama",
    location: "Fresnes",
    period: {
      fr: "Sept. 2024 – Août 2025",
      en: "Sept. 2024 – Aug. 2025",
      es: "Sept. 2024 – Ago. 2025",
    },
    contract: {
      fr: "Contrat d'apprentissage",
      en: "Apprenticeship",
      es: "Contrato de aprendizaje",
    },
    highlights: {
      fr: [
        "Gestion commerciale et satisfaction client : suivi des objectifs et des indicateurs de performance (avis clients).",
        "Merchandising : animation commerciale des rayons, opérations fournisseurs et attractivité linéaire.",
        "Management d'équipe : gestion, animation quotidienne et intégration de stagiaires.",
        "Gestion des stocks et approvisionnement : suivi des emplacements vides, commandes fournisseurs et inventaires.",
      ],
      en: [
        "Commercial management and customer satisfaction: tracking targets and KPIs including customer reviews.",
        "Merchandising: promotional aisle campaigns, supplier operations, and shelf attractiveness.",
        "Team management: daily leadership, team animation, and onboarding interns.",
        "Inventory and replenishment: resolving out-of-stocks, supplier ordering, and stocktakes.",
      ],
      es: [
        "Gestión comercial y satisfacción del cliente: seguimiento de objetivos e indicadores KPI (reseñas de clientes).",
        "Merchandising: animación comercial de pasillos, acciones con proveedores y atractivo de lineales.",
        "Gestión de equipo: coordinación diaria, animación del equipo e integración de becarios.",
        "Gestión de stock y aprovisionamiento: control de roturas, pedidos a proveedores e inventarios.",
      ],
    },
    voicePrompt: {
      fr: "Explique-moi concrètement les responsabilités de Florian comme Chef de Rayon Stagiaire chez Castorama Fresnes.",
      en: "Walk me through Florian's responsibilities as Trainee Department Manager at Castorama Fresnes.",
      es: "Explícame las responsabilidades de Florian como Jefe de Sección en prácticas en Castorama Fresnes.",
    },
  },
  {
    id: "castorama-sales",
    role: {
      fr: "Conseiller de Vente",
      en: "Sales Advisor",
      es: "Asesor Comercial",
    },
    company: "Castorama",
    location: "Fresnes",
    period: {
      fr: "Sept. 2022 – Août 2024",
      en: "Sept. 2022 – Aug. 2024",
      es: "Sept. 2022 – Ago. 2024",
    },
    contract: {
      fr: "Contrat d'apprentissage",
      en: "Apprenticeship",
      es: "Contrato de aprendizaje",
    },
    highlights: {
      fr: [
        "Accueil et conseil client personnalisé en magasin.",
        "Préparation de commandes pour la livraison client.",
        "Gestion des stocks, réception produits et mise en rayon.",
      ],
      en: [
        "In-store customer welcome and tailored sales advising.",
        "Customer order preparation for delivery.",
        "Inventory control, goods reception, and shelf merchandising.",
      ],
      es: [
        "Atención y asesoramiento personalizado al cliente en tienda.",
        "Preparación de pedidos para entrega a domicilio.",
        "Gestión de stock, recepción de mercancía y reposición.",
      ],
    },
    voicePrompt: {
      fr: "Comment s'est passée l'expérience de Florian comme Conseiller de Vente chez Castorama entre 2022 et 2024 ?",
      en: "Tell me about Florian's two years as a Sales Advisor at Castorama from 2022 to 2024.",
      es: "Cuéntame sobre los dos años de Florian como Asesor Comercial en Castorama entre 2022 y 2024.",
    },
  },
  {
    id: "fnac-logistics",
    role: {
      fr: "Préparateur de Commande",
      en: "Order Picker",
      es: "Preparador de Pedidos",
    },
    company: "FNAC Logistique",
    location: "Massy",
    period: {
      fr: "Fév. 2022 – Mai 2022",
      en: "Feb. 2022 – May 2022",
      es: "Feb. 2022 – May. 2022",
    },
    contract: {
      fr: "Intérim",
      en: "Temporary contract",
      es: "Temporal",
    },
    highlights: {
      fr: [
        "Préparation des commandes magasins dans le respect des délais.",
        "Alimentation des rayons et gestion des arrivages de colis.",
      ],
      en: [
        "Store order picking and dispatch under tight operational deadlines.",
        "Aisle replenishment and incoming parcel flow management.",
      ],
      es: [
        "Preparación de pedidos para tiendas cumpliendo plazos operativos.",
        "Reposición de zonas de almacenamiento y recepción de paquetes.",
      ],
    },
    voicePrompt: {
      fr: "Que faisait Florian chez FNAC Logistique à Massy ?",
      en: "What did Florian do at FNAC Logistique in Massy?",
      es: "¿Qué hizo Florian en FNAC Logistique en Massy?",
    },
  },
];

export const EDUCATIONS: EducationItem[] = [
  {
    id: "master",
    degree: {
      fr: "Master Ingénieur d'Affaires",
      en: "Master's in Business Engineering",
      es: "Máster en Ingeniería de Negocios",
    },
    school: "Commerce & Management",
    period: "2025 – 2027",
    status: {
      fr: "En préparation",
      en: "Upcoming",
      es: "En preparación",
    },
  },
  {
    id: "bachelor",
    degree: {
      fr: "Bachelor Chargé du Développement Commercial",
      en: "Bachelor's in Business Development",
      es: "Grado en Desarrollo Comercial",
    },
    school: "Pigier, Paris 75019",
    period: "2024 – 2025",
    status: {
      fr: "En cours",
      en: "In progress",
      es: "En curso",
    },
  },
  {
    id: "bts",
    degree: {
      fr: "BTS Management Commercial Opérationnel",
      en: "BTS Operational Commercial Management",
      es: "BTS Gestión Comercial Operativa",
    },
    school: "Pigier, Paris 75019",
    period: "2022 – 2024",
  },
  {
    id: "staps",
    degree: {
      fr: "Licence STAPS (Management du Sport)",
      en: "Bachelor's STAPS (Sports Management)",
      es: "Licenciatura STAPS (Gestión Deportiva)",
    },
    school: "Université Orsay Paris Sud, 91400",
    period: "2019 – 2022",
  },
  {
    id: "bac",
    degree: {
      fr: "Baccalauréat Général Scientifique (Spé SVT)",
      en: "Scientific Baccalaureate (Life & Earth Sciences)",
      es: "Bachillerato Científico",
    },
    school: "Lycée Parc de Vilgénis, 91300",
    period: "2018 – 2019",
  },
];

export const SOFTWARE_SKILLS = [
  { name: "Excel", level: 85 },
  { name: "PowerPoint", level: 85 },
  { name: "Word", level: 85 },
];
