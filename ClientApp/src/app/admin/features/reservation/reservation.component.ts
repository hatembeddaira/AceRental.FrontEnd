import { StatusLabelPipe } from '../../../shared/pipes/status-label.pipe';
import { ReservationTimelineComponent } from '../../../shared/reservation-timeline/reservation-timeline.component';
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  OnInit,
  signal,
  ViewChild,
} from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { provideNativeDateAdapter, MAT_DATE_LOCALE } from '@angular/material/core';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { concatMap } from 'rxjs/operators';
import { ReservationService } from '../../../services/reservation.service';
import { CommonModule, formatDate } from '@angular/common';
import { ReservationDetailsDto } from '../../../interfaces/reservation-details-dto';
import { ReservationServicesDto } from '../../../interfaces/reservation-services-dto';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { MatSort, Sort, MatSortModule } from '@angular/material/sort';
import { Workflow } from '../../../Enum/workflow';
import { FinancialStatus } from '../../../Enum/financial-status';
import { LogisticStatus } from '../../../Enum/logistic-status';
import { PackService } from '../../../services/pack.service';
import { EquipmentService } from '../../../services/equipment.service';
import { ServiceService } from '../../../services/service.service';
import { ReservationItemDto } from '../../../interfaces/reservation-item-dto';
import { ReservationDetailItem } from '../../../interfaces/reservation-detail-item';
import { ReservationPacksDto } from '../../../interfaces/reservation-packs-dto';
import { ReservationEquipmentsDto } from '../../../interfaces/reservation-equipments-dto';
import { BootstrapToastService } from '../../../services/bootstrap-toast.service';
import { ClientService } from '../../../services/client.service';
import { ClientDto } from '../../../interfaces/client-dto';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { ServiceType } from '../../../Enum/service-type';
import { AuthService } from '../../../core/auth.service';
import { CartService } from '../../../services/cart.service';
import { MatDialog } from '@angular/material/dialog';
import { DevisDialogData, DevisViewerComponent } from '../devis/devis-viewer/devis-viewer.component';
import { PaymentService } from '../../../services/payment.service';
import { ReservationAction, toReservationActions } from '../../../shared/reservation-actions';
import { NextStatuses } from '../../../services/reservation.service';

@Component({
  selector: 'app-reservation.component',
  providers: [{ provide: MAT_DATE_LOCALE, useValue: 'fr-FR' }, provideNativeDateAdapter()],
  imports: [
    StatusLabelPipe,
    ReservationTimelineComponent,
    MatFormFieldModule,
    MatDatepickerModule,
    FormsModule,
    MatInputModule,
    MatAutocompleteModule,
    ReactiveFormsModule,
    RouterModule,
    CommonModule,
    MatTableModule,
    MatSortModule,
    MatButtonToggleModule,
  ],
  templateUrl: './reservation.component.html',
  styleUrl: './reservation.component.css',
})
export class ReservationComponent implements OnInit {
  public readonly FinancialStatus = FinancialStatus;
  public readonly LogisticStatus = LogisticStatus;
  public readonly Workflow = Workflow;

