/**
 * Présentation des actions sur une réservation.
 * Aucune règle métier ici : les statuts atteignables, le paiement et la possibilité de modifier
 * viennent de l'API (GET Reservations/NextStatuses). Ce fichier ne fait que les traduire en boutons.
 */
import { NextStatuses } from '../services/reservation.service';

export type ReservationActionId =
  | 'confirm'
  | 'pay'
  | 'acceptQuote'
  | 'toQuote'
  | 'cancel'
  | 'delete'
  | 'restore'
  | 'pickUp'
  | 'return'
  | 'check'
  | 'damaged'
  | 'finish';

export interface ReservationAction {
  id: ReservationActionId;
  label: string;
  icon: string;
  /** Statut logistique cible ; absent pour « Payer » (géré par un paiement). */
  logisticStatus?: string;
  /** Action irréversible : demander une confirmation. */
  danger: boolean;
}

type ActionView = Omit<ReservationAction, 'logisticStatus'>;

const PAY: ActionView = { id: 'pay', label: 'Payer', icon: 'bi-credit-card', danger: false };

const BY_TARGET: Record<string, ActionView> = {
  Confirmed: { id: 'confirm', label: 'Confirmer', icon: 'bi-check-circle', danger: false },
  Quote: { id: 'toQuote', label: 'Générer le devis', icon: 'bi-file-earmark-text', danger: false },
  Cancelled: { id: 'cancel', label: 'Annuler', icon: 'bi-x-circle', danger: true },
  Deleted: { id: 'delete', label: 'Supprimer', icon: 'bi-trash', danger: true },
  Basket: {
    id: 'restore',
    label: 'Remettre au panier',
    icon: 'bi-arrow-counterclockwise',
    danger: false,
  },
  Draft: {
    id: 'restore',
    label: 'Repasser en brouillon',
    icon: 'bi-arrow-counterclockwise',
    danger: false,
  },
  PickedUp: { id: 'pickUp', label: 'Sortie du matériel', icon: 'bi-box-arrow-right', danger: false },
  Returned: {
    id: 'return',
    label: 'Retour du matériel',
    icon: 'bi-box-arrow-in-left',
    danger: false,
  },
  Checked: { id: 'check', label: 'Matériel vérifié', icon: 'bi-clipboard-check', danger: false },
  Damaged: {
    id: 'damaged',
    label: 'Matériel endommagé',
    icon: 'bi-exclamation-triangle',
    danger: false,
  },
  Finished: { id: 'finish', label: 'Terminer', icon: 'bi-flag', danger: false },
};

const ACCEPT_QUOTE: ActionView = {
  id: 'acceptQuote',
  label: 'Accepter le devis',
  icon: 'bi-file-earmark-check',
  danger: false,
};

/** Boutons correspondant aux prochains statuts renvoyés par l'API. */
export function toReservationActions(
  currentStatus: unknown,
  next: NextStatuses | null,
): ReservationAction[] {
  if (!next) return [];
  const actions: ReservationAction[] = next.PaymentType ? [{ ...PAY }] : [];
  for (const status of next.LogisticStatuses) {
    const view =
      status === 'Confirmed' && String(currentStatus) === 'Quote' ? ACCEPT_QUOTE : BY_TARGET[status];
    if (view) actions.push({ ...view, logisticStatus: status });
  }
  return actions;
}
