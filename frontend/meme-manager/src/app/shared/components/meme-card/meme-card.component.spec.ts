import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MemeCardComponent } from './meme-card.component';
import { DirectusService } from '../../services/directus.service';

class DirectusServiceStub {
  getAssetUrl() {
    return 'http://localhost/asset';
  }
}

describe('MemeCardComponent', () => {
  let component: MemeCardComponent;
  let fixture: ComponentFixture<MemeCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [MemeCardComponent],
      providers: [{ provide: DirectusService, useClass: DirectusServiceStub }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MemeCardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
