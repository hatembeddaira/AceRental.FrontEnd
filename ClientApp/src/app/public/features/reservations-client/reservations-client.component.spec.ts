import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReservationsClientComponent } from './reservations-client.component';

describe('ReservationsClientComponent', () => {
  let component: ReservationsClientComponent;
  let fixture: ComponentFixture<ReservationsClientComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReservationsClientComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ReservationsClientComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
