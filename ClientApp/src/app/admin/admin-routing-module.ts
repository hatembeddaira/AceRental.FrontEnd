import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ServicesComponent } from './features/services/services.component';
import { ServiceComponent } from './features/service/service.component';
import { PackComponent } from './features/pack/pack.component';
import { EquipmentsComponent } from './features/equipments/equipments.component';
import { EquipmentComponent } from './features/equipment/equipment.component';
import { PacksComponent } from './features/packs/packs.component';
import { ClientsComponent } from './features/clients/clients.component';
import { ClientComponent } from './features/client/client.component';
import { ReservationsComponent } from './features/reservations/reservations.component';
import { ReservationComponent } from './features/reservation/reservation.component';
import { DevisComponent } from './features/devis/devis.component';
import { DevisViewerComponent } from './features/devis/devis-viewer/devis-viewer.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { authGuard, backOfficeGuard } from '../core/auth.guard';

const routes: Routes = [
  {
    path: '',
    canActivate: [authGuard, backOfficeGuard],
    children: [
      {
        path: '',
        component: DashboardComponent,
        data: {
          breadcrumbParents: [{ label: 'Acceuil', url: '/' }],
        },
      },
      {
        path: 'services',
        component: ServicesComponent,
        data: {
          breadcrumb: 'Services',
          breadcrumbParents: [{ label: 'Acceuil', url: '/backoffice' }],
        },
      },
      {
        path: 'service',
        component: ServiceComponent,
        data: {
          breadcrumb: 'Nouveau service',
          breadcrumbParents: [
            { label: 'Acceuil', url: '/backoffice' },
            { label: 'Services', url: '/backoffice/services' },
          ],
        },
      },
      {
        path: 'service/:id',
        component: ServiceComponent,
        data: {
          breadcrumb: 'Modifier le service',
          breadcrumbParents: [
            { label: 'Acceuil', url: '/backoffice' },
            { label: 'Services', url: '/backoffice/services' },
          ],
        },
      },
      {
        path: 'equipments',
        component: EquipmentsComponent,
        data: {
          breadcrumb: 'Equipments',
          breadcrumbParents: [{ label: 'Acceuil', url: '/backoffice' }],
        },
      },
      {
        path: 'equipment',
        component: EquipmentComponent,
        data: {
          breadcrumb: 'Créer un équipement',
          breadcrumbParents: [
            { label: 'Acceuil', url: '/backoffice' },
            { label: 'Equipments', url: '/backoffice/equipments' },
          ],
        },
      },
      {
        path: 'equipment/:id',
        component: EquipmentComponent,
        data: {
          breadcrumb: 'Equipement détails',
          breadcrumbParents: [
            { label: 'Acceuil', url: '/backoffice' },
            { label: 'Equipments', url: '/backoffice/equipments' },
          ],
        },
      },
      {
        path: 'packs',
        component: PacksComponent,
        data: {
          breadcrumb: 'Packs',
          breadcrumbParents: [{ label: 'Acceuil', url: '/backoffice' }],
        },
      },
      {
        path: 'pack',
        component: PackComponent,
        data: {
          breadcrumb: 'Nouveau pack',
          breadcrumbParents: [
            { label: 'Acceuil', url: '/backoffice' },
            { label: 'Packs', url: '/backoffice/packs' },
          ],
        },
      },
      {
        path: 'pack/:id',
        component: PackComponent,
        data: {
          breadcrumb: 'Détail du pack',
          breadcrumbParents: [
            { label: 'Acceuil', url: '/backoffice' },
            { label: 'Packs', url: '/backoffice/packs' },
          ],
        },
      },
      {
        path: 'clients',
        component: ClientsComponent,
        data: {
          breadcrumb: 'Clients',
          breadcrumbParents: [{ label: 'Acceuil', url: '/backoffice' }],
        },
      },
      {
        path: 'client',
        component: ClientComponent,
        data: {
          breadcrumb: 'Créer un client',
          breadcrumbParents: [
            { label: 'Acceuil', url: '/backoffice' },
            { label: 'Clients', url: '/backoffice/clients' },
          ],
        },
      },
      {
        path: 'client/:id',
        component: ClientComponent,
        data: {
          breadcrumb: 'Fiche client',
          breadcrumbParents: [
            { label: 'Acceuil', url: '/backoffice' },
            { label: 'Clients', url: '/backoffice/clients' },
          ],
        },
      },
      {
        path: 'reservations',
        component: ReservationsComponent,
        data: {
          breadcrumb: 'Reservations',
          breadcrumbParents: [{ label: 'Acceuil', url: '/' }],
        },
      },
      {
        path: 'reservation',
        component: ReservationComponent,
        data: {
          breadcrumb: 'Créer une reservation',
          breadcrumbParents: [
            { label: 'Acceuil', url: '/' },
            { label: 'Reservations ', url: '/backoffice/reservations' },
          ],
        },
      },
      {
        path: 'reservation/:id',
        component: ReservationComponent,
        data: {
          breadcrumb: 'Reservation détails',
          breadcrumbParents: [
            { label: 'Acceuil', url: '/' },
            { label: 'Reservations ', url: '/backoffice/reservations' },
          ],
        },
      },
      {
        path: 'devis',
        component: DevisComponent,
        data: {
          breadcrumb: 'Devis',
          breadcrumbParents: [{ label: 'Acceuil', url: '/' }],
        },
      },
      {
        path: 'devis/:id',
        component: DevisViewerComponent,
        data: {
          breadcrumb: 'Devis Viewer',
          breadcrumbParents: [{ label: 'Acceuil', url: '/' }],
        },
      },
    ],
  },
];
@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AdminRoutingModule {}
