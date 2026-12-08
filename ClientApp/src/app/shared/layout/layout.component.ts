import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PromoComponent } from '../promo/promo.component';
import { HeaderComponent } from '../header/header.component';
import { BreadcrumbComponent } from '../../public/features/acceuil/breadcrumb/breadcrumb.component';
import { FooterComponent } from '../footer/footer.component';

@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, PromoComponent, HeaderComponent, BreadcrumbComponent, FooterComponent],
  templateUrl: './layout.component.html',
})
export class LayoutComponent {}
