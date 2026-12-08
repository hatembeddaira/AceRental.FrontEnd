import { Component, inject, OnInit, signal } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router } from '@angular/router';
import { EquipmentService } from '../../../services/equipment.service';
import { CommonModule } from '@angular/common';
import { EquipmentsDto } from '../../../interfaces/equipment-dto';
import { MatIcon, MatIconModule } from '@angular/material/icon';
import e from 'express';
import { EquipmentCategory } from '../../../Enum/equipment-category';
import { BootstrapToastService } from '../../../services/bootstrap-toast.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-equipment.component',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatDatepickerModule,
    MatIconModule,
    MatSelectModule,
  ],
  templateUrl: './equipment.component.html',
  styleUrl: './equipment.component.css',
})
export class EquipmentComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly toast = inject(BootstrapToastService);
  id!: string;
  readonly isCreating = !this.id;
  readonly saving = signal(false);
  isCreatingMode: boolean = false;
  equipment = signal<any>(null);
  equipmentForm!: FormGroup;
  fileName?: string;
  categoryList: string[] = Object.values(EquipmentCategory).filter(
    (v) => typeof v === 'string',
  ) as string[];
  readonly maxSize = 104857600;
  file_store!: any;
  file_list: Array<string> = [];
  display: FormControl = new FormControl('', Validators.required);
  constructor(
    route: ActivatedRoute,
    private fb: FormBuilder,
    private equipmentService: EquipmentService,
  ) {
    this.id = route.snapshot.paramMap.get('id') || '';
    this.equipmentForm = this.fb.group({
      reference: [''],
      name: ['', [Validators.required]],
      description: ['', Validators.required],
      presentation: ['', Validators.required],
      caracteristiques: ['', Validators.required],
      dailyPriceHT: [0, Validators.required],
      purchasePriceTTC: [0, Validators.required],
      newPurchasePriceTTC: [0, Validators.required],
      totalStock: [0, Validators.required],
      category: ['', Validators.required],
      images: [[]],
    });
  }
  ngOnInit(): void {
    this.loadEquipment();
  }
  loadEquipment() {
    if (!this.id) {
      this.isCreatingMode = true;
      this.initEquipment();
      return;
    }
    this.equipmentService.getById(this.id).subscribe({
      next: (obj) => {
        if (!obj) {
          throw new Error('Equippement introuvable.');
        }

        // obj.images = obj.images || [];
        console.log('Response from API:', this.equipment());
        this.equipment.set(obj);
        this.patchValue(this.equipment());
      },
      error: (err) => console.error(err),
    });
  }
  initEquipment() {
    let obj: EquipmentsDto = {
      Reference: '',
      Name: '',
      DailyPriceHT: 0,
      PurchasePriceTTC: 0,
      NewPurchasePriceTTC: 0,
      TotalStock: 0,
      Category: '',
      Description: '',
      // Presentation: '',
      // Caracteristiques: [],
      // CreatedAt: new Date(),
      // CreatedBy: '',
      // images: [],
      Id: '',
    };
    this.equipment.set(obj);
  }
  patchValue(equipment: EquipmentsDto): void {
    this.equipmentForm.patchValue({
      reference: equipment.Reference,
      name: equipment.Name,
      description: equipment.Description,
      presentation: 'test presentation',
      caracteristiques: 'test caracteristiques',
      dailyPriceHT: equipment.DailyPriceHT,
      purchasePriceTTC: equipment.PurchasePriceTTC,
      newPurchasePriceTTC: equipment.NewPurchasePriceTTC,
      totalStock: equipment.TotalStock,
      category: equipment.Category,
      images: [], //equipment.images ||
    });
  }

  submit(): void {
    console.log('equipmentForm.value', this.equipmentForm.value);
    if (this.equipmentForm.valid) {
      this.saving.set(true);
      // Un champ numérique vidé vaut null : l'API ne sait pas le lire et la commande arriverait à null.
      const value = this.equipmentForm.value;
      const payload = {
        ...value,
        dailyPriceHT: Number(value.dailyPriceHT) || 0,
        purchasePriceTTC: Number(value.purchasePriceTTC) || 0,
        newPurchasePriceTTC: Number(value.newPurchasePriceTTC) || 0,
        totalStock: Math.trunc(Number(value.totalStock) || 0),
      };
      // this.equipmentService.create(payload).subscribe((res) => {
      //   console.log(res);
      // });

      const request = this.isCreating
        ? this.equipmentService.create(payload)
        : this.equipmentService.update(this.id, payload);

      request.subscribe({
        next: () => {
          this.toast.success(
            'Équipement',
            this.isCreating ? 'Équipement créé.' : 'Équipement mis à jour.',
          );
          void this.router.navigate(['/backoffice/equipments']);
        },
        error: (error: HttpErrorResponse) => {
          this.saving.set(false);
          this.toast.error('Équipement', this.errorMessage(error), error.status);
        },
      });
    }
  }
  reset(): void {
    this.patchValue(this.equipment());
  }
  hasError(controlName: string, error: string): boolean {
    const control = this.equipmentForm.get(controlName);
    return !!(control && control.hasError(error) && (control.dirty || control.touched));
  }
  handleFileInputChange(event: any): void {
    this.equipment().images = [];
    const files = event.target.files as FileList;
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) {
        console.log('Only images are supported.');
        return;
      }
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64 = reader.result as string;
        this.equipment().images.push(base64);
        console.log('this.equipment.images', this.equipment().images);
        this.equipmentForm.patchValue({
          images: [...this.equipmentForm.value.images, base64],
        });
        console.log('this.equipmentForm.value.images', this.equipmentForm.value.images);
      };
    });
    let input = event.target as HTMLInputElement;
    input.blur();
  }

  private errorMessage(error: HttpErrorResponse): string {
    switch (error.status) {
      case 404:
        return 'Équipement introuvable.';
      case 409:
        return "Le stock est insuffisant pour l'un des équipements.";
      case 422:
        return 'Les informations saisies sont invalides.';
      default:
        return "L'équipement n'a pas pu être enregistré.";
    }
  }
}
