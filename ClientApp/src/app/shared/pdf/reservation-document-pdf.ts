import { jsPDF } from 'jspdf';
import { autoTable, CellInput, RowInput, UserOptions } from 'jspdf-autotable';
import { ReservationDetailsDto } from '../../interfaces/reservation-details-dto';
import { DocumentLine } from '../../interfaces/reservation-documents';

/**
 * Mise en page PDF commune aux documents d'une réservation (devis, facture), au format ACE SOUND.
 */

const COMPANY_FOOTER =
  'ACE SOUND | 4 Rue Max Linder, 91700, Saint Geneviève Des Bois | Mobile : 0743104060 | Mail : ace.sound.fr@gmail.com\n' +
  'COORDONNEES BANCAIRES | M. HATEM BEDDAIRA | FR76 3000 3031 3000 0506 4969 601';
const SALES_CONTACT = 'Hatem BEDDAIRA';
const PAYMENT_TERMS =
  'Mode de paiement : Virement bancaire, Espèce\nAvance = 30% pour la confirmation\nReste = 70% le jour de la réception';

export interface PdfLine {
  reference: string;
  name: string;
  unitPrice: number;
  quantity: number;
  /** Nombre de jours facturés, ou null pour un service au forfait. */
  days: number | null;
}

export interface ReservationPdfOptions {
  /** Titre affiché en tête, ex. « DEVIS N° 12 - RÉSERVATION N° 2026007 ». */
  title: string;
  reservation: ReservationDetailsDto;
  lines: PdfLine[];
  /** Date d'émission du document (aujourd'hui par défaut). */
  issuedAt?: Date;
  /** Totaux imposés (ex. montant d'une facture d'acompte) ; sinon calculés à partir des lignes. */
  totalHT?: number;
  tva?: number;
}

