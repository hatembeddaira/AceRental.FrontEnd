import { Component, OnInit, PLATFORM_ID, WritableSignal, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EquipmentsDto } from '../../../../../interfaces/equipment-dto';
import { PackDetailsDto } from '../../../../../interfaces/pack-details-dto';
import { BootstrapToastService } from '../../../../../services/bootstrap-toast.service';
import { CartItemType, CartService } from '../../../../../services/cart.service';
import { EquipmentService } from '../../../../../services/equipment.service';
import { PackService } from '../../../../../services/pack.service';
import { PaginationComponent } from '../../../../../shared/pagination/pagination.component';
import { CONTACT_PHONE, CONTACT_PHONE_LABEL } from '../../../../../shared/site-info';

type LoadStatus = 'loading' | 'ready' | 'error';

const ALL_CATEGORIES = 'Tous';
const PAGE_SIZE = 8;
// Exemple de promotion côté front uniquement, en attendant les données de l'API.
const DEMO_DISCOUNT_PERCENT = 20;

const pageOf = <T>(items: T[], page: number): T[] => items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
const pageCountOf = (items: unknown[]): number => Math.max(1, Math.ceil(items.length / PAGE_SIZE));

const CATEGORY_ICONS: Record<string, string> = {
  Son: 'bi-speaker',
  Lumiere: 'bi-lightbulb',
  Structure: 'bi-bricks',
  Vidéo: 'bi-camera-video',
};

@Component({
  selector: 'app-sonorisation.component',
  imports: [RouterLink, PaginationComponent],
  templateUrl: './sonorisation.component.html',
  styleUrl: './sonorisation.component.css',
})
export class SonorisationComponent implements OnInit {
  private readonly equipmentService = inject(EquipmentService);
  private readonly packService = inject(PackService);
  private readonly cartService = inject(CartService);
  private readonly toastService = inject(BootstrapToastService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly phone = CONTACT_PHONE;
  readonly phoneLabel = CONTACT_PHONE_LABEL;

  readonly packs = signal<PackDetailsDto[]>([]);
  readonly packsStatus = signal<LoadStatus>('loading');
  readonly equipments = signal<EquipmentsDto[]>([]);
  readonly equipmentsStatus = signal<LoadStatus>('loading');
  readonly selectedCategory = signal(ALL_CATEGORIES);
  readonly categories = computed(() => [
    ALL_CATEGORIES,
    ...new Set(this.equipments().map((equipment) => equipment.Category).filter(Boolean)),
  ]);
  readonly filteredEquipments = computed(() =>
    this.selectedCategory() === ALL_CATEGORIES
      ? this.equipments()
      : this.equipments().filter((equipment) => equipment.Category === this.selectedCategory()),
  );

  readonly packPage = signal(1);
  readonly packPageCount = computed(() => pageCountOf(this.packs()));
  readonly pagedPacks = computed(() => pageOf(this.packs(), this.packPage()));
  readonly equipmentPage = signal(1);
  readonly equipmentPageCount = computed(() => pageCountOf(this.filteredEquipments()));
  readonly pagedEquipments = computed(() => pageOf(this.filteredEquipments(), this.equipmentPage()));

  // Démo : le premier pack et un équipement sur quatre sont affichés en promotion.
  private readonly promoIds = computed(
    () =>
      new Set([
        ...this.packs().slice(0, 1).map((pack) => pack.Id),
        ...this.equipments()
          .filter((_, index) => index % 4 === 0)
          .map((equipment) => equipment.Id),
      ]),
  );
  readonly discountPercent = DEMO_DISCOUNT_PERCENT;

  readonly conditions = [
    { icon: 'bi-clock', text: 'Prix pour une prestation de 4 h maximum.' },
    { icon: 'bi-file-earmark-text', text: 'Au-delà de 4 h ou pour un besoin spécifique : sur devis.' },
    { icon: 'bi-truck', text: 'Livraison gratuite dans un rayon de 20 km, installation incluse.' },
    { icon: 'bi-credit-card', text: '30 % à la réservation, le solde avant 24 h.' },
  ];

  // La page est pré-rendue au build : le catalogue n'est chargé que dans le navigateur.
  ngOnInit(): void {
    if (!this.isBrowser) return;

    this.packService.get().subscribe({
      next: (packs) => {
        this.packs.set([...packs].sort((a, b) => a.Name.localeCompare(b.Name, 'fr')));
        this.packsStatus.set('ready');
      },
      error: () => this.packsStatus.set('error'),
    });

    this.equipmentService.get().subscribe({
      next: (equipments) => {
        this.equipments.set(
          [...equipments].sort((a, b) => a.Name.localeCompare(b.Name, 'fr')),
        );
        this.equipmentsStatus.set('ready');
      },
      error: () => this.equipmentsStatus.set('error'),
    });
  }

  selectCategory(category: string): void {
    this.selectedCategory.set(category);
    this.equipmentPage.set(1);
  }

  changePage(page: WritableSignal<number>, value: number, sectionTitle: HTMLElement): void {
    page.set(value);
    sectionTitle.scrollIntoView({ block: 'start' });
  }

  categoryIcon(category: string): string {
    return CATEGORY_ICONS[category] ?? 'bi-box-seam';
  }

  isPromo(id: string): boolean {
    return this.promoIds().has(id);
  }

  priceOf(product: EquipmentsDto | PackDetailsDto): number {
    const price = Number(product.DailyPriceHT) || 0;
    return this.isPromo(product.Id) ? Math.round(price * (100 - DEMO_DISCOUNT_PERCENT)) / 100 : price;
  }

  async addToCart(type: CartItemType, product: EquipmentsDto | PackDetailsDto): Promise<void> {
    const added = await this.cartService.add({
      Id: product.Id,
      Type: type,
      Reference: product.Reference,
      Name: product.Name,
      UnitPrice: this.priceOf(product),
    });
    if (added) {
      this.toastService.success('Panier', `${product.Name} a été ajouté au panier.`, 3000);
    }
  }
}
