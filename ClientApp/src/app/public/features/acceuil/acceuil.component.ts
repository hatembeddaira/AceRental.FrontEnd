import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AlbumGalleryComponent } from '../../../shared/album-gallery/album-gallery.component';
import {
  CONTACT_ADDRESS,
  CONTACT_EMAIL,
  CONTACT_MAP_URL,
  CONTACT_PHONE,
  CONTACT_PHONE_LABEL,
} from '../../../shared/site-info';
import {
  EVENT_TYPES,
  FEATURED_PACKS,
  PROMO,
  REALISATIONS,
  SERVICES,
  STEPS,
  TRUST_ITEMS,
} from './acceuil.data';
import { NewsletterFormComponent } from '../../../shared/newsletter-form/newsletter-form.component';
import { PackCardComponent } from '../../../shared/pack-card/pack-card.component';

@Component({
  selector: 'app-acceuil.component',
  imports: [RouterLink, AlbumGalleryComponent, NewsletterFormComponent, PackCardComponent],
  templateUrl: './acceuil.component.html',
  styleUrl: './acceuil.component.css',
})
export class AcceuilComponent {
  private readonly router = inject(Router);

  readonly eventTypes = EVENT_TYPES;
  readonly trustItems = TRUST_ITEMS;
  readonly services = SERVICES;
  readonly packs = FEATURED_PACKS;
  readonly promo = PROMO;
  readonly steps = STEPS;
  readonly phone = CONTACT_PHONE;
  readonly phoneLabel = CONTACT_PHONE_LABEL;
  readonly email = CONTACT_EMAIL;
  readonly address = CONTACT_ADDRESS;
  readonly mapUrl = CONTACT_MAP_URL;

  readonly eventType = signal('');
  readonly start = signal('');
  readonly end = signal('');
  readonly guests = signal('');
  readonly city = signal('');

  readonly realisationFilter = signal('Tous');
  readonly realisationFilters = ['Tous', ...new Set(REALISATIONS.map((r) => r.type))];
  readonly realisations = computed(() =>
    this.realisationFilter() === 'Tous'
      ? REALISATIONS
      : REALISATIONS.filter((r) => r.type === this.realisationFilter()),
  );

  readonly today = new Date().toISOString().slice(0, 10);

  selectEventType(type: string): void {
    this.eventType.set(this.eventType() === type ? '' : type);
  }

  setStart(value: string): void {
    this.start.set(value);
    if (this.end() && this.end() < value) this.end.set(value);
  }

  // Les critères sont transmis en paramètres d'URL pour être repris par le futur configurateur.
  search(event: Event): void {
    event.preventDefault();
    const criteria = {
      evenement: this.eventType(),
      du: this.start(),
      au: this.end(),
      invites: this.guests(),
      ville: this.city().trim(),
    };
    const queryParams = Object.fromEntries(Object.entries(criteria).filter(([, value]) => value));
    void this.router.navigate(['/sonorisation'], { queryParams });
  }
}
