import { Pipe, PipeTransform } from '@angular/core';
import { FinancialStatus } from '../../Enum/financial-status';
import { LogisticStatus } from '../../Enum/logistic-status';

export type StatusKind = 'logistic' | 'financial';

// Libellés repris des [Description] des enums de l'API.
const LOGISTIC_LABELS: Record<string, string> = {
  Draft: 'Brouillon',
  Deleted: 'Supprimée',
  Quote: 'Devis',
  Basket: 'Panier',
  Cancelled: 'Annulée',
  Confirmed: 'Confirmée',
  PickedUp: 'Matériel sorti',
  Returned: 'Matériel retourné',
  Checked: 'Matériel vérifié',
  Damaged: 'Matériel endommagé',
  Finished: 'Terminée',
};

const FINANCIAL_LABELS: Record<string, string> = {
  Unpaid: 'Non payée',
  PartiallyPaid: 'Partiellement payée',
  Paid: 'Payée',
  PartiallyInvoiced: 'Partiellement facturée',
  RepairRentalInvoiced: 'Réparation facturée',
  RentalInvoiced: 'Location facturée',
  Refunded: 'Remboursée',
};

/**
 * Traduit un statut de réservation en français : `{{ r.LogisticStatus | statusLabel: 'logistic' }}`.
 * Accepte le nom renvoyé par l'API (« Confirmed ») comme la valeur numérique des enums front.
 */
@Pipe({ name: 'statusLabel' })
export class StatusLabelPipe implements PipeTransform {
  transform(value: string | number | null | undefined, kind: StatusKind): string {
    if (value === null || value === undefined || value === '') return '';
    const name =
      typeof value === 'number'
        ? kind === 'logistic'
          ? LogisticStatus[value]
          : FinancialStatus[value]
        : value;
    const labels = kind === 'logistic' ? LOGISTIC_LABELS : FINANCIAL_LABELS;
    return labels[name] ?? String(value);
  }
}
