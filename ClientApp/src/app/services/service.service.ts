import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { filter, map, Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment.development';
import { ServiceDto } from '../interfaces/service-dto';

@Injectable({
  providedIn: 'root',
})
export class ServiceService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.aceRentalApiUrl + '/v1/Services';

  get(): Observable<ServiceDto[]> {
    return this.http.get<{ '@odata.context'?: string; value: ServiceDto[] }>(`${this.apiUrl}`).pipe(
      map((response) => response.value || []),
      tap(() => null),
    );
  }
  getById(id: string): Observable<ServiceDto | null> {
    return this.http
      .get<ServiceDto | { '@odata.context'?: string; value: ServiceDto }>(`${this.apiUrl}(${id})`)
      .pipe(
        map((response) => {
          if (!response) {
            return null;
          }
          // if ('value' in response) {
          //   return response.value || null;
          // }
          return response as ServiceDto;
        }),
      );
  }

  // La création attend « dailyPriceHT » (CreateServiceCommand), la modification « priceHT » (UpdateServiceCommand).
  create(service: ServicePayload): Observable<ServiceDto> {
    return this.http.post<ServiceDto>(this.apiUrl, service);
  }

  update(id: string, service: ServicePayload): Observable<unknown> {
    return this.http.patch(`${this.apiUrl}(${id})`, service);
  }
}

// Le type est envoyé sous forme de texte (Labor, Transport, Repair), comme le renvoie l'API OData.
export interface ServicePayload {
  reference: string;
  name: string;
  type: string;
  dailyPriceHT: number;
  isDailyPrice: boolean;
}
