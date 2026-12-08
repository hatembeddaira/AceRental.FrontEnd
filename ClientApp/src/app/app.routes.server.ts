import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Pages publiques statiques pré-rendues
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'services', renderMode: RenderMode.Prerender },
  { path: 'installation', renderMode: RenderMode.Prerender },
  { path: 'sonorisation', renderMode: RenderMode.Prerender },
  { path: 'lumiere', renderMode: RenderMode.Prerender },

  // Routes dynamiques et admin rendues côté serveur
  // Pages protégées rendues uniquement dans le navigateur : le serveur ne voit pas le jeton
  // stocké dans localStorage et redirigerait vers /login (nouvel onglet, rechargement).
  { path: 'backoffice/**', renderMode: RenderMode.Client },
  { path: 'reservations', renderMode: RenderMode.Client },
  { path: 'reservation', renderMode: RenderMode.Client },
  { path: 'reservation/**', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Server },
];
