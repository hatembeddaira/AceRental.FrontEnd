import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONTACT_PHONE, CONTACT_PHONE_LABEL } from '../../../../shared/site-info';

@Component({
  selector: 'app-dj',
  imports: [RouterLink],
  templateUrl: './dj.component.html',
})
export class DjComponent {
  readonly phone = CONTACT_PHONE;
  readonly phoneLabel = CONTACT_PHONE_LABEL;
}
