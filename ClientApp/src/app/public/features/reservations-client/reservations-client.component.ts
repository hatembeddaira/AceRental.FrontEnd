import { StatusLabelPipe } from '../../../shared/pipes/status-label.pipe';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { AfterViewInit, Component, ElementRef, OnInit, ViewChild, inject } from '@angular/core';
import { MatSort, Sort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { RouterModule, Router } from '@angular/router';
import { ReservationService } from '../../../services/reservation.service';
import { ReservationDetailsDto } from '../../../interfaces/reservation-details-dto';
import { DatePipe } from '@angular/common';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { fromEvent } from 'rxjs/internal/observable/fromEvent';
import { debounceTime } from 'rxjs/internal/operators/debounceTime';
import { distinctUntilChanged } from 'rxjs/internal/operators/distinctUntilChanged';
import { tap } from 'rxjs/internal/operators/tap';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { AuthService } from '../../../core/auth.service';
@Component({
  selector: 'app-reservations-client',
  imports: [
    StatusLabelPipe,
    MatTableModule,
    MatSortModule,
    RouterModule,
    DatePipe,
    MatProgressSpinnerModule,
    MatInputModule,
    MatFormFieldModule,
  ],
  templateUrl: './reservations-client.component.html',
  styleUrl: './reservations-client.component.css',
})
export class ReservationsClientComponent implements OnInit, AfterViewInit {
  private _liveAnnouncer = inject(LiveAnnouncer);
  private readonly authService = inject(AuthService);
  displayedColumns: string[] = [
    'ReservationNumber',
    'StartDate',
    'EndDate',
    'TotalTTC',
    'LogisticStatus',
    'FinancialStatus',
  ];
  dataSource = new MatTableDataSource<ReservationDetailsDto>([]);
  @ViewChild('input') input: ElementRef | undefined;
  @ViewChild(MatSort) sort: MatSort | undefined;

  readonly isClient = this.authService.isClient;
  constructor(
    private reservationService: ReservationService,
    private router: Router,
  ) {
    this.setupFilterPredicate();
  }

  setupFilterPredicate() {
    this.dataSource.filterPredicate = (data: ReservationDetailsDto, filter: string) => {
      const filterValue = filter.toLowerCase();
      return Object.values(data).some((value) => {
        if (value === null || value === undefined) return false;
        if (typeof value === 'object') {
          return Object.values(value).some((v) => String(v).toLowerCase().includes(filterValue));
        }
        return String(value).toLowerCase().includes(filterValue);
      });
    };
  }
  getData() {
    this.reservationService.get(this.ownerFilter()).subscribe({
      next: (obj) => {
        this.dataSource.data = obj;
      },
      error: (err) => console.error(err),
    });
  }

  // Un client voit toutes les réservations à son nom, quel qu'en soit le créateur, sauf celles supprimées ;
  // les autres utilisateurs voient les réservations qu'ils ont créées, supprimées comprises.
  private ownerFilter(): string {
    const user = this.authService.currentUser;
    const quote = (value: string) => `'${value.replace(/'/g, "''")}'`;
    return this.authService.isClient
      ? `tolower(Client/Email) eq ${quote(user.email.toLowerCase())}`
      : `CreatedBy eq ${quote(user.id)}`;
  }
  ngOnInit(): void {
    this.getData();
  }
  ngAfterViewInit() {
    this.dataSource.sort = this.sort;
    fromEvent(this.input?.nativeElement, 'keyup')
      .pipe(
        debounceTime(150),
        distinctUntilChanged(),
        tap(() => {
          const filterValue = this.input?.nativeElement.value || '';
          this.dataSource.filter = filterValue;
        }),
      )
      .subscribe();
  }

  announceSortChange(sortState: Sort) {
    if (sortState.direction) {
      this._liveAnnouncer.announce(`Sorted ${sortState.direction}ending`);
    } else {
      this._liveAnnouncer.announce('Sorting cleared');
    }
  }
  onRowClicked(row: any) {
    const urlTree = this.router.createUrlTree(['/reservation/', row.Id]);
    const url = this.router.serializeUrl(urlTree);
    window.open(window.location.origin + url, '_blank');
  }
}
