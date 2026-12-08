import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { ReservationDetailsDto } from '../interfaces/reservation-details-dto';
import { BootstrapToastService } from './bootstrap-toast.service';
import { BasketPayload, ReservationService } from './reservation.service';

export type CartItemType = 'Pack' | 'Equipment';

export interface CartItem {
  Id: string;
  Type: CartItemType;
  Reference: string;
  Name: string;
  UnitPrice: number;
  Quantity: number;
}

interface BasketDates {
  start: Date;
  end: Date;
}

// Période provisoire du panier (demain → après-demain, 10 h), ajustée ensuite sur la page de la réservation.
function defaultDates(): BasketDates {
  const start = new Date();
  start.setDate(start.getDate() + 1);
  start.setHours(10, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

// Une ligne de panier est identifiée par l'article (Id + Type), pas par l'objet en mémoire.
const sameLine = (a: Pick<CartItem, 'Id' | 'Type'>, b: Pick<CartItem, 'Id' | 'Type'>) =>
  a.Id === b.Id && a.Type === b.Type;

/**
 * Panier du visiteur. Rien n'est stocké dans le navigateur :
 * - visiteur anonyme : le panier vit en mémoire jusqu'au clic sur « Réserver » ;
 * - utilisateur connecté : le panier est une réservation B2C au statut Basket, enregistrée par l'API
 *   dès le premier article et synchronisée à chaque modification.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly authService = inject(AuthService);
  private readonly reservationService = inject(ReservationService);
  private readonly toastService = inject(BootstrapToastService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly state = signal<CartItem[]>([]);
  private readonly basketId = signal<string | null>(null);
  // Une seule période de location par réservation, partagée par tous les articles du panier.
  private readonly dates = signal<BasketDates | null>(null);
  private syncedUser: string | null = null;
  // Les appels API sont enchaînés pour qu'un PATCH ne parte jamais avec un état périmé.
  private queue: Promise<unknown> = Promise.resolve();

  readonly items = this.state.asReadonly();
  readonly reservationId = this.basketId.asReadonly();
  readonly busy = signal(false);
  readonly count = computed(() => this.state().reduce((total, item) => total + item.Quantity, 0));
  readonly totalHT = computed(
    () => Math.round(this.state().reduce((total, item) => total + item.UnitPrice * item.Quantity, 0) * 100) / 100,
  );

  constructor() {
    if (!this.isBrowser) return;
    this.sync();
    inject(Router)
      .events.pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => this.sync());
  }

  add(item: Omit<CartItem, 'Quantity'>, quantity = 1): Promise<boolean> {
    return this.mutate((items) => {
      const existing = items.find((line) => sameLine(line, item));
      return existing
        ? items.map((line) => (line === existing ? { ...line, Quantity: line.Quantity + quantity } : line))
        : [...items, { ...item, Quantity: quantity }];
    });
  }

  setQuantity(item: CartItem, quantity: number): Promise<boolean> {
    if (quantity < 1) return this.remove(item);
    return this.mutate((items) => items.map((line) => (sameLine(line, item) ? { ...line, Quantity: quantity } : line)));
  }

  remove(item: CartItem): Promise<boolean> {
    return this.mutate((items) => items.filter((line) => !sameLine(line, item)));
  }

  clear(): Promise<boolean> {
    return this.mutate(() => []);
  }

  /** Recharge le panier depuis l'API (après une confirmation ou une suppression faite ailleurs). */
  refresh(): Promise<void> {
    if (!this.authService.isAuthenticated) return Promise.resolve();
    return this.enqueue(async () => {
      try {
        if (!(await this.resolveBasket())) this.reset();
      } catch (err) {
        this.showError(err, 'Votre panier n\'a pas pu être chargé.');
      }
    });
  }

  /**
   * Prépare la réservation pour « Réserver » : demande la connexion si besoin,
   * crée le panier en base s'il n'existe pas encore et renvoie son identifiant.
   */
  checkout(returnUrl: string): Promise<string | null> {
    if (!this.authService.isAuthenticated) {
      this.authService.login(returnUrl);
      return Promise.resolve(null);
    }
    return this.enqueue(async () => {
      const id = await this.resolveBasket();
      if (id) return id;
      if (!this.state().length) return null;
      return (await this.createBasket(this.state())) ? this.basketId() : null;
    });
  }

  /**
   * Applique un changement au panier. Connecté, le changement porte toujours sur la réservation Basket
   * actuelle de l'API (relue juste avant) : jamais sur une copie locale périmée.
   */
  private mutate(change: (items: CartItem[]) => CartItem[]): Promise<boolean> {
    if (!this.authService.isAuthenticated) {
      this.state.set(change(this.state()));
      return Promise.resolve(true);
    }

    return this.enqueue(async () => {
      let id: string | null = null;
      try {
        id = await this.resolveBasket();
        const next = change(this.state());
        if (!id) {
          return next.length ? await this.createBasket(next) : (this.state.set([]), true);
        }
        if (!next.length) {
          await firstValueFrom(this.reservationService.delete(id));
          this.reset();
          return true;
        }
        await firstValueFrom(this.reservationService.updateBasket(id, this.payload(next, this.dates()!)));
        await this.load(id);
        return true;
      } catch (err) {
        this.showError(err, 'Le panier n\'a pas pu être mis à jour.');
        if (id) await this.load(id).catch(() => this.reset());
        return false;
      }
    });
  }

  /** Pointe le panier sur la réservation Basket existante de l'utilisateur et charge son contenu. */
  private async resolveBasket(): Promise<string | null> {
    const id = await firstValueFrom(this.reservationService.getBasketId());
    if (!id) {
      // Plus de panier en base (confirmé ou supprimé ailleurs) : on repart d'un panier vide.
      if (this.basketId()) this.reset();
      return null;
    }
    this.basketId.set(id);
    await this.load(id);
    return id;
  }

  private async createBasket(items: CartItem[]): Promise<boolean> {
    const dates = this.dates() ?? defaultDates();
    this.dates.set(dates);

    try {
      const created = await firstValueFrom(this.reservationService.createBasket(this.payload(items, dates)));
      this.basketId.set(created.Id!);
      await this.load(created.Id!);
      return true;
    } catch (err) {
      this.showError(err, 'Le panier n\'a pas pu être créé.');
      return false;
    }
  }

  // Au chargement et après chaque navigation (connexion, déconnexion), on aligne le panier sur l'API.
  private sync(): void {
    const user = this.authService.isAuthenticated ? this.authService.currentUser.email || 'user' : null;
    if (user === this.syncedUser) return;
    this.syncedUser = user;

    if (!user) {
      this.reset();
      return;
    }

    this.enqueue(async () => {
      const pending = this.state();
      try {
        const id = await firstValueFrom(this.reservationService.getBasketId());
        if (!id) return;
        this.basketId.set(id);
        await this.load(id);
        if (pending.length) {
          // Articles ajoutés avant la connexion : on les fusionne dans le panier existant.
          const merged = [...this.state()];
          for (const item of pending) {
            const line = merged.find((current) => current.Id === item.Id && current.Type === item.Type);
            if (line) line.Quantity += item.Quantity;
            else merged.push(item);
          }
          await firstValueFrom(this.reservationService.updateBasket(id, this.payload(merged, this.dates()!)));
          await this.load(id);
        }
      } catch (err) {
        this.showError(err, 'Votre panier n\'a pas pu être chargé.');
      }
    });
  }

  private async load(id: string): Promise<void> {
    const reservation = await firstValueFrom(this.reservationService.getById(id));
    if (!reservation) {
      this.reset();
      return;
    }
    this.dates.set({ start: new Date(reservation.StartDate), end: new Date(reservation.EndDate) });
    this.state.set(this.toItems(reservation));
  }

  private toItems(reservation: ReservationDetailsDto): CartItem[] {
    return [
      ...(reservation.Packs ?? []).map((line) => ({
        Id: line.PackId,
        Type: 'Pack' as const,
        Reference: line.Pack?.Reference ?? '',
        Name: line.Pack?.Name ?? 'Pack',
        UnitPrice: line.UnitPriceAtTimeOfBooking,
        Quantity: line.Quantity,
      })),
      ...(reservation.Equipments ?? []).map((line) => ({
        Id: line.EquipmentId,
        Type: 'Equipment' as const,
        Reference: line.Equipment?.Reference ?? '',
        Name: line.Equipment?.Name ?? 'Équipement',
        UnitPrice: line.UnitPriceAtTimeOfBooking,
        Quantity: line.Quantity,
      })),
    ];
  }

  private payload(items: CartItem[], dates: BasketDates): BasketPayload {
    return {
      StartDate: dates.start,
      EndDate: dates.end,
      Packs: items.filter((item) => item.Type === 'Pack').map((item) => ({ PackId: item.Id, Quantity: item.Quantity })),
      Equipments: items
        .filter((item) => item.Type === 'Equipment')
        .map((item) => ({ EquipmentId: item.Id, Quantity: item.Quantity })),
      Services: [],
    };
  }

  private reset(): void {
    this.state.set([]);
    this.basketId.set(null);
    this.dates.set(null);
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(() => {
      this.busy.set(true);
      return task();
    });
    this.queue = run.catch(() => undefined).finally(() => this.busy.set(false));
    return run;
  }

  private showError(err: any, fallback: string): void {
    this.toastService.error(err?.error?.title || 'Panier', err?.error?.detail || fallback, err?.status, 5000);
  }
}
