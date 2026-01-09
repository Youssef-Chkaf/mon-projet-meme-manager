import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { LoginComponent } from './pages/login/login.component';
import { GalleryComponent } from './pages/gallery/gallery.component';
import { RegisterComponent } from './pages/register/register.component';
import { AuthCallbackComponent } from './pages/auth-callback/auth-callback.component';
import { MemeCardComponent } from './shared/components/meme-card/meme-card.component';
import { MemeFormComponent } from './pages/meme-form/meme-form.component';
import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { SpinnerComponent } from './shared/components/spinner/spinner.component';
import { TagChipComponent } from './shared/components/tag-chip/tag-chip.component';
import { UploadZoneComponent } from './shared/components/upload-zone/upload-zone.component';
import { SearchBarComponent } from './shared/components/search-bar/search-bar.component';
import { MemeDetailComponent } from './pages/meme-detail/meme-detail.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { CommentsComponent } from './shared/components/comments/comments.component';
import { PublicProfileComponent } from './pages/public-profile/public-profile.component';
import { ExploreComponent } from './pages/explore/explore.component';
import { ActivityComponent } from './pages/activity/activity.component';
import { BottomNavComponent } from './shared/components/bottom-nav/bottom-nav.component';
import { ModerationComponent } from './pages/moderation/moderation.component';

@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,
    GalleryComponent,
    RegisterComponent,
    AuthCallbackComponent,
    MemeCardComponent,
    MemeFormComponent,
    NavbarComponent,
    SpinnerComponent,
    TagChipComponent,
    UploadZoneComponent,
    SearchBarComponent,
    MemeDetailComponent,
    ProfileComponent,
    PublicProfileComponent,
    ExploreComponent,
    ActivityComponent,
    BottomNavComponent,
    ModerationComponent
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    HttpClientModule,
    ReactiveFormsModule,
    FormsModule,
    CommentsComponent
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