export const euro = (value: number) =>
  `${value.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const date = (value: Date) => value.toLocaleDateString('fr-FR');
const dateTime = (value: Date) =>
  `${date(value)} à ${value.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;

/** Nombre de jours de location, même calcul que l'API (jours entamés, minimum 1). */
export function rentalDays(reservation: ReservationDetailsDto): number {
  const start = new Date(reservation.StartDate).getTime();
  const end = new Date(reservation.EndDate).getTime();
  return Math.max(1, Math.ceil((end - start) / 86_400_000));
}

/** Lignes actuelles de la réservation (aperçu d'un devis à générer). */
export function reservationLines(reservation: ReservationDetailsDto): PdfLine[] {
  const days = rentalDays(reservation);
  return [
    ...(reservation.Packs ?? []).map((line) => ({
      reference: line.Pack?.Reference ?? '',
      name: line.Pack?.Name ?? 'Pack',
      unitPrice: Number(line.UnitPriceAtTimeOfBooking),
      quantity: line.Quantity,
      days,
    })),
    ...(reservation.Equipments ?? []).map((line) => ({
      reference: line.Equipment?.Reference ?? '',
      name: line.Equipment?.Name ?? 'Équipement',
      unitPrice: Number(line.UnitPriceAtTimeOfBooking),
      quantity: line.Quantity,
      days,
    })),
    ...(reservation.Services ?? []).map((line) => ({
      reference: line.Service?.Reference ?? '',
      name: line.Service?.Name ?? 'Service',
      unitPrice: Number(line.UnitPriceAtTimeOfBooking),
      quantity: line.Quantity,
      days: line.Service?.IsDailyPrice === false ? null : days,
    })),
  ];
}

/** Lignes enregistrées d'un devis ou d'une facture. Un service au forfait est reconnu par sa référence. */
export function documentLines(lines: DocumentLine[], reservation: ReservationDetailsDto): PdfLine[] {
  const days = rentalDays(reservation);
  const flatServices = new Set(
    (reservation.Services ?? [])
      .filter((line) => line.Service?.IsDailyPrice === false)
      .map((line) => line.Service?.Reference),
  );
  return lines.map((line) => ({
    reference: line.Reference,
    name: line.Name,
    unitPrice: Number(line.DailyPriceHT),
    quantity: line.Quantity,
    days: String(line.Type) === 'Service' && flatServices.has(line.Reference) ? null : days,
  }));
}

export const lineTotal = (line: PdfLine) => line.unitPrice * line.quantity * (line.days ?? 1);

export function buildReservationPdf(options: ReservationPdfOptions): jsPDF {
  const { reservation, lines } = options;
  const client = reservation.Client;
  const start = new Date(reservation.StartDate);
  const end = new Date(reservation.EndDate);
  const days = rentalDays(reservation);
  const totalHT = options.totalHT ?? lines.reduce((total, line) => total + lineTotal(line), 0);
  const tva = options.tva ?? Number(reservation.TVA ?? 0.2);
  const clientName = [client?.FirstName, client?.LastName].filter(Boolean).join(' ');
  const phone = client?.PhoneNumber || client?.TelNumber || '';
  const address = [client?.Address, client?.PostalCode, client?.City].filter(Boolean).join(', ');

  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text('ACE SOUND', 15, 25);
  doc.setFontSize(12);
  doc.text('DJ | SONORISATION | LUMIERE', 15, 30);
  doc.text("L'onde de votre événement", 15, 35);

  const plain = { lineWidth: 0, halign: 'left', cellPadding: { top: 1, left: 3 } } as const;
  autoTable(doc, {
    head: [['DATE', 'NUMERO CLIENT', 'Page']],
    body: [
      [
        { content: date(options.issuedAt ?? new Date()), styles: { fontStyle: 'bold' } },
        { content: String(client?.ClientNumber ?? ''), styles: { fontStyle: 'bold' } },
        { content: '1 / 1', styles: { fontStyle: 'bold' } },
      ],
      [
        {
          content: client?.RaisonSociale || clientName,
          colSpan: 3,
          styles: { ...plain, fontSize: 14, fontStyle: 'bold', cellPadding: { top: 5, left: 3 } },
        },
      ],
      [{ content: `Contact : ${clientName}`, colSpan: 3, styles: { ...plain, fontStyle: 'bold' } }],
      [{ content: `Adresse : ${address}`, colSpan: 3, styles: plain }],
      [{ content: `Mail : ${client?.Email ?? ''}`, colSpan: 3, styles: plain }],
      [{ content: `Tel : ${phone}`, colSpan: 3, styles: plain }],
    ],
    startY: 5,
    margin: { left: 130 },
    columnStyles: { 0: { cellWidth: 20 }, 1: { cellWidth: 30 }, 2: { cellWidth: 20 } },
    styles: {
      fontSize: 9,
      overflow: 'linebreak',
      fillColor: [255, 255, 255],
      textColor: [0, 0, 0],
      lineWidth: 0.2,
      lineColor: [0, 0, 0],
      cellPadding: 0.5,
      halign: 'center',
    },
    alternateRowStyles: { fillColor: [255, 255, 255] },
  });

  autoTable(doc, {
    body: [
      [
        {
          content: options.title,
          colSpan: 4,
          styles: { fontStyle: 'bold', halign: 'center', fontSize: 18, minCellHeight: 15, cellPadding: 5 },
        },
      ],
      [
        { content: 'Suivi par', styles: { fontStyle: 'bold' } },
        SALES_CONTACT,
        { content: 'Lieu de prestation', rowSpan: 3, styles: { fontStyle: 'bold' } },
        { content: address, rowSpan: 3 },
      ],
      [
        { content: 'Location', styles: { fontStyle: 'bold' } },
        `Du ${date(start)} au ${date(end)} (${days} jour${days > 1 ? 's' : ''})`,
      ],
      [{ content: 'Livraison le', styles: { fontStyle: 'bold' } }, dateTime(start)],
      [
        { content: 'Reprise le', styles: { fontStyle: 'bold' } },
        dateTime(end),
        { content: 'Contact', styles: { fontStyle: 'bold' } },
        phone,
      ],
    ],
    startY: 50,
    columnStyles: { 0: { cellWidth: 22 }, 1: { cellWidth: 50 }, 2: { cellWidth: 32 }, 3: { cellWidth: 'auto' } },
    styles: {
      fontSize: 9,
      overflow: 'linebreak',
      fillColor: [255, 255, 255],
      textColor: [0, 0, 0],
      lineWidth: 0,
      cellPadding: { top: 0.7, right: 0, bottom: 0.7, left: 3 },
    },
    alternateRowStyles: { fillColor: [255, 255, 255] },
  });

  const productsHeader: RowInput[] = [['Code Article', 'Désignation', 'Prix / jour', 'Qté', 'Jours', 'Total HT']];
  const productsColumns: UserOptions['columnStyles'] = {
    0: { cellWidth: 30 },
    1: { cellWidth: 'auto' },
    2: { cellWidth: 24 },
    3: { cellWidth: 12 },
    4: { cellWidth: 14 },
    5: { cellWidth: 26 },
  };
  const products: CellInput[][] = lines.map((line) => [
    { content: line.reference, styles: { fontStyle: 'bold' } },
    line.name,
    { content: euro(line.unitPrice), styles: { halign: 'right' } },
    { content: String(line.quantity), styles: { fontStyle: 'bold', halign: 'center' } },
    { content: line.days === null ? 'forfait' : String(line.days), styles: { halign: 'center' } },
    { content: euro(lineTotal(line)), styles: { fontStyle: 'bold', halign: 'right' } },
  ]);
  // Ligne vide qui prolonge le tableau jusqu'aux totaux, en bas de page.
  const filler = doc.internal.pageSize.height - tableEndY(productsColumns, productsHeader, products, 95) - 45;
  products.push([{ content: '', styles: { minCellHeight: Math.max(0, filler) } }, '', '', '', '', '']);

  autoTable(doc, {
    head: productsHeader,
    body: products,
    startY: 95,
    columnStyles: productsColumns,
    styles: { fontSize: 10, overflow: 'linebreak', fillColor: [255, 255, 255], textColor: [0, 0, 0], lineWidth: 0 },
    tableLineWidth: 0.2,
    tableLineColor: [0, 0, 0],
    alternateRowStyles: { fillColor: [255, 255, 255] },
    headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
    didDrawCell: (data) => {
      const { cell, column, section } = data;
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.5);
      if (section === 'head') doc.line(cell.x, cell.y + cell.height, cell.x + cell.width, cell.y + cell.height);
      if (column.index < data.table.columns.length - 1) {
        doc.line(cell.x + cell.width, cell.y, cell.x + cell.width, cell.y + cell.height);
      }
    },
  });

  autoTable(doc, {
    body: [
      [
        { content: PAYMENT_TERMS, rowSpan: 3, styles: { cellPadding: { top: 3, left: 3 } } },
        { content: 'Sous-total HT', styles: { fontStyle: 'bold' } },
        { content: euro(totalHT), styles: { halign: 'right' } },
      ],
      [
        { content: `TVA (${Math.round(tva * 100)} %)`, styles: { fontStyle: 'bold' } },
        { content: euro(totalHT * tva), styles: { halign: 'right' } },
      ],
      [
        { content: 'Total TTC', styles: { fontStyle: 'bold' } },
        { content: euro(totalHT * (1 + tva)), styles: { fontStyle: 'bold', halign: 'right' } },
      ],
    ],
    startY: (doc as any).lastAutoTable.finalY + 2,
    columnStyles: { 0: { cellWidth: 'auto' }, 1: { cellWidth: 30 }, 2: { cellWidth: 30 } },
    styles: {
      fontSize: 10,
      overflow: 'linebreak',
      fillColor: [255, 255, 255],
      textColor: [0, 0, 0],
      lineWidth: 0.2,
      lineColor: [0, 0, 0],
      cellPadding: { top: 1, right: 2, bottom: 1, left: 2 },
    },
    alternateRowStyles: { fillColor: [255, 255, 255] },
    didDrawPage: () => {
      doc.setFontSize(9);
      doc.setTextColor(0, 0, 0);
      doc.text(COMPANY_FOOTER, doc.internal.pageSize.width / 2, doc.internal.pageSize.height - 10, {
        lineHeightFactor: 1.3,
        align: 'center',
      });
    },
  });

  return doc;
}

// Hauteur du tableau des articles, mesurée sur un document jetable.
function tableEndY(columnStyles: UserOptions['columnStyles'], head: RowInput[], body: RowInput[], startY: number): number {
  const draft = new jsPDF();
  autoTable(draft, { head, body, startY, columnStyles });
  return (draft as any).lastAutoTable.finalY;
}
