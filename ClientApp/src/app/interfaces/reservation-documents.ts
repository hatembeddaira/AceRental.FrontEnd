/** Documents rattachés à une réservation, tels que renvoyés par l'API (enums en texte). */

export interface DocumentLine {
  Reference: string;
  Name: string;
  DailyPriceHT: number;
  Quantity: number;
  Type: 'Equipment' | 'Pack' | 'Service' | string;
}

export interface ReservationQuote {
  Id: string;
  QuoteNumber: number;
  CreatedAt: string;
  IsArchived: boolean;
  TotalHT: number;
  TVA: number;
  QuoteLines?: DocumentLine[];
}

export interface ReservationInvoice {
  Id: string;
  InvoiceNumber: number;
  CreatedAt: string;
  AmountHT: number;
  TVA: number;
  IsPaid: boolean;
  Type: 'RentalInvoice' | 'RepairRentalInvoice' | 'PartiallyInvoice' | 'RefundInvoice' | string;
  InvoiceLines?: DocumentLine[];
}

export interface ReservationPayment {
  Id: string;
  Amount: number;
  Date: string;
  Method: 'Cash' | 'Card' | 'Transfer' | 'PaymentLink' | string;
  Type: 'Deposit' | 'Installment' | 'Balance' | string;
  TransactionId?: string | null;
}
