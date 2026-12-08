import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment.development';
import { EquipmentsDto } from '../interfaces/equipment-dto';

@Injectable({
  providedIn: 'root',
})
export class EquipmentService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.aceRentalApiUrl + '/v1/Equipments';

  get(): Observable<EquipmentsDto[]> {
    return this.http.get<{ '@odata.context'?: string; value: EquipmentsDto[] }>(this.apiUrl).pipe(
      map((response) => response.value || []),
      tap(() => null),
    );
  }
  getById(id: string): Observable<EquipmentsDto | null> {
    return this.http
      .get<
        EquipmentsDto | { '@odata.context'?: string; value: EquipmentsDto }
      >(`${this.apiUrl}(${id})`)
      .pipe(
        map((response) => {
          if (!response) {
            return null;
          }
          // if ('value' in response) {
          //   return response.value || null;
          // }
          return response as EquipmentsDto;
        }),
      );
  }

  create2(equipment: EquipmentsDto): Observable<EquipmentsDto> {
    return this.http.post<EquipmentsDto>(this.apiUrl, equipment);
  }

  create(equipment: object): Observable<EquipmentsDto> {
    return this.http.post<EquipmentsDto>(this.apiUrl, equipment);
  }
  update(id: string, equipment: object): Observable<EquipmentsDto> {
    return this.http.put<EquipmentsDto>(`${this.apiUrl}(${id})`, equipment);
  }

  //   uploadProduitFiles(files: File[]) {
  //     const formData = new FormData();
  //     files.forEach(file => {
  //       formData.append('file', file);
  //     })
  //     return this.http.post<{ url: string }>('https://api.monsite.com/api/files/upload', formData);
  //   }
}
