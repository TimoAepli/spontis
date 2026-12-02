import { Component, inject } from '@angular/core';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  beerOutline,
  footballOutline,
  location as locationFilled,
  locationOutline,
  lockClosedOutline,
  navigateOutline,
  peopleOutline,
  personOutline,
  restaurantOutline,
  shapesOutline,
  ticketOutline,
  timeOutline,
} from 'ionicons/icons';
import { filter } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [IonApp, IonRouterOutlet],
  templateUrl: './app.html',
})
export class App {
  constructor() {
    // Icons, die an mehreren Stellen gebraucht werden (Kategorien, Ort, Person …)
    addIcons({
      footballOutline,
      beerOutline,
      restaurantOutline,
      ticketOutline,
      shapesOutline,
      locationOutline,
      location: locationFilled,
      personOutline,
      peopleOutline,
      lockClosedOutline,
      navigateOutline,
      timeOutline,
    });
    // Neue Version veröffentlicht? Sofort neu laden, damit Testpersonen immer den aktuellen Stand sehen.
    // (Der Service Worker speichert die App sonst bis zum übernächsten Öffnen.)
    const updates = inject(SwUpdate);
    if (updates.isEnabled) {
      updates.versionUpdates
        .pipe(filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY'))
        .subscribe(() => document.location.reload());
    }
  }
}
