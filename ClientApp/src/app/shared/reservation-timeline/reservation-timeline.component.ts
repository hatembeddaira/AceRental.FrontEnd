import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatDialog } from '@angular/material/dialog';
import { ReservationHistoryEntry, ReservationService } from '../../services/reservation.service';
import { ReservationDetailsDto } from '../../interfaces/reservation-details-dto';
import {
  ReservationInvoice,
  ReservationPayment,
  ReservationQuote,
} from '../../interfaces/reservation-documents';
import { StatusKind, StatusLabelPipe } from '../pipes/status-label.pipe';
import { buildReservationPdf, documentLines, euro } from '../pdf/reservation-document-pdf';
import {
  PdfPreviewDialogComponent,
  PdfPreviewDialogData,
} from '../pdf-preview-dialog/pdf-preview-dialog.component';

type StepKind = StatusKind | 'created' | 'quote' | 'invoice' | 'payment';

interface TimelineStep {
  date: Date;
  kind: StepKind;
  from?: string;
  to?: string;
  quote?: ReservationQuote;
  invoice?: ReservationInvoice;
  payment?: ReservationPayment;
}

interface TimelineDay {
  day: Date;
  steps: TimelineStep[];
}

/** Nombre d'étapes affichées avant « Afficher tout ». */
const COLLAPSED_COUNT = 5;

// Libellés repris des [Description] des enums de l'API.
const INVOICE_TYPES: Record<string, string> = {
  RentalInvoice: 'Facture de location',
  RepairRentalInvoice: 'Facture de location et de remise en état',
  PartiallyInvoice: "Facture d'acompte",
  RefundInvoice: 'Facture de remboursement',
};
const PAYMENT_METHODS: Record<string, string> = {
  Cash: 'Espèces',
  Card: 'Carte',
  Transfer: 'Virement',
  PaymentLink: 'Lien de paiement',
};
const PAYMENT_TYPES: Record<string, string> = {
  Deposit: 'Acompte',
  Installment: 'Tranche',
  Balance: 'Solde',
};

/**
 * Frise de l'historique d'une réservation, du plus récent au plus ancien : changements de statut,
 * devis et factures (ouvrables en PDF) et paiements.
 * Se met à jour dès que la réservation passée en entrée change (après une action par exemple).
 */
@Component({
  selector: 'app-reservation-timeline',
  imports: [DatePipe, StatusLabelPipe],
  templateUrl: './reservation-timeline.component.html',
  styleUrl: './reservation-timeline.component.css',
})
export class ReservationTimelineComponent {
  private readonly reservationService = inject(ReservationService);
  private readonly dialog = inject(MatDialog);

  readonly reservation = input.required<ReservationDetailsDto>();

  readonly steps = signal<TimelineStep[]>([]);
  readonly status = signal<'loading' | 'ready' | 'error'>('loading');
  readonly expanded = signal(false);
  readonly hiddenCount = computed(() => Math.max(0, this.steps().length - COLLAPSED_COUNT));

  // Étapes visibles, regroupées par jour (la date n'est affichée qu'une fois par groupe).
  readonly days = computed<TimelineDay[]>(() => {
    const visible = this.expanded() ? this.steps() : this.steps().slice(0, COLLAPSED_COUNT);
    const days: TimelineDay[] = [];
    for (const step of visible) {
      const last = days.at(-1);
      if (last && last.day.toDateString() === step.date.toDateString()) last.steps.push(step);
      else days.push({ day: step.date, steps: [step] });
    }
    return days;
  });

  readonly euro = euro;
  readonly invoiceType = (invoice: ReservationInvoice) => INVOICE_TYPES[invoice.Type] ?? 'Facture';
  readonly paymentMethod = (payment: ReservationPayment) => PAYMENT_METHODS[payment.Method] ?? payment.Method;
  readonly paymentType = (payment: ReservationPayment) => PAYMENT_TYPES[payment.Type] ?? payment.Type;
  readonly quoteTotalTTC = (quote: ReservationQuote) =>
    Number(quote.TotalHT) * (1 + Number(quote.TVA ?? 0.2));
  readonly invoiceTotalTTC = (invoice: ReservationInvoice) =>
    Number(invoice.AmountHT) * (1 + Number(invoice.TVA ?? 0.2));

