export interface SocialLink {
  name: string;
  url: string;
  icon: string;
}

export interface AlbumPhoto {
  src: string;
  alt: string;
}

export const CONTACT_PHONE = '+33743104060';
export const CONTACT_PHONE_LABEL = '+33 7 43 10 40 60';
export const CONTACT_EMAIL = 'ace.sound.fr@gmail.com';
export const CONTACT_ADDRESS = '4 Rue Max Linder, 91700 Sainte-Geneviève-des-Bois';
export const CONTACT_MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONTACT_ADDRESS)}`;

export const SOCIAL_LINKS: SocialLink[] = [
  { name: 'Instagram', url: 'https://www.instagram.com/ace.sound.fr', icon: 'bi-instagram' },
  { name: 'Facebook', url: 'https://www.facebook.com/ace.sound.fr', icon: 'bi-facebook' },
  { name: 'TikTok', url: 'https://www.tiktok.com/@ace.sound.fr', icon: 'bi-tiktok' },
];

// TEMPORAIRE : photos de test (picsum.photos). Remplacer par vos photos dans public/assets/img/album, ex. :
// { src: '/assets/img/album/mariage-1.jpg', alt: 'Mariage – installation son et lumière' }
export const ALBUM_PHOTOS: AlbumPhoto[] = Array.from({ length: 8 }, (_, i) => ({
  src: `https://picsum.photos/seed/ace${i + 1}/1200/800`,
  alt: `Photo de test ${i + 1}`,
}));

export const ALBUM_PLACEHOLDER_COUNT = 6;
