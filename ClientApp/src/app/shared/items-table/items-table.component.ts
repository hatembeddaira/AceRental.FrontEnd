import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Component, computed, effect, inject, input, model, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSort, MatSortModule, Sort } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';

export interface ItemOption {
  Id: string;
  Reference: string;
  Name: string;
  Type: string;
  UnitPrice: number;
}

export interface ItemRow extends ItemOption {
  Quantity: number;
  TotalHT: number;
}

// Tableau de lignes (recherche, ajout, quantité, prix) identique à celui de la page Réservation.
@Component({
  selector: 'app-items-table',
  imports: [
    FormsModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatAutocompleteModule,
    MatTableModule,
    MatSortModule,
  ],
  templateUrl: './items-table.component.html',
  styleUrl: './items-table.component.css',
})
export class ItemsTableComponent {
  private readonly liveAnnouncer = inject(LiveAnnouncer);

  readonly products = input<ItemOption[]>([]);
  readonly rows = model<ItemRow[]>([]);
  readonly priceEditable = input(true);

  readonly displayedColumns = ['Reference', 'Name', 'Quantity', 'UnitPrice', 'Type', 'TotalHT', 'Delete'];
  readonly dataSource = new MatTableDataSource<ItemRow>([]);
  readonly sort = viewChild(MatSort);

  readonly search = new FormControl<string | ItemOption>('', { nonNullable: true });
  readonly selected = signal<ItemOption | null>(null);

  private readonly query = toSignal(this.search.valueChanges, { initialValue: '' });
  readonly suggestions = computed(() => {
    const query = this.query();
    const text = (typeof query === 'string' ? query : query.Reference).toLowerCase();
    return this.products()
      .filter(
        (item) =>
          item.Reference?.toLowerCase().includes(text) ||
          item.Name?.toLowerCase().includes(text) ||
          item.Type?.toLowerCase().includes(text),
      )
      .slice(0, 5);
  });

  constructor() {
    effect(() => {
      this.dataSource.data = this.rows();
    });
    effect(() => {
      this.dataSource.sort = this.sort() ?? null;
    });
  }

  display(option: ItemOption | string | null): string {
    return typeof option === 'string' ? option : (option?.Reference ?? '');
  }

  select(option: ItemOption): void {
    this.selected.set(option);
  }

  add(): void {
    const item = this.selected();
    if (!item) return;

    const existing = this.rows().find((row) => row.Id === item.Id);
    if (existing) {
      existing.Quantity += 1;
      this.updateRow(existing);
    } else {
      this.rows.set([...this.rows(), { ...item, Quantity: 1, TotalHT: item.UnitPrice }]);
    }
    this.selected.set(null);
    this.search.setValue('');
  }

  remove(row: ItemRow): void {
    this.rows.set(this.rows().filter((item) => item.Id !== row.Id));
  }

  updateRow(row: ItemRow): void {
    row.Quantity = Math.max(1, Math.floor(Number(row.Quantity)) || 1);
    row.TotalHT = row.Quantity * row.UnitPrice;
    this.rows.set([...this.rows()]);
  }

  announceSortChange(sortState: Sort): void {
    this.liveAnnouncer.announce(sortState.direction ? `Sorted ${sortState.direction}ending` : 'Sorting cleared');
  }
}