  id!: string;
  isCreatingMode: boolean = false;
  hideSingleSelectionIndicator = signal(true);
  reservation = signal<any>(null);
  reservationService: ReservationService;
  packService: PackService;
  equipmentService: EquipmentService;
  serviceService: ServiceService;
  clientService: ClientService;
  transportInclus: boolean = false;
  private _liveAnnouncer = inject(LiveAnnouncer);
  private toastService = inject(BootstrapToastService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly cartService = inject(CartService);
  private readonly dialog = inject(MatDialog);
  private readonly paymentService = inject(PaymentService);
  /** Action de statut en cours : boutons désactivés. */
  actionPending = false;
  readonly fromCart: boolean;
  readonly isClient = this.authService.isClient;
  displayedColumns: string[] = [
    'Reference',
    'Name',
    'Quantity',
    'UnitPrice',
    'Type',
    'TotalHT',
    'Delete',
  ];
  dataSource = new MatTableDataSource<ReservationDetailItem>([]);
  @ViewChild('input') input: ElementRef | undefined;
  @ViewChild(MatSort) sort: MatSort | undefined;

  searchProduct = new FormControl('');
  lstProduct: ReservationItemDto[] = [];
  top5Product: ReservationItemDto[] = [];
  selectedItem: ReservationItemDto | null = null;

  searchClient = new FormControl('');
  lstClients: ClientDto[] = [];
  top5Clients: ClientDto[] = [];
  selectedClient: ClientDto | undefined;

  newQuantity = 1;
  newUnitPrice = 0;
  addedItems: ReservationDetailItem[] = [];

  // num = new FormControl(1);
  readonly range = new FormGroup({
    start: new FormControl<Date | null>(null),
    end: new FormControl<Date | null>(null),
    startTime: new FormControl<string | null>(null),
    endTime: new FormControl<string | null>(null),
  });

  constructor(
    private cdRef: ChangeDetectorRef,
    route: ActivatedRoute,
    private _reservationService: ReservationService,
    private _packService: PackService,
    private _equipmentService: EquipmentService,
    private _serviceService: ServiceService,
    private _clientService: ClientService,
  ) {
    this.id = route.snapshot.paramMap.get('id') || '';
    this.fromCart = !this.id && route.snapshot.queryParamMap.has('panier');
    this.reservationService = _reservationService;
    this.packService = _packService;
    this.equipmentService = _equipmentService;
    this.serviceService = _serviceService;
    this.clientService = _clientService;

    // this.setupFilterPredicate();
  }

  ngOnInit(): void {
    this.initlstProduct();
    this.initLstClient();
    this.loadReservation();

    console.log('this.reservation()', this.reservation());
    console.log('isCreatingMode:', this.isCreatingMode);
  }

  plus(item: any) {
    item.Quantity = Number(item.Quantity) + 1;
    this.calculeMontantTotale();
  }
  moins(item: any) {
    item.Quantity = Math.max(1, Number(item.Quantity) - 1);
    this.calculeMontantTotale();
  }
  onLivraisonInclusChecked(event: Event) {
    this.transportInclus = (event.target as HTMLInputElement).checked;

    console.log(' livraisonInclusChecked =', this.transportInclus);
  }

  // Recalcule les totaux affichés à partir des lignes du tableau (le back les recalcule à l'enregistrement).
  calculeMontantTotale(): void {
    const items: ReservationDetailItem[] = this.dataSource.data;
    const totalHT = items.reduce((total, item) => total + (Number(item.TotalHT) || 0), 0);
    const roundedHT = Math.round(totalHT * 100) / 100;
    const tva = Number(this.reservation()?.TVA) || 0;

    this.reservation.update((reservation) =>
      reservation
        ? {
            ...reservation,
            TotalHT: roundedHT,
            TotalTTC: Math.round(roundedHT * (1 + tva) * 100) / 100,
          }
        : reservation,
    );
  }

  initLstClient() {
    this._clientService.get().subscribe({
      next: (clients) => {
        this.lstClients = clients;
        this.top5Clients = this.top5Clients.slice(0, 5);
      },
      error: (err) => {
        console.error('Erreur loading items', err);
        const errorMessage =
          err?.error?.detail || err?.message || 'Erreur lors du chargement des clients';
        const errorTitle = err?.error?.title || err?.statusText || 'Erreur';
        this.toastService.error(errorTitle, errorMessage, err.status, 5000);
      },
    });

    this.searchClient.valueChanges.subscribe((value) => {
      this.top5Clients = this.getFilteredClients(value);
    });
  }

  initlstProduct() {
    forkJoin({
      packs: this._packService.get(),
      equipments: this._equipmentService.get(),
      services: this._serviceService.get(),
    }).subscribe({
      next: ({ packs, equipments, services }) => {
        this.lstProduct = [
          ...packs.map((pack) => ({
            Id: pack.Id,
            Reference: pack.Reference,
            Name: pack.Name,
            UnitPrice: pack.DailyPriceHT,
            IsDailyPrice: true,
            Type: 'Pack' as const,
          })),
          ...equipments.map((equipment) => ({
            Id: equipment.Id.toString(),
            Reference: equipment.Reference,
            Name: equipment.Name,
            UnitPrice: equipment.DailyPriceHT,
            IsDailyPrice: true,
            Type: 'Equipment' as const,
          })),
          ...services.map((service) => ({
            Id: service.Id,
            Reference: service.Reference,
            Name: service.Name,
            UnitPrice: service.DailyPriceHT,
            IsDailyPrice: service.IsDailyPrice,
            Type: 'Service' as const,
          })),
        ];

        this.top5Product = this.lstProduct.slice(0, 5);
      },
      error: (err) => {
        console.error('Erreur loading items', err);
        const errorMessage =
          err?.error?.detail || err?.message || 'Erreur lors du chargement des articles';
        const errorTitle = err?.error?.title || err?.statusText || 'Erreur';
        this.toastService.error(errorTitle, errorMessage, err.status, 5000);
      },
    });

    this.searchProduct.valueChanges.subscribe((value) => {
      this.top5Product = this.getFilteredProducts(value);
    });
  }

  initReservation() {
    let client: ClientDto = {
      ClientNumber: '',
      RaisonSociale: '',
      FirstName: '',
      LastName: '',
      Email: '',
      Password: '',
      Civilite: 'H',
      TelNumber: '',
      PhoneNumber: '',
      Address: '',
      ComplementAdresse: '',
      PostalCode: 0,
      City: '',
      CreateAt: new Date(),
    };
    let res: ReservationDetailsDto = {
      Id: '',
      StartDate: new Date(),
      EndDate: new Date(),
      FinancialStatus: FinancialStatus.Unpaid,
      LogisticStatus: LogisticStatus.Draft,
      // L'API échange les enums en texte : le sélecteur de workflow travaille donc sur 'B2C' / 'B2B'.
      Workflow: 'B2B' as unknown as Workflow,
      TotalHT: 0,
      TVA: 0,
      TotalTTC: 0,
      ClientId: this.selectedClient?.Id || client?.Id || '',
      Client: this.selectedClient || client,
      CurrentVersion: 1,
      Equipments: [],
      Packs: [],
      Services: [],
    };
    this.reservation.set(res);
    // this.initlstProduct();
    this.dataSource.data = this.createDetailItems(res);
  }
  loadReservation() {
    if (!this.id) {
      this.isCreatingMode = true;
      this.initReservation();
    } else {
      this.reservationService.getById(this.id).subscribe({
        next: (obj) => {
          if (!obj) {
            this.toastService.error('Erreur', 'Reservation introuvable.', 204, 5000);
            throw new Error('Reservation introuvable.');
          }

          console.log('Response from API:', obj);
          this.reservation.set(obj);
          this.range.setValue({
            start: new Date(obj.StartDate),
            end: new Date(obj.EndDate),
            startTime:
              new Date(obj.StartDate)?.getHours()?.toString().padStart(2, '0') +
              ':' +
              new Date(obj.StartDate)?.getMinutes()?.toString().padStart(2, '0'),
            endTime:
              new Date(obj.EndDate)?.getHours()?.toString().padStart(2, '0') +
              ':' +
              new Date(obj.EndDate)?.getMinutes()?.toString().padStart(2, '0'),
          });
          this.transportInclus =
            obj?.Services.some(
              (s: ReservationServicesDto) =>
                s.Service!.Type.toString() === ServiceType[ServiceType.Transport],
            ) || false;

          this.dataSource.data = this.createDetailItems(obj);
          this.calculeMontantTotale();
          this.loadNextStatuses(obj);
        },
        error: (err) => {
          console.error(err);
          const errorMessage =
            err?.error?.detail || err?.message || 'Erreur lors du chargement de la réservation';
          const errorTitle = err?.error?.title || err?.statusText || 'Erreur';
          this.toastService.error(errorTitle, errorMessage, err.status, 5000);
        },
      });
    }
  }
  createDetailItems(reservation: ReservationDetailsDto): ReservationDetailItem[] {
    const items: ReservationDetailItem[] = [];

    reservation.Packs?.forEach((pack) => {
      items.push({
        Id: pack.Pack?.Id || pack.PackId,
        Reference: pack.Pack?.Reference ?? pack.PackId,
        Name: pack.Pack?.Name ?? '',
        Quantity: pack.Quantity,
        UnitPrice: pack.UnitPriceAtTimeOfBooking,
        Type: 'Pack',
        TotalHT: pack.UnitPriceAtTimeOfBooking * pack.Quantity,
      });
    });

    reservation.Equipments?.forEach((equipment) => {
      items.push({
        Id: equipment.EquipmentId,
        Reference: equipment.Equipment?.Reference || equipment.EquipmentId,
        Name: equipment.Equipment?.Name || `Equipment ${equipment.EquipmentId}`,
        Quantity: equipment.Quantity,
        UnitPrice: equipment.UnitPriceAtTimeOfBooking,
        Type: 'Equipment',
        TotalHT: equipment.UnitPriceAtTimeOfBooking * equipment.Quantity,
      });
    });

    reservation.Services?.forEach((service) => {
      items.push({
        Id: service.ServiceId,
        Reference: service.Service?.Reference || service.ServiceId,
        Name: service.Service?.Name || 'Service',
        Quantity: service.Quantity,
        UnitPrice: service.UnitPriceAtTimeOfBooking,
        Type: 'Service',
        TotalHT: service.UnitPriceAtTimeOfBooking * service.Quantity,
      });
    });

    return [...items, ...this.addedItems];
  }

  getFilteredProducts(query: string | null) {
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
  getFilteredClients(query: string | null) {
    const value = String(query || '').toLowerCase();
    return this.lstClients
      .filter(
        (client) =>
          client.ClientNumber?.toString().toLowerCase().includes(value) ||
          client.RaisonSociale?.toLowerCase().includes(value) ||
          client.FirstName?.toLowerCase().includes(value) ||
          client.LastName?.toLowerCase().includes(value),
      )
      .slice(0, 5);
  }

  selectProduct(option: any) {
    this.selectedItem = option;
    this.newQuantity = 1;
    this.newUnitPrice = option.UnitPrice || 0;
  }
  selectClient(option: any) {
    this.selectedClient = option;
    this.initReservation();
    console.log('Selected client:', this.selectedClient);
  }

  addSelectedItem() {
    if (!this.selectedItem || this.locked) {
      return;
    }

    const item: ReservationDetailItem = {
      Id: this.selectedItem.Id,
      Reference: this.selectedItem.Reference,
      Name: this.selectedItem.Name,
      Quantity: this.newQuantity,
      UnitPrice: this.newUnitPrice,
      Type: this.selectedItem.Type,
      TotalHT: this.newQuantity * this.newUnitPrice,
    };

    this.addedItems.push(item);
    this.dataSource.data = [...this.dataSource.data, item];
    this.selectedItem = null;
    this.searchProduct.setValue('');
    this.newQuantity = 1;
    this.newUnitPrice = 0;
    this.calculeMontantTotale();
  }
  deleteSelectedItem(element: ReservationDetailItem) {
    if (!element || this.locked) {
      return;
    }
    console.log('Deleting item:', element);
    console.log('this.addedItems before deletion:', this.addedItems);
    this.dataSource.data = this.dataSource.data.filter((item) => item.Id !== element.Id);
    this.calculeMontantTotale();

    // console.log('addedItems after deletion:', this.addedItems);
    // this.dataSource.data = [...this.addedItems];
  }
  updateRow(row: ReservationDetailItem) {
    row.TotalHT = Math.round(Number(row.Quantity) * Number(row.UnitPrice) * 100) / 100;
    this.dataSource.data = [...this.dataSource.data];
    this.calculeMontantTotale();
  }
  announceSortChange(sortState: Sort) {
    if (sortState.direction) {
      this._liveAnnouncer.announce(`Sorted ${sortState.direction}ending`);
    } else {
      this._liveAnnouncer.announce('Sorting cleared');
    }
  }
  onRowClicked(row: any) {}
  onValidateChanges() {
    const res = this.buildPayload();
    if (this.isCreatingMode) {
      this.createReservation(res);
    } else {
      this.updateReservation(res);
    }
  }

  /** Boutons correspondant aux prochains statuts autorisés par l'API pour l'utilisateur connecté. */
  get actions(): ReservationAction[] {
    return this.reservation()
      ? toReservationActions(this.reservation().LogisticStatus, this.nextStatuses)
      : [];
  }

  /** Contenu figé quand l'API ne le déclare plus modifiable : seul le statut peut changer. */
  get locked(): boolean {
    return !this.isCreatingMode && !!this.reservation() && !this.nextStatuses?.Editable;
  }

  /** Prochains statuts, paiement et modification possibles, tels que décidés par l'API. */
  private nextStatuses: NextStatuses | null = null;

  private loadNextStatuses(reservation: ReservationDetailsDto): void {
    this.nextStatuses = null;
    this.applyLock();
    this.reservationService.getNextStatuses(reservation).subscribe({
      next: (next) => {
        this.nextStatuses = next;
        this.applyLock();
      },
      error: (err) =>
        this.toastService.error(
          err?.error?.title || 'Réservation',
          err?.error?.detail || 'Impossible de charger les actions possibles.',
          err?.status,
          5000,
        ),
    });
  }

  /** Colonnes du tableau : la corbeille disparaît quand la réservation est verrouillée. */
  get columns(): string[] {
    return this.locked
      ? this.displayedColumns.filter((column) => column !== 'Delete')
      : this.displayedColumns;
  }

  // Les champs réactifs ne suivent pas [disabled] dans le template : on les (dés)active ici.
  private applyLock(): void {
    const controls = [this.searchProduct, this.range];
    controls.forEach((control) => (this.locked ? control.disable() : control.enable()));
    if (this.locked) {
      this.selectedItem = null;
    }
  }

  runAction(action: ReservationAction): void {
    const reservation = this.reservation();
    if (action.id === 'pay') {
      this.payCash();
      return;
    }
    if (action.id === 'toQuote') {
      this.openQuoteDialog(reservation.Id);
      return;
    }
    if (
      action.danger &&
      !confirm(`${action.label} la réservation n° ${reservation.ReservationNumber} ?`)
    ) {
      return;
    }

    // Quitter le panier ou le brouillon fige son contenu : on enregistre d'abord les modifications en cours.
    const editable = !!this.nextStatuses?.Editable;
    const save$ =
      editable && action.id !== 'delete'
        ? this.reservationService.patch(reservation.Id, this.buildPayload())
        : of(true);

    this.actionPending = true;
    save$
      .pipe(
        concatMap(() =>
          this.reservationService.changeLogisticStatus(reservation.Id, action.logisticStatus!),
        ),
      )
      .subscribe({
        next: () => {
          this.actionPending = false;
          this.toastService.success(
            'Réservation',
            `${action.label} : réservation mise à jour.`,
            3000,
          );
          this.cartService.refresh();
          if (action.id === 'delete') {
            this.router.navigate([
              this.router.url.startsWith('/backoffice')
                ? '/backoffice/reservations'
                : '/reservations',
            ]);
          } else if (action.id === 'toQuote') {
            this.router.navigate(['/backoffice/devis/', reservation().Id]);
          } else {
            // Les articles ajoutés sont désormais enregistrés : ils reviennent avec la réservation rechargée.
            this.addedItems = [];
            this.loadReservation();
          }
        },
        error: (err) => {
          this.actionPending = false;
          this.toastService.error(
            err?.error?.title || 'Réservation',
            err?.error?.detail || "L'action n'a pas pu être effectuée.",
            err?.status,
            5000,
          );
        },
      });
  }

  // Le passage en devis (génération, e-mail, statut) se valide depuis l'aperçu, ouvert en modale.
  private openQuoteDialog(reservationId: string): void {
    this.dialog
      .open<DevisViewerComponent, DevisDialogData, boolean>(DevisViewerComponent, {
        data: { reservationId },
        width: '1000px',
        maxWidth: '95vw',
        autoFocus: false,
        // Fermeture uniquement par « Annuler » ou après l'envoi : ni clic à l'extérieur, ni Échap.
        disableClose: true,
        panelClass: 'devis-dialog',
      })
      .afterClosed()
      .subscribe((sent) => {
        if (!sent) return;
        this.addedItems = [];
        this.loadReservation();
        this.cartService.refresh();
      });
  }

  // Provisoire, en attendant le module de paiement : le solde restant est encaissé en espèces.
  private payCash(): void {
    // Solde ou acompte : décidé par l'API selon les règles financières.
    const paymentType = this.nextStatuses?.PaymentType;
    if (!paymentType) return;
    this.actionPending = true;
    this.reservationService
      .getById(this.reservation().Id)
      .pipe(
        concatMap((fresh) => {
          if (!fresh?.Id) throw new Error('Réservation introuvable.');
          const totalTTC = Math.round(Number(fresh.TotalHT) * (1 + Number(fresh.TVA)) * 100) / 100;
          const alreadyPaid = ((fresh as any).Payments ?? []).reduce(
            (total: number, payment: { Amount: number }) => total + Number(payment.Amount),
            0,
          );
          const amount = Math.round((totalTTC - alreadyPaid) * 100) / 100;
          if (amount <= 0) throw new Error('Il ne reste rien à payer sur cette réservation.');
          if (
            !confirm(
              `Encaisser ${amount.toFixed(2)} € en espèces pour la réservation n° ${fresh.ReservationNumber} ?`,
            )
          ) {
            return of(null);
          }
          return this.paymentService.create(fresh.Id, amount, 'Cash', paymentType);
        }),
      )
      .subscribe({
        next: (payment) => {
          this.actionPending = false;
          if (!payment) return;
          this.toastService.success('Paiement', 'Paiement en espèces enregistré.', 3000);
          this.addedItems = [];
          this.loadReservation();
        },
        error: (err) => {
          this.actionPending = false;
          this.toastService.error(
            err?.error?.title || 'Paiement',
            err?.error?.detail || err?.message || "Le paiement n'a pas pu être enregistré.",
            err?.status,
            5000,
          );
        },
      });
  }

  private buildPayload(): ReservationDetailsDto {
    // Filtrer les packs de this.dataSource.data
    const packs: ReservationPacksDto[] = this.dataSource.data
      .filter((item) => item.Type === 'Pack')
      .map((item) => ({
        PackId: item.Id,
        Quantity: item.Quantity,
        UnitPriceAtTimeOfBooking: item.UnitPrice,
      }));
    const equipments: ReservationEquipmentsDto[] = this.dataSource.data
      .filter((item) => item.Type === 'Equipment')
      .map((item) => ({
        EquipmentId: item.Id,
        Quantity: item.Quantity,
        UnitPriceAtTimeOfBooking: item.UnitPrice,
      }));
    const services: ReservationServicesDto[] = this.dataSource.data
      .filter((item) => item.Type === 'Service')
      .map((item) => ({
        ServiceId: item.Id,
        Quantity: item.Quantity,
        UnitPriceAtTimeOfBooking: item.UnitPrice,
      }));

    let starDateTime: Date = new Date(
      this.range.value.start?.getFullYear() || 0,
      this.range.value.start?.getMonth() || 0,
      this.range.value.start?.getDate() || 0,
      this.range.value.startTime?.indexOf(':')! > 0
        ? parseInt(this.range.value.startTime?.split(':')[0]!)
        : 0,
      this.range.value.startTime?.indexOf(':')! > 0
        ? parseInt(this.range.value.startTime?.split(':')[1]!)
        : 0,
      0,
    );
    let endDateTime: Date = new Date(
      this.range.value.end?.getFullYear() || 0,
      this.range.value.end?.getMonth() || 0,
      this.range.value.end?.getDate() || 0,
      this.range.value.endTime?.indexOf(':')! > 0
        ? parseInt(this.range.value.endTime?.split(':')[0]!)
        : 0,
      this.range.value.endTime?.indexOf(':')! > 0
        ? parseInt(this.range.value.endTime?.split(':')[1]!)
        : 0,
      0,
    );

    this.range.setValue({
      start: starDateTime,
      end: endDateTime,
      startTime: this.range.value?.startTime || '00:00',
      endTime: this.range.value?.endTime || '00:00',
    });

    // console.log('this.range.value:', this.range.value);
    const res: ReservationDetailsDto = {
      ClientId: this.reservation().ClientId,
      // StartDate: this.range.value.start || new Date(),
      // EndDate: this.range.value.end || new Date(),
      StartDate: starDateTime,
      EndDate: endDateTime,
      Workflow: this.reservation().Workflow,
      Equipments: equipments,
      Packs: packs,
      Services: services,
    };
    return res;
  }
  createReservation(res: ReservationDetailsDto) {
    this.reservationService.post(res).subscribe({
      next: (createdRes) => {
        console.log('Reservation created successfully', createdRes);
        this.toastService.success('Succès', 'Réservation créée avec succès', 5000);
        if (createdRes?.Id) {
          const base = this.router.url.startsWith('/backoffice')
            ? '/backoffice/reservation'
            : '/reservation';
          this.router.navigate([base, createdRes.Id]);
        }
        // this.reservation.set(createdRes);
        // this.dataSource.data = this.createDetailItems(createdRes);
      },
      error: (err) => {
        console.error('Error creating reservation', err);
        const errorMessage =
          err?.error?.detail || err?.message || 'Erreur lors de la création de la réservation';
        const errorTitle = err?.error?.title || err?.statusText || 'Erreur';
        this.toastService.error(errorTitle, errorMessage, err.status, 5000);
      },
    });
  }
  updateReservation(res: ReservationDetailsDto) {
    this.reservationService.patch(this.reservation().Id, res).subscribe({
      next: (updatedRes) => {
        console.log('Reservation updated successfully', updatedRes);
        this.toastService.success('Succès', 'Réservation mise à jour avec succès', 5000);
        // this.reservation.set(updatedRes);
        // this.dataSource.data = this.createDetailItems(updatedRes);
      },
      error: (err) => {
        console.error('Error updating reservation', err);
        const errorMessage =
          err?.error?.detail || err?.message || 'Erreur lors de la mise à jour de la réservation';
        const errorTitle = err?.error?.title || err?.statusText || 'Erreur';
        this.toastService.error(errorTitle, errorMessage, err.status, 5000);
      },
    });
  }
}
