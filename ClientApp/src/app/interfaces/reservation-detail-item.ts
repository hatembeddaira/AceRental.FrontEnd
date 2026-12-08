import { ReservationItemDto } from './reservation-item-dto';

// Ligne affichée dans le tableau de la réservation (pack, équipement ou service).
export interface ReservationDetailItem {
  Id: string;
  Reference: string;
  Name: string;
  Quantity: number;
  UnitPrice: number;
  Type: ReservationItemDto['Type'];
  TotalHT: number;
}
