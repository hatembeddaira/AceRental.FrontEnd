import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import * as permission from '../../core/permissions';
import { SocialLinksComponent } from '../social-links/social-links.component';
import { NewsletterFormComponent } from '../newsletter-form/newsletter-form.component';
import { CONTACT_PHONE_LABEL } from '../site-info';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink, SocialLinksComponent],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.css',
})
export class FooterComponent {
  readonly permission = permission;
  readonly phoneLabel = CONTACT_PHONE_LABEL;

  constructor(public readonly authService: AuthService) {}
}
