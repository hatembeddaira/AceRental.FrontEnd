import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

// Bloque l'accès aux routes protégées si l'utilisateur n'est pas authentifié.
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAuthenticated) {
    return true;
  }
  return router.parseUrl('/login');
};

// Réservé aux utilisateurs disposant de la permission BackOffice.
export const backOfficeGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.canAccessBackOffice) {
    return true;
  }
  return router.parseUrl('/forbidden');
};

// Autorise l'accès uniquement si l'utilisateur possède la permission demandée.
export const requirePermission = (permission: string): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.hasPermission(permission)) {
    return true;
  }
  return router.parseUrl('/forbidden');
};
