export const EVENT_TYPES = ['Mariage', 'Anniversaire', 'Entreprise', 'Concert', 'Autre'] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export interface TrustItem {
  icon: string;
  title: string;
  text: string;
}

export interface ServiceTile {
  icon: string;
  title: string;
  text: string;
  link: string;
}

export interface FeaturedPack {
  id: number;
  name: string;
  image: string;
  tagline: string;
  highlights: string[];
}

export interface Realisation {
  title: string;
  type: EventType;
  icon: string;
  text: string;
  image?: string;
  packId?: number;
  packName?: string;
}

export interface Step {
  title: string;
  text: string;
}

export const PROMO = {
  badge: 'Offre en cours',
  title: 'Black Friday -70 %',
  text: 'Profitez de notre offre Black Friday sur la location de matériel son et lumière.',
  cta: "J'en profite",
  link: '/sonorisation',
};

export const TRUST_ITEMS: TrustItem[] = [
  { icon: 'bi-truck', title: 'Livraison gratuite', text: "Dans un rayon de 20 km" },
  { icon: 'bi-tools', title: 'Installation incluse', text: 'Montage et réglages sur place' },
  { icon: 'bi-person-check', title: 'Technicien présent', text: "Pendant tout l'événement" },
  { icon: 'bi-shield-check', title: 'Acompte de 30 %', text: 'Le solde avant 24 h' },
];

export const SERVICES: ServiceTile[] = [
  {
    icon: 'bi-disc',
    title: 'DJ',
    text: "Une animation musicale pour vos mariages, anniversaires et soirées d'entreprise.",
    link: '/dj',
  },
  {
    icon: 'bi-speaker',
    title: 'Sonorisation',
    text: 'Des packs son pour concerts, mariages et soirées.',
    link: '/sonorisation',
  },
  {
    icon: 'bi-lightbulb',
    title: 'Lumière',
    text: "Éclairage scénique et d'ambiance pour vos événements.",
    link: '/lumiere',
  },
  {
    icon: 'bi-tools',
    title: 'Installation',
    text: 'Montage, réglages et technicien sur place.',
    link: '/installation',
  },
];

export const FEATURED_PACKS: FeaturedPack[] = [
  {
    id: 1,
    name: 'Pack DO',
    image: '/assets/img/PackDo.jpg',
    tagline: 'Idéal pour 300 à 400 m² et plus de 4 musiciens',
    highlights: [
      'Console Yamaha MG24/14FX',
      'Façade Yamaha DSR 115 et caissons Montarbo',
      'Livraison, installation et technicien inclus',
    ],
  },
  {
    id: 2,
    name: 'Pack Sol',
    image: '/assets/img/PackSol.jpg',
    tagline: 'Voir la composition et les options',
    highlights: [],
  },
  {
    id: 3,
    name: 'Pack RE',
    image: '/assets/img/PackRe.jpg',
    tagline: 'Voir la composition et les options',
    highlights: [],
  },
];

// Remplacer par de vrais projets : ajouter `image` (ex. '/assets/img/realisations/mariage.jpg') et `packId`.
export const REALISATIONS: Realisation[] = [
  {
    title: 'Concert live',
    type: 'Concert',
    icon: 'bi-music-note-beamed',
    text: 'Sonorisation complète avec installation et technicien.',
    packId: 1,
    packName: 'Pack DO',
  },
  {
    title: 'Mariage',
    type: 'Mariage',
    icon: 'bi-heart',
    text: 'Son et lumière pour la cérémonie et la soirée.',
  },
  {
    title: "Soirée d'entreprise",
    type: 'Entreprise',
    icon: 'bi-building',
    text: 'Sonorisation et éclairage pour vos événements professionnels.',
  },
];

export const STEPS: Step[] = [
  { title: 'Dites-nous votre événement', text: 'Type, dates, nombre d’invités et lieu.' },
  { title: 'Choisissez votre pack', text: 'Le matériel adapté, livré et installé.' },
  { title: 'Réservez en ligne', text: '30 % à la réservation, le solde avant 24 h.' },
];
