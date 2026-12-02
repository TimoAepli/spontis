import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import * as L from 'leaflet';
import { addBaseTiles } from '../core/map-tiles';
import { ActivityGroup } from '../core/logic/groups';
import { participation } from '../core/logic/participation';
import { ST_GALLEN } from '../core/logic/geo';
import { formatTime } from '../core/logic/time';
import { Activity, CATEGORIES } from '../core/models';

/** Karte mit allen Aktivitäten (Leaflet + OpenStreetMap). Antippen öffnet die Aktivität. */
@Component({
  selector: 'app-activity-map',
  template: `<div #map class="map"></div>`,
  styleUrl: './activity-map.component.scss',
})
export class ActivityMapComponent implements AfterViewInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly mapEl = viewChild.required<ElementRef<HTMLDivElement>>('map');

  readonly activities = input.required<Activity[]>();
  /** Gruppe pro Aktivität (bestimmt die Farbe des Pins) */
  readonly groups = input<Map<string, ActivityGroup>>(new Map());

  private map?: L.Map;
  private markers = L.layerGroup();
  private resizeObserver?: ResizeObserver;

  constructor() {
    // Marker neu zeichnen, sobald sich die Liste ändert.
    effect(() => this.renderMarkers(this.activities()));
  }

  ngAfterViewInit(): void {
    this.map = L.map(this.mapEl().nativeElement, {
      center: [ST_GALLEN.lat, ST_GALLEN.lng],
      zoom: 14,
      zoomControl: false,
      attributionControl: true,
    });
    addBaseTiles(this.map);
    this.markers.addTo(this.map);
    this.renderMarkers(this.activities(), true);

    // Ionic blendet Seiten animiert ein; Leaflet muss danach seine Grösse neu messen.
    // Beim ersten Mal mit echter Grösse den Ausschnitt nochmals auf alle Pins einpassen.
    let fittedWithRealSize = false;
    this.resizeObserver = new ResizeObserver((entries) => {
      this.map?.invalidateSize();
      const height = entries[0]?.contentRect.height ?? 0;
      if (!fittedWithRealSize && height > 100) {
        fittedWithRealSize = true;
        this.renderMarkers(this.activities(), true);
      }
    });
    this.resizeObserver.observe(this.mapEl().nativeElement);
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.map?.remove();
  }

  private renderMarkers(activities: Activity[], fit = false): void {
    if (!this.map) return;
    this.markers.clearLayers();

    for (const a of activities) {
      const p = participation(a.participantCount, a.minParticipants);
      const icon = L.divIcon({
        className: '',
        html: `<div class="sp-pin grp-${this.groups().get(a.id) ?? 'public'}${p.isHappening ? ' happening' : ''}">
                 <ion-icon name="${CATEGORIES[a.category].icon}"></ion-icon>
                 <span class="sp-pin-time">${formatTime(a.startsAt)}</span>
               </div>`,
        // Grösse 0: Der Pin positioniert sich per CSS selbst, die Spitze liegt genau auf dem Treffpunkt.
        iconSize: [0, 0],
      });
      const marker = L.marker([a.lat, a.lng], { icon, title: `${formatTime(a.startsAt)} ${a.title}` });
      marker.on('click', () => this.router.navigate(['/a', a.id]));
      this.markers.addLayer(marker);
    }

    if (fit && activities.length > 0) {
      const bounds = L.latLngBounds(activities.map((a) => [a.lat, a.lng] as L.LatLngTuple));
      this.map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15 });
    }
  }
}
