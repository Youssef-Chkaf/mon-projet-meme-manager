import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { MemeFormComponent } from './meme-form.component';
import { MemeService } from '../../shared/services/meme.service';
import { AuthService } from '../../shared/services/auth.service';

describe('MemeFormComponent', () => {
  let component: MemeFormComponent;
  let fixture: ComponentFixture<MemeFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [MemeFormComponent],
      imports: [HttpClientTestingModule],
      providers: [MemeService, AuthService]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MemeFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
