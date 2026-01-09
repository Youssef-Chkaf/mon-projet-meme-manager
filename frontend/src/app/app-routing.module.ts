import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { LoginComponent } from './pages/login/login.component';
import { GalleryComponent } from './pages/gallery/gallery.component';
import { RegisterComponent } from './pages/register/register.component';
import { AuthCallbackComponent } from './pages/auth-callback/auth-callback.component';
import { MemeFormComponent } from './pages/meme-form/meme-form.component';
import { MemeDetailComponent } from './pages/meme-detail/meme-detail.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { PublicProfileComponent } from './pages/public-profile/public-profile.component';
import { ExploreComponent } from './pages/explore/explore.component';
import { ActivityComponent } from './pages/activity/activity.component';
import { ModerationComponent } from './pages/moderation/moderation.component';
import { AuthGuard } from './shared/guards/auth.guard';

const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'auth/callback', component: AuthCallbackComponent },
  { path: 'gallery', component: GalleryComponent },
  { path: 'explore', component: ExploreComponent },
  { path: 'activity', component: ActivityComponent, canActivate: [AuthGuard] },
  { path: 'upload', component: MemeFormComponent, canActivate: [AuthGuard] },
  { path: 'meme/:id', component: MemeDetailComponent },
  { path: 'profile', component: ProfileComponent, canActivate: [AuthGuard] },
  { path: 'moderation', component: ModerationComponent, canActivate: [AuthGuard] },
  { path: 'user/:id', component: PublicProfileComponent },
  { path: '', redirectTo: '/gallery', pathMatch: 'full' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
