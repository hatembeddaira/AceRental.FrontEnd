import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';

export type PaymentMethod = 'Cash' | 'Card' | 'Transfer' | 'PaymentLink';
/** Deposit = acompte (→ PartiallyPaid), Balance = solde (→ Paid), Installment = échéance. */
export type PaymentType = 'Deposit' | 'Installment' | 'Balance';

@Injectable({ providedIn: 'root' })
export class PaymentService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.aceRentalApiUrl + '/v1/Payments';

  /** Enregistre un paiement ; l'API met à jour le statut financier de la réservation. */
  create(reservationId: string, amount: number, method: PaymentMethod, type: PaymentType): Observable<unknown> {
    return this.http.post(this.apiUrl, {
      ReservationId: reservationId,
      Amount: amount,
      Date: new Date(),
      Method: method,
      Type: type,
      TransactionId: null,
    });
  }
}
