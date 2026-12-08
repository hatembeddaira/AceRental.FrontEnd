import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '../../environments/environment';
import { TokenStore } from './token-store';
import {
  BACKOFFICE_ACCESS_PERMISSION,
  CLIENT_ROLE,
  RESERVATION_READ_PERMISSION,
} from './permissions';

/** Normalise une claim (valeur unique ou tableau) en liste de chaînes. */
function claimValues(...claims: unknown[]): string[] {
  return claims
    .flatMap((claim) => (Array.isArray(claim) ? claim : [claim]))
    .filter((value): value is string => typeof value === 'string');
}

/**
 * Gère le flux OAuth2 Authorization Code + PKCE contre AuthServer (OpenIddict).
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenStore = inject(TokenStore);
  private readonly router = inject(Router);
  private readonly cfg = environment.auth;
  private refreshing: Promise<boolean> | null = null;

  /** Permissions exposées au template : `authService.RESERVATION_READ_PERMISSION`. */
  readonly BACKOFFICE_ACCESS_PERMISSION = BACKOFFICE_ACCESS_PERMISSION;
  readonly RESERVATION_READ_PERMISSION = RESERVATION_READ_PERMISSION;

  private get authority(): string {
    return this.cfg.authority.replace(/\/+$/, '');
  }

  get isAuthenticated(): boolean {
    // Un refresh token valide permet de renouveler la session sans repasser par le login.
    return this.tokenStore.isAuthenticated() || !!this.tokenStore.refreshToken;
  }

  get userName(): string {
    return this.currentUser.name;
  }

  get permissions(): string[] {
    return this.currentUser.permissions;
  }

  get roles(): string[] {
    return this.currentUser.roles;
  }

  hasPermission(permission: string): boolean {
    return this.permissions.includes(permission);
  }

  /** Vrai si l'utilisateur possède ce rôle et aucun autre. */
  hasOnlyRole(role: string): boolean {
    const roles = this.roles;
    return roles.length > 0 && roles.every((current) => current === role);
  }

  /** Simple client : uniquement le rôle `user:webapp-ace-rental`, sans rôle supplémentaire. */
  get isClient(): boolean {
    return this.isAuthenticated && this.hasOnlyRole(CLIENT_ROLE);
  }

  canAccess(permission: string): boolean {
    return this.isAuthenticated && this.hasPermission(permission);
  }

  /** Accès au BackOffice conditionné par la permission, et non par le rôle. */
  get canAccessBackOffice(): boolean {
    return this.canAccess(BACKOFFICE_ACCESS_PERMISSION);
  }

  get currentUser(): {
    name: string;
    email: string;
    id: string;
    roles: string[];
    permissions: string[];
  } {
    const token = this.tokenStore.accessToken();
    if (!token) return { name: 'Mon compte', email: '', id: '', roles: [], permissions: [] };

    try {
      const encodedPayload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const binaryPayload = atob(
        encodedPayload.padEnd(Math.ceil(encodedPayload.length / 4) * 4, '='),
      );
      const payloadBytes = Uint8Array.from(binaryPayload, (character) => character.charCodeAt(0));
      const payload = JSON.parse(new TextDecoder('utf-8').decode(payloadBytes)) as Record<
        string,
        unknown
      >;
      const value = (...keys: string[]): string => {
        for (const key of keys) {
          const candidate = payload[key];
          if (typeof candidate === 'string' && candidate.trim()) return candidate;
        }
        return '';
      };
      const email = value('email', 'preferred_username', 'unique_name');
      return {
        name:
          value('name', 'given_name', 'preferred_username', 'email', 'unique_name') || 'Mon compte',
        email,
        id: value(
          'sub',
          'nameid',
          'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier',
        ),
        roles: claimValues(
          payload['role'],
          payload['roles'],
          payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'],
        ),
        permissions: claimValues(payload['permission'], payload['permissions']),
      };
    } catch {
      return { name: 'Mon compte', email: '', id: '', roles: [], permissions: [] };
    }
  }

  /** Authentifie l'utilisateur directement auprès du endpoint OAuth token. */
  async loginWithPassword(email: string, password: string): Promise<void> {
    const body = new URLSearchParams({
      grant_type: 'password',
      client_id: this.cfg.clientId,
      username: email,
      password,
      scope: this.cfg.scope,
    });
    await this.requestToken(body);
    await this.ensureClient();
  }

  /** Inscrit l'utilisateur puis le connecte : la connexion crée sa fiche client dans AceRental. */
  async registerWithApplication(email: string, password: string, fullName: string): Promise<void> {
    const response = await fetch(`${this.authority}/account/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, fullName, clientId: this.cfg.clientId }),
    });

    if (!response.ok) {
      const detail = await response.text();
      if (response.status === 403) {
        throw new Error("L'inscription n'est pas autorisée pour cette application.");
      }
      throw new Error(this.formatApiError(detail));
    } else {
      await this.ensureClient();
    }
    await this.loginWithPassword(email, password);
  }

  /**
   * Crée (ou retrouve) la fiche client AceRental liée à l'e-mail du compte connecté.
   * Un échec ne bloque pas la connexion : la création du panier affichera l'erreur.
   */
  private async ensureClient(): Promise<void> {
    const token = this.tokenStore.accessToken();
    if (!token) return;
    try {
      const response = await fetch(`${environment.aceRentalApiUrl}/v1/Clients/Me`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok)
        console.warn('Fiche client non créée', response.status, await response.text());
    } catch (error) {
      console.warn('Fiche client non créée', error);
    }
  }

  /** Toute authentification passe par la page /login (retour validé vers returnUrl). */
  login(returnUrl?: string): Promise<boolean> {
    const safeUrl = this.safeReturnUrl(returnUrl);
    return this.router.navigate(['/login'], {
      queryParams: safeUrl ? { returnUrl: safeUrl } : {},
    });
  }

  /** N'accepte que les chemins relatifs internes pour éviter une redirection ouverte. */
  safeReturnUrl(returnUrl: string | null | undefined): string | null {
    return returnUrl?.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : null;
  }

  /** Page d'accueil selon la permission : sans accès BackOffice, on va sur la vitrine. */
  get homeUrl(): string {
    return this.canAccessBackOffice ? '/backoffice' : '/';
  }

  /** Renouvelle l'access token ; les appels simultanés partagent le même refresh en cours. */
  refresh(): Promise<boolean> {
    this.refreshing ??= this.doRefresh().finally(() => {
      this.refreshing = null;
    });
    return this.refreshing;
  }

  private async doRefresh(): Promise<boolean> {
    const refreshToken = this.tokenStore.refreshToken;
    if (!refreshToken) {
      return false;
    }
    try {
      await this.requestToken(
        new URLSearchParams({
          grant_type: 'refresh_token',
          client_id: this.cfg.clientId,
          refresh_token: refreshToken,
        }),
      );
      return true;
    } catch {
      this.tokenStore.clear();
      return false;
    }
  }

  /** Déconnecte l'utilisateur et redirige vers l'endpoint de fin de session. */
  logout(): void {
    this.tokenStore.clear();
    const params = new URLSearchParams({
      post_logout_redirect_uri: this.cfg.postLogoutRedirectUri,
    });
    window.location.href = `${this.authority}/connect/logout?${params.toString()}`;
  }

  private async requestToken(body: URLSearchParams): Promise<void> {
    const response = await fetch(`${this.authority}/connect/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(this.formatTokenError(detail));
    }

    const data = await response.json();
    this.tokenStore.setTokens(data.access_token, data.expires_in ?? 3600, data.refresh_token);
  }

  private formatTokenError(detail: string): string {
    try {
      const payload = JSON.parse(detail) as {
        error?: unknown;
        error_description?: unknown;
      };

      if (payload.error === 'invalid_grant' && typeof payload.error_description === 'string') {
        return payload.error_description;
      }

      if (typeof payload.error_description === 'string' && payload.error_description.trim()) {
        return payload.error_description;
      }

      if (typeof payload.error === 'string' && payload.error.trim()) {
        return `Échec de l'obtention du token : ${payload.error}`;
      }
    } catch {
      // Certaines erreurs du serveur ne sont pas renvoyées au format JSON.
    }

    return `Échec de l'obtention du token : ${detail}`;
  }

  private formatApiError(detail: string): string {
    try {
      const payload: unknown = JSON.parse(detail);
      if (Array.isArray(payload))
        return payload.filter((item) => typeof item === 'string').join(' ');
      if (typeof payload === 'string' && payload.trim()) return payload;
      if (payload && typeof payload === 'object') {
        const body = payload as Record<string, unknown>;
        for (const key of ['error_description', 'detail', 'message', 'title']) {
          const value = body[key];
          if (typeof value === 'string' && value.trim()) return value;
        }
      }
    } catch {
      if (detail.trim()) return detail;
    }

    return 'Échec de la création du compte.';
  }
}
