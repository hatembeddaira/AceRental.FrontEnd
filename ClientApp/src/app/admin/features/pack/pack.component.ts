import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ReservationItemDto } from '../../../interfaces/reservation-item-dto';
import { BootstrapToastService } from '../../../services/bootstrap-toast.service';
import { EquipmentService } from '../../../services/equipment.service';
import { PackService } from '../../../services/pack.service';
import { ServiceService } from '../../../services/service.service';
import {
  ItemOption,
  ItemRow,
  ItemsTableComponent,
} from '../../../shared/items-table/items-table.component';

@Component({
  selector: 'app-pack',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    RouterLink,
    ItemsTableComponent,
  ],
  templateUrl: './pack.component.html',
  styleUrl: './pack.component.css',
})
export class PackComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly packService = inject(PackService);
  private readonly equipmentService = inject(EquipmentService);
  private readonly toast = inject(BootstrapToastService);

  readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';
  readonly isCreating = !this.id;
  readonly saving = signal(false);
  readonly products = signal<ItemOption[]>([]);
  readonly rows = signal<ItemRow[]>([]);

  searchProduct = new FormControl('');
  top5Product: ReservationItemDto[] = [];

  // La liste chargée par initlstProduct alimente aussi le tableau (recherche et ajout).
  private _lstProduct: ReservationItemDto[] = [];
  get lstProduct(): ReservationItemDto[] {
    return this._lstProduct;
  }
  set lstProduct(value: ReservationItemDto[]) {
    this._lstProduct = value;
    this.products.set(value);
  }

  readonly form = new FormGroup({
    reference: new FormControl('', { nonNullable: true, validators: Validators.required }),
    name: new FormControl('', { nonNullable: true, validators: Validators.required }),
    description: new FormControl('', { nonNullable: true }),
    dailyPriceHT: new FormControl(0, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0)],
    }),
  });

  initlstProduct() {
    this.equipmentService.get().subscribe({
      next: (equipments) => {
        this.lstProduct = [
          ...equipments.map((equipment) => ({
            Id: equipment.Id.toString(),
            Reference: equipment.Reference,
            Name: equipment.Name,
            UnitPrice: equipment.DailyPriceHT,
            IsDailyPrice: true,
            Type: 'Equipment' as const,
          })),
        ];

        this.top5Product = this.lstProduct.slice(0, 5);
      },
      error: (err) => {
        console.error('Erreur loading items', err);
        const errorMessage =
          err?.error?.detail || err?.message || 'Erreur lors du chargement des articles';
        const errorTitle = err?.error?.title || err?.statusText || 'Erreur';
        this.toast.error(errorTitle, errorMessage, err.status, 5000);
      },
    });

    this.searchProduct.valueChanges.subscribe((value) => {
      this.top5Product = this.getFilteredProducts(value);
    });
  }

  getFilteredProducts(query: string | null): ReservationItemDto[] {
    const value = String(query || '').toLowerCase();
    return this.lstProduct
      .filter(
        (item) =>
          item.Reference?.toLowerCase().includes(value) ||
          item.Name?.toLowerCase().includes(value) ||
          item.Type?.toLowerCase().includes(value),
      )
      .slice(0, 5);
  }

  ngOnInit(): void {
    this.initlstProduct();

    if (this.isCreating) return;

    this.packService.getById(this.id).subscribe({
      next: (pack) => {
        if (!pack) {
          this.toast.error('Pack', 'Pack introuvable.', 404);
          void this.router.navigate(['/backoffice/packs']);
          return;
        }
        this.form.patchValue({
          reference: pack.Reference,
          name: pack.Name,
          description: pack.Description ?? '',
          dailyPriceHT: pack.DailyPriceHT,
        });
        this.rows.set(
          (pack.Items ?? []).map((item) => {
            const unitPrice = item.Equipment?.DailyPriceHT ?? 0;
            return {
              Id: item.EquipmentId,
              Reference: item.Equipment?.Reference ?? item.EquipmentId,
              Name: item.Equipment?.Name ?? '',
              Type: 'Equipment',
              UnitPrice: unitPrice,
              Quantity: item.Quantity,
              TotalHT: unitPrice * item.Quantity,
            };
          }),
        );
      },
      error: () => this.toast.error('Pack', 'Impossible de charger le pack.', 500),
    });
  }

  // Le prix du pack suit le total des équipements à chaque modification du tableau.
  // Il reste modifiable, et un pack existant garde son prix enregistré tant que le tableau n'est pas touché.
  onRowsChange(rows: ItemRow[]): void {
    this.rows.set(rows);
    const total = rows.reduce((sum, row) => sum + row.TotalHT, 0);
    this.form.controls.dailyPriceHT.setValue(Math.round(total * 100) / 100);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (!this.rows().length) {
      this.toast.error('Pack', 'Ajoutez au moins un équipement au pack.', 422);
      return;
    }

    const { reference, name, description, dailyPriceHT } = this.form.getRawValue();
    const payload = {
      reference,
      name,
      description,
      dailyPriceHT,
      items: this.rows().map((row) => ({ equipmentId: row.Id, quantity: row.Quantity })),
    };

    this.saving.set(true);
    const request = this.isCreating
      ? this.packService.create(payload)
      : this.packService.update(this.id, payload);

    request.subscribe({
      next: () => {
        this.toast.success('Pack', this.isCreating ? 'Pack créé.' : 'Pack mis à jour.');
        void this.router.navigate(['/backoffice/packs']);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.toast.error('Pack', this.errorMessage(error), error.status);
      },
    });
  }

  hasError(controlName: string, error: string): boolean {
    const control = this.form.get(controlName);
    return !!control && control.hasError(error) && (control.dirty || control.touched);
  }

  private errorMessage(error: HttpErrorResponse): string {
    switch (error.status) {
      case 404:
        return 'Pack introuvable.';
      case 409:
        return "Le stock est insuffisant pour l'un des équipements.";
      case 422:
        return 'Les informations saisies sont invalides.';
      default:
        return "Le pack n'a pas pu être enregistré.";
    }
  }
}
