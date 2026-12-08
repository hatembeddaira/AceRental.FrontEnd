import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { filter, map, Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment.development';
import { ReservationDetailsDto } from '../interfaces/reservation-details-dto';
import { Workflow } from '../Enum/workflow';

/** Contenu du panier envoyé à l'API, sans prix : ils sont toujours fixés côté serveur. */
export interface BasketPayload {
  StartDate: Date;
  EndDate: Date;
  Packs: { PackId: string; Quantity: number }[];
  Equipments: { EquipmentId: string; Quantity: number }[];
  Services: never[];
}

export type HistoryType = 'Logistic' | 'Financial' | 'Content' | string | number;

export interface ReservationHistoryEntry {
  Id: string;
  Date: Date;
  HistoryType: HistoryType;
  Title: string;
  /** Changement de statut : `{ Old, New }` ; modification : instantané complet de la réservation. */
  Details: any;
}

// Route hors OData : sérialisation JSON standard (camelCase), on accepte aussi le PascalCase.
type RawHistoryEntry = Partial<Record<'id' | 'Id' | 'date' | 'Date' | 'title' | 'Title', string>> & {
  historyType?: HistoryType;
  HistoryType?: HistoryType;
  details?: unknown;
  Details?: unknown;
};

/** Prochains statuts autorisés par l'API pour une réservation et l'utilisateur connecté. */
export interface NextStatuses {
  LogisticStatuses: string[];
  /** Type de paiement à enregistrer, ou null si aucun paiement n'est possible. */
  PaymentType: 'Balance' | 'Deposit' | null;
  /** Contenu (articles, dates) encore modifiable. */
  Editable: boolean;
}

type RawNextStatuses = {
  logisticStatuses?: string[];
  LogisticStatuses?: string[];
  paymentType?: NextStatuses['PaymentType'];
  PaymentType?: NextStatuses['PaymentType'];
  editable?: boolean;
  Editable?: boolean;
};


@Injectable({
  providedIn: 'root',
})
export class ReservationService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.aceRentalApiUrl + '/v1/Reservations';

  get(filter?: string): Observable<ReservationDetailsDto[]> {
    let params = new HttpParams()
      .set('$expand', 'Client')
      .set('$orderby', 'ReservationNumber desc');
    if (filter) {
      params = params.set('$filter', filter);
    }
    return this.http.get<{ '@odata.context'?: string; value: ReservationDetailsDto[] }>(`${this.apiUrl}`, {
            params
        }).pipe(
      map(response => response.value || []),
      tap(() => null)
    );
  }
  getById(id: string): Observable<ReservationDetailsDto | null> {
    
    return this.http
      .get<ReservationDetailsDto | { '@odata.context'?: string; value: ReservationDetailsDto }>(`${this.apiUrl}(${id})`, {
            params: new HttpParams()
                .set('$expand', 'Client,Payments,Quotes($expand=QuoteLines),Invoices($expand=InvoiceLines),Services($expand=Service),Packs($expand=Pack),Equipments($expand=Equipment)')
        })
      .pipe(
        map(response => {
          if (!response) {
            return null;
          }
          // if ('value' in response) {
          //   return response.value || null;
          // }
          return response as ReservationDetailsDto;
        })
      );
  }
  patch(reservationId: string, reservation: ReservationDetailsDto): Observable<boolean> {
    return this.http
      .patch<boolean>(`${this.apiUrl}(${reservationId})`, reservation)
      .pipe(
        map(response => response || false)
      );
  }
  post(reservation: ReservationDetailsDto): Observable<ReservationDetailsDto> {
    return this.http
      .post<ReservationDetailsDto>(`${this.apiUrl}`, reservation)
      .pipe(
        map(response => response)
      );
  }

  /** Identifiant du panier (réservation B2C au statut Basket) de l'utilisateur connecté, ou null. */
  getBasketId(): Observable<string | null> {
    return this.http
      .get<string | null>(`${this.apiUrl}/Basket`)
      .pipe(map(response => response || null));
  }

  /** Crée le panier : l'API le rattache au client de l'utilisateur connecté et applique ses propres prix. */
  createBasket(basket: BasketPayload): Observable<ReservationDetailsDto> {
    return this.http.post<ReservationDetailsDto>(this.apiUrl, { ...basket, Workflow: Workflow.B2C });
  }

  updateBasket(reservationId: string, basket: BasketPayload): Observable<boolean> {
    return this.http.patch<boolean>(`${this.apiUrl}(${reservationId})`, basket);
  }

  /** Supprime une réservation ; refusé par l'API si elle n'est plus au statut Basket. */
  delete(reservationId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}(${reservationId})`);
  }

  /** Change le statut logistique ; l'API refuse toute transition contraire aux règles métier. */
  changeLogisticStatus(reservationId: string, status: string): Observable<boolean> {
    return this.http.patch<boolean>(`${this.apiUrl}(${reservationId})/LogisticStatus`, { Status: status });
  }

  /** Prochains statuts possibles, calculés par l'API (règles métier et rôle de l'utilisateur). */
  getNextStatuses(reservation: {
    LogisticStatus?: unknown;
    FinancialStatus?: unknown;
    Workflow?: unknown;
  }): Observable<NextStatuses> {
    const params = new HttpParams()
      .set('logisticStatus', String(reservation.LogisticStatus ?? ''))
      .set('financialStatus', String(reservation.FinancialStatus ?? ''))
      .set('workflow', String(reservation.Workflow ?? ''));
    return this.http.get<RawNextStatuses>(`${this.apiUrl}/NextStatuses`, { params }).pipe(
      map((next) => ({
        LogisticStatuses: next.logisticStatuses ?? next.LogisticStatuses ?? [],
        PaymentType: next.paymentType ?? next.PaymentType ?? null,
        Editable: next.editable ?? next.Editable ?? false,
      })),
    );
  }

  /** Historique de la réservation (statuts et modifications), du plus récent au plus ancien. */
  getHistory(reservationId: string): Observable<ReservationHistoryEntry[]> {
    return this.http.get<RawHistoryEntry[]>(`${this.apiUrl}(${reservationId})/History`).pipe(
      map((entries) =>
        (entries ?? []).map((entry) => ({
          Id: entry.id ?? entry.Id ?? '',
          Date: new Date(entry.date ?? entry.Date ?? ''),
          HistoryType: entry.historyType ?? entry.HistoryType ?? '',
          Title: entry.title ?? entry.Title ?? '',
          Details: entry.details ?? entry.Details ?? null,
        })),
      ),
    );
  }
}