  constructor() {
    effect((onCleanup) => {
      const reservation = this.reservation();
      if (!reservation?.Id) return;
      this.status.set('loading');
      const subscription = this.reservationService.getHistory(reservation.Id).subscribe({
        next: (entries) => {
          this.steps.set(this.toSteps(entries, reservation));
          this.expanded.set(false);
          this.status.set('ready');
        },
        error: () => this.status.set('error'),
      });
      onCleanup(() => subscription.unsubscribe());
    });
  }

  /** Devis tel qu'il a été envoyé : reconstruit à partir de ses lignes enregistrées. */
  openQuote(quote: ReservationQuote): void {
    const reservation = this.reservation();
    this.openPdf(
      buildReservationPdf({
        title: `DEVIS N° ${quote.QuoteNumber} - RÉSERVATION N° ${reservation.ReservationNumber}`,
        reservation,
        lines: documentLines(quote.QuoteLines ?? [], reservation),
        issuedAt: new Date(quote.CreatedAt),
        tva: Number(quote.TVA ?? reservation.TVA ?? 0.2),
      }).output('blob'),
      `Devis-${quote.QuoteNumber}.pdf`,
    );
  }

  /** Facture : lignes enregistrées, totaux de la facture (une facture d'acompte n'en couvre qu'une partie). */
  openInvoice(invoice: ReservationInvoice): void {
    const reservation = this.reservation();
    this.openPdf(
      buildReservationPdf({
        title: `${this.invoiceType(invoice).toUpperCase()} N° ${invoice.InvoiceNumber}`,
        reservation,
        lines: documentLines(invoice.InvoiceLines ?? [], reservation),
        issuedAt: new Date(invoice.CreatedAt),
        totalHT: Number(invoice.AmountHT),
        tva: Number(invoice.TVA ?? 0.2),
      }).output('blob'),
      `Facture-${invoice.InvoiceNumber}.pdf`,
    );
  }

  private openPdf(pdf: Blob, fileName: string): void {
    this.dialog.open<PdfPreviewDialogComponent, PdfPreviewDialogData>(PdfPreviewDialogComponent, {
      data: { pdfSrc: URL.createObjectURL(pdf), fileName },
      width: '1000px',
      maxWidth: '95vw',
      autoFocus: false,
      disableClose: true,
      panelClass: 'devis-dialog',
    });
  }

  private toSteps(entries: ReservationHistoryEntry[], reservation: ReservationDetailsDto): TimelineStep[] {
    const steps: TimelineStep[] = entries
      .filter((entry) => entry.HistoryType === 'Logistic' || entry.HistoryType === 'Financial')
      .map((entry) => ({
        date: entry.Date,
        kind: entry.HistoryType === 'Logistic' ? ('logistic' as const) : ('financial' as const),
        from: entry.Details?.Old ?? entry.Details?.old,
        to: entry.Details?.New ?? entry.Details?.new,
      }));

    for (const quote of reservation.Quotes ?? []) {
      steps.push({ date: new Date(quote.CreatedAt), kind: 'quote', quote });
    }
    for (const invoice of reservation.Invoices ?? []) {
      steps.push({ date: new Date(invoice.CreatedAt), kind: 'invoice', invoice });
    }
    for (const payment of reservation.Payments ?? []) {
      steps.push({ date: new Date(payment.Date), kind: 'payment', payment });
    }
    // Le statut initial n'est pas historisé : la création ouvre la frise.
    if (reservation.CreatedAt) steps.push({ date: new Date(reservation.CreatedAt), kind: 'created' });

    return steps
      .filter((step) => !Number.isNaN(step.date.getTime()))
      .sort((a, b) => b.date.getTime() - a.date.getTime());
  }
}
