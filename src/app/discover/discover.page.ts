import { Component, computed, inject, OnDestroy, signal } from '@angular/core';
import {
  IonContent,
  IonHeader,
  IonLabel,
  IonRefresher,
  IonRefresherContent,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonToolbar,
  ViewWillEnter,
} from '@ionic/angular/standalone';
import { DataSource } from '../core/data/data-source';
import { isDemoMode } from '../core/demo-mode';
import { AuthService } from '../core/auth.service';
import { ActivityGroup, GROUP_LABELS, groupActivities, groupOf } from '../core/logic/groups';
import { sortByStart } from '../core/logic/time';
import { Activity } from '../core/models';
import { ActivityCardComponent } from './activity-card.component';
import { ActivityMapComponent } from './activity-map.component';

type View = 'liste' | 'karte';

/** Entdecken: Aktivitäten von heute als Liste oder auf der Karte. */
@Component({
  selector: 'app-discover',
  imports: [
    IonHeader,
    IonToolbar,
    IonContent,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonRefresher,
    IonRefresherContent,
    IonSpinner,
    ActivityCardComponent,
    ActivityMapComponent,
  ],
  templateUrl: './discover.page.html',
  styleUrl: './discover.page.scss',
})
export class DiscoverPage implements ViewWillEnter, OnDestroy {
  private readonly data = inject(DataSource);
  private readonly auth = inject(AuthService);

  readonly view = signal<View>('liste');
  /** Demo-Modus gut sichtbar markieren */
  readonly demo = isDemoMode();
  /** «Mittwoch, 2. Dezember» */
  readonly todayLabel = new Intl.DateTimeFormat('de-CH', {
    timeZone: 'Europe/Zurich',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly now = signal(new Date());
  private readonly all = signal<Activity[]>([]);

  /** Filter oben: alle oder nur eine Gruppe (gilt für Liste und Karte) */
  readonly filter = signal<'all' | Exclude<ActivityGroup, 'mine'>>('all');
  readonly filters = [
    { value: 'all' as const, label: 'Alle' },
    { value: 'friends' as const, label: GROUP_LABELS.friends },
    { value: 'with_friends' as const, label: GROUP_LABELS.with_friends },
    { value: 'public' as const, label: GROUP_LABELS.public },
  ];
  readonly groupLabels = GROUP_LABELS;
  private readonly myId = computed(() => this.auth.profile()?.id ?? null);

  /** Nach Startzeit sortiert und nach dem gewählten Filter */
  readonly activities = computed(() => {
    const f = this.filter();
    const sorted = sortByStart(this.all());
    return f === 'all' ? sorted : sorted.filter((a) => groupOf(a, this.myId()) === f);
  });

  /** Für die Liste: Abschnitte «Von dir», «Von Freunden», «Mit Freunden», «Öffentlich» */
  readonly sections = computed(() => groupActivities(this.activities(), this.myId()));

  /** Für die Karte: Gruppe pro Aktivität (Farbe der Pins) */
  readonly groupById = computed(() => {
    const map = new Map<string, ActivityGroup>();
    for (const a of this.activities()) map.set(a.id, groupOf(a, this.myId()));
    return map;
  });

  // «in 25 Min.» jede Minute aktualisieren; geplante Sichtbarkeitswechsel alle 2 Min. nachladen
  private readonly clock = setInterval(() => this.now.set(new Date()), 60_000);
  private readonly refreshTimer = setInterval(() => void this.load(), 120_000);

  private firstLoadDone = false;

  private reloadTimer?: ReturnType<typeof setTimeout>;
  /** Echtzeit: Zusagen und neue Aktivitäten erscheinen ohne Neuladen. */
  private readonly unwatch = this.data.watch(() => {
    clearTimeout(this.reloadTimer);
    this.reloadTimer = setTimeout(() => void this.load(), 400);
  });

  constructor() {
    // Sofort laden, nicht erst nach der Seiten-Animation von Ionic.
    void this.load();
  }

  /** Beim Zurückkehren auf den Tab (z. B. nach dem Erstellen) neu laden. */
  ionViewWillEnter(): void {
    if (this.firstLoadDone) void this.load();
  }

  ngOnDestroy(): void {
    clearInterval(this.clock);
    clearInterval(this.refreshTimer);
    clearTimeout(this.reloadTimer);
    this.unwatch();
  }

  async load(): Promise<void> {
    this.error.set(false);
    try {
      this.all.set(await this.data.listToday());
    } catch (e) {
      console.error('Aktivitäten laden fehlgeschlagen', e);
      this.error.set(true);
    } finally {
      this.loading.set(false);
      this.firstLoadDone = true;
      this.now.set(new Date());
    }
  }

  async refresh(event: CustomEvent): Promise<void> {
    await this.load();
    (event.target as HTMLIonRefresherElement).complete();
  }

  setView(value: unknown): void {
    if (value === 'liste' || value === 'karte') this.view.set(value);
  }
}
