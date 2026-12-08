import { Component } from '@angular/core';
import { CONTACT_PHONE } from '../site-info';

@Component({
  selector: 'app-promo',
  imports: [],
  templateUrl: './promo.component.html',
  styleUrl: './promo.component.css',
})
export class PromoComponent {
  readonly phone = CONTACT_PHONE;
}
