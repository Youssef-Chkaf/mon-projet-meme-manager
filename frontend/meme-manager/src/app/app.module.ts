import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { LoginComponent } from './pages/login/login.component';
import { MemeGalleryComponent } from './pages/meme-gallery/meme-gallery.component';
import { MemeDetailComponent } from './pages/meme-detail/meme-detail.component';
import { CreateMemeComponent } from './pages/create-meme/create-meme.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { MemeCardComponent } from './shared/components/meme-card/meme-card.component';
import { UploadZoneComponent } from './shared/components/upload-zone/upload-zone.component';
import { SearchBarComponent } from './shared/components/search-bar/search-bar.component';
import { TagChipComponent } from './shared/components/tag-chip/tag-chip.component';
import { SpinnerComponent } from './shared/components/spinner/spinner.component';

@NgModule({
  declarations: [
    AppComponent,
    NavbarComponent,
    LoginComponent,
    MemeGalleryComponent,
    MemeDetailComponent,
    CreateMemeComponent,
    ProfileComponent,
    MemeCardComponent,
    UploadZoneComponent,
    SearchBarComponent,
    TagChipComponent,
    SpinnerComponent
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    HttpClientModule,
    ReactiveFormsModule,
    FormsModule
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule {}
