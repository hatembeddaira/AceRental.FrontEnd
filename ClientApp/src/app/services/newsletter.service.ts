import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class NewsletterService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.aceRentalApiUrl + '/v1/newsletter';

  subscribe(email: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/subscribe`, { email });
  }

  unsubscribe(token: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/unsubscribe`, { token });
  }
}
