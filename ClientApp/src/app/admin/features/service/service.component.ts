import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ServiceType } from '../../../Enum/service-type';
import { BootstrapToastService } from '../../../services/bootstrap-toast.service';
import { ServiceService } from '../../../services/service.service';

const SERVICE_TYPE_LABELS: Record<string, string> = {
  Labor: "Main d'œuvre",
  Transport: 'Transport',
  Repair: 'Réparation',
};

@Component({
  selector: 'app-service',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, RouterLink],
  templateUrl: './service.component.html',
  styleUrl: './service.component.css',
})
export class ServiceComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly serviceService = inject(ServiceService);
  private readonly toast = inject(BootstrapToastService);

  readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';
  readonly isCreating = !this.id;
  readonly saving = signal(false);
  readonly types = Object.entries(SERVICE_TYPE_LABELS).map(([value, label]) => ({ value, label }));

  readonly form = this.fb.nonNullable.group({
    reference: ['', Validators.required],
    name: ['', Validators.required],
    type: ['Labor', Validators.required],
    dailyPriceHT: [0, [Validators.required, Validators.min(0)]],
    isDailyPrice: [true],
  });

  ngOnInit(): void {
    if (this.isCreating) return;

    this.serviceService.getById(this.id).subscribe({
      next: (service) => {
        if (!service) {
          this.toast.error('Service', 'Service introuvable.', 404);
          void this.router.navigate(['/backoffice/services']);
          return;
        }
        this.form.patchValue({
          reference: service.Reference,
          name: service.Name,
          type: typeof service.Type === 'number' ? ServiceType[service.Type] : String(service.Type),
          dailyPriceHT: service.DailyPriceHT,
          isDailyPrice: service.IsDailyPrice,
        });
      },
      error: () => this.toast.error('Service', 'Impossible de charger le service.', 500),
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload = this.form.getRawValue();
    this.saving.set(true);
    const request = this.isCreating
      ? this.serviceService.create(payload)
      : this.serviceService.update(this.id, payload);

    request.subscribe({
      next: () => {
        this.toast.success('Service', this.isCreating ? 'Service créé.' : 'Service mis à jour.');
        void this.router.navigate(['/backoffice/services']);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.toast.error('Service', this.errorMessage(error), error.status);
      },
    });
  }

  hasError(controlName: string, error: string): boolean {
    const control = this.form.get(controlName);
    return !!control && control.hasError(error) && (control.dirty || control.touched);
  }

  private errorMessage(error: HttpErrorResponse): string {
    switch (error.status) {
      case 409:
        return "L'enregistrement est refusé (règle métier).";
      case 422:
        return 'Les informations saisies sont invalides.';
      default:
        return "Le service n'a pas pu être enregistré.";
    }
  }
}
