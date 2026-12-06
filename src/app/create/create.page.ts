import { Component, ElementRef, OnInit, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonDatetime,
  IonDatetimeButton,
  IonFooter,
  IonHeader,
  IonIcon,
  IonInput,
  IonPopover,
  IonSpinner,
  IonTitle,
  IonToggle,
  IonToolbar,
  ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { add, gitNetworkOutline, globeOutline, remove } from 'ionicons/icons';
import { AuthService } from '../core/auth.service';
import { DataSource } from '../core/data/data-source';
import {
  ActivityDraft,
  clampLimit,
  clampParticipants,
  MAX_LIMIT,
  MAX_PARTICIPANTS,
  MIN_PARTICIPANTS,
  validateDraft,
} from '../core/logic/activity-draft';
import {
  dayAt,
  dayOfMonth,
  dayTitle,
  formatTime,
  isoForDay,
  isToday,
  longDate,
  suggestStart,
  timeFromIso,
  upcomingDays,
  weekdayAbbr,
  zurichDay,
} from '../core/logic/time';
import { Suggestion, suggestionsFor } from '../core/logic/suggestions';
import { defaultVisibility, switchTimeIn } from '../core/logic/visibility';
import { MetricsService } from '../core/metrics.service';
import {
  CATEGORIES,
  Category,
  Visibility,
  VISIBILITY_HINTS,
  VISIBILITY_ICONS,
  VISIBILITY_LABELS,
} from '../core/models';
import { SegmentsComponent } from '../shared/segments.component';
import { LocationPickerComponent, PickedLocation } from './location-picker.component';

/** Wann soll die Sichtbarkeit wechseln? Minuten ab jetzt, oder den bisherigen Zeitpunkt behalten. */
type SwitchDelay = number | 'keep';

/**
 * Aktivität erstellen (/neu) oder eine eigene bearbeiten (/a/:id/bearbeiten).
 * Beim Bearbeiten sind alle Felder vorausgefüllt.
 */
@Component({
  selector: 'app-create',
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonContent,
    IonDatetime,
    IonDatetimeButton,
    IonPopover,
    IonFooter,
    IonInput,
    IonButton,
    IonSpinner,
    IonIcon,
    IonToggle,
    SegmentsComponent,
    LocationPickerComponent,
  ],
  templateUrl: './create.page.html',
  styleUrl: './create.page.scss',
})
export class CreatePage implements OnInit {
  private readonly data = inject(DataSource);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastController);
  private readonly metrics = inject(MetricsService);

  /** Gesetzt beim Bearbeiten (/a/:id/bearbeiten) */
  readonly id = input<string>();
  readonly isEdit = computed(() => !!this.id());

  readonly categories = Object.entries(CATEGORIES) as [Category, (typeof CATEGORIES)[Category]][];
  readonly visibilities: Visibility[] = ['friends', 'friends_of_friends', 'public'];
  readonly visLabels = VISIBILITY_LABELS;
  readonly visHints = VISIBILITY_HINTS;
  readonly visIcons = VISIBILITY_ICONS;
  readonly minAllowed = MIN_PARTICIPANTS;
  readonly maxAllowed = MAX_PARTICIPANTS;
  readonly maxLimit = MAX_LIMIT;
  readonly switchDelays = [30, 60, 120, 180];

  // Formularwerte
  readonly category = signal<Category | null>(null);
  readonly title = signal('');
  readonly day = signal(zurichDay(new Date()));
  readonly time = signal(formatTime(suggestStart()));
  readonly lat = signal<number | null>(null);
  readonly lng = signal<number | null>(null);
  readonly placeName = signal('');
  readonly minParticipants = signal(3);
  readonly limitOn = signal(false);
  readonly maxParticipants = signal(6);
  readonly visibility = signal<Visibility>('friends');
  readonly switchOn = signal(false);
  readonly visibilityAfter = signal<Visibility>('public');
  readonly switchDelay = signal<SwitchDelay>(60);
  /** Hat die Person die Sichtbarkeit selbst gewählt? Dann nicht mehr automatisch ändern. */
  private visibilityTouched = false;

  // Bearbeiten: Ausgangslage
  readonly loading = signal(false);
  readonly initialPoint = signal<{ lat: number; lng: number } | null>(null);
  private original: { day: string; time: string } | undefined;
  private currentCount = 0;
  readonly existingSwitchAt = signal<Date | null>(null);

  readonly submitted = signal(false);
  readonly busy = signal(false);

  readonly draft = computed<ActivityDraft>(() => ({
    category: this.category(),
    title: this.title(),
    day: this.day(),
    time: this.time(),
    lat: this.lat(),
    lng: this.lng(),
    placeName: this.placeName(),
    minParticipants: this.minParticipants(),
    maxParticipants: this.limitOn() ? this.maxParticipants() : null,
    visibility: this.visibility(),
    visibilityAfter: this.switchOn() ? this.visibilityAfter() : null,
  }));
  readonly errors = computed(() =>
    validateDraft(this.draft(), { currentCount: this.currentCount, original: this.original }),
  );
  /** Fehler erst nach dem ersten Absenden anzeigen. */
  readonly shownErrors = computed(() => (this.submitted() ? this.errors() : {}));

  /** Mögliche Ziele für den Wechsel: alle ausser der jetzigen Sichtbarkeit */
  readonly switchTargets = computed(() => this.visibilities.filter((v) => v !== this.visibility()));

  /** Vorschläge unter dem Titel: passend zu Kategorie und eingegebenem Titel (nur beim Erstellen) */
  readonly suggestions = computed(() => (this.isEdit() ? [] : suggestionsFor(this.category(), this.title())));

  categoryIcon(c: Category): string {
    return CATEGORIES[c].icon;
  }

  /** Ist dieser Vorschlag gerade übernommen? */
  isApplied(s: Suggestion): boolean {
    return this.title() === s.title && this.lat() === s.lat && this.lng() === s.lng;
  }

  /** Vorschlag übernehmen: Titel und Treffpunkt werden überschrieben, Kategorie passend gesetzt. */
  applySuggestion(s: Suggestion): void {
    if (this.category() !== s.category) this.selectCategory(s.category);
    this.title.set(s.title);
    this.lat.set(s.lat);
    this.lng.set(s.lng);
    this.placeName.set(s.placeName);
    // Karte zeigt den neuen Treffpunkt
    this.initialPoint.set({ lat: s.lat, lng: s.lng });
  }

  /** Wählbare Tage: heute bis in 7 Tagen («Heute», «Morgen», «Mi 9.») */
  readonly days = upcomingDays().map((d, i) => ({
    value: d,
    weekday: i === 0 ? 'Heute' : i === 1 ? 'Morgen' : weekdayAbbr(d),
    date: dayOfMonth(d),
  }));
  /** Beim Bearbeiten kann der bisherige Tag schon vorbei sein → trotzdem anzeigen */
  readonly dayOptions = computed(() => {
    const d = this.day();
    return this.days.some((x) => x.value === d)
      ? this.days
      : [{ value: d, weekday: weekdayAbbr(d), date: dayOfMonth(d) }, ...this.days];
  });
  /** «heute», «morgen», sonst «Samstag, 12. Dezember» */
  readonly dayHeading = computed(() => {
    const t = dayTitle(this.day());
    return t === 'Heute' || t === 'Morgen' ? t.toLowerCase() : longDate(this.day());
  });
  readonly isTodaySelected = computed(() => this.day() === zurichDay(new Date()));

  /** Schnellwahl für die Startzeit (nur heute) */
  readonly quickTimes = computed(() => {
    if (!this.isTodaySelected()) return [];
    const now = new Date();
    const fiveMin = 5 * 60000;
    return [30, 60, 120]
      .map((min) => {
        // auf 5 Minuten aufgerundet, damit es «18:35» statt «18:33» heisst
        const t = new Date(Math.ceil((now.getTime() + min * 60000) / fiveMin) * fiveMin);
        return { label: min < 60 ? `in ${min} Min.` : `in ${min / 60} Std.`, value: formatTime(t), today: isToday(t, now) };
      })
      .filter((q) => q.today);
  });

  // Zeit-Rad: ion-datetime braucht ein Datum mit Uhrzeit («2026-12-02T18:30»)
  readonly timeIso = computed(() => isoForDay(this.day(), this.time()));

  private readonly suggestRow = viewChild<ElementRef<HTMLElement>>('suggestRow');

  constructor() {
    addIcons({ add, remove, globeOutline, gitNetworkOutline });
    // Neue Reihenfolge der Vorschläge → wieder beim ersten (passendsten) beginnen
    const order = computed(() => this.suggestions().map((s) => s.title).join('|'));
    effect(() => {
      order();
      const row = this.suggestRow()?.nativeElement;
      if (row) requestAnimationFrame(() => (row.scrollLeft = 0));
    });
  }

  async ngOnInit(): Promise<void> {
    const id = this.id();
    if (!id) {
      this.metrics.formOpened();
      return;
    }
    // Bearbeiten: Aktivität laden und Felder füllen
    this.loading.set(true);
    await this.auth.init();
    const a = await this.data.getActivity(id).catch(() => null);
    if (!a || a.creatorId !== this.auth.profile()?.id) {
      await this.router.navigate(['/a', id], { replaceUrl: true });
      return;
    }
    this.category.set(a.category);
    this.title.set(a.title);
    this.day.set(zurichDay(a.startsAt));
    this.time.set(formatTime(a.startsAt));
    this.original = { day: this.day(), time: this.time() };
    this.lat.set(a.lat);
    this.lng.set(a.lng);
    this.initialPoint.set({ lat: a.lat, lng: a.lng });
    this.placeName.set(a.placeName);
    this.minParticipants.set(a.minParticipants);
    this.limitOn.set(a.maxParticipants !== null);
    this.maxParticipants.set(a.maxParticipants ?? Math.max(6, a.minParticipants));
    this.currentCount = a.participantCount;
    this.visibility.set(a.visibility);
    this.visibilityTouched = true;
    if (a.visibilityAfter && a.visibilitySwitchAt) {
      this.switchOn.set(true);
      this.visibilityAfter.set(a.visibilityAfter);
      this.existingSwitchAt.set(a.visibilitySwitchAt);
      this.switchDelay.set('keep');
    }
    this.loading.set(false);
  }

  onTimeChange(value: string | string[] | null | undefined): void {
    const time = timeFromIso(Array.isArray(value) ? value[0] : value);
    if (time) this.time.set(time);
  }

  selectCategory(c: Category): void {
    this.category.set(c);
    if (!this.visibilityTouched) this.visibility.set(defaultVisibility(c));
  }

  selectVisibility(v: Visibility): void {
    this.visibilityTouched = true;
    this.visibility.set(v);
    // Wechsel-Ziel darf nicht gleich der jetzigen Sichtbarkeit sein
    if (this.visibilityAfter() === v) this.visibilityAfter.set(this.switchTargets()[0]);
  }

  setSwitchOn(on: boolean): void {
    this.switchOn.set(on);
    if (on && this.visibilityAfter() === this.visibility()) this.visibilityAfter.set(this.switchTargets()[0]);
  }

  changeParticipants(delta: number): void {
    this.minParticipants.update((n) => clampParticipants(n + delta));
    // Limit nie unter der Mindestanzahl
    if (this.maxParticipants() < this.minParticipants()) this.maxParticipants.set(this.minParticipants());
  }

  changeLimit(delta: number): void {
    this.maxParticipants.update((n) => clampLimit(n + delta, this.minParticipants()));
  }

  onPicked(loc: PickedLocation): void {
    this.lat.set(loc.lat);
    this.lng.set(loc.lng);
    if (loc.name) this.placeName.set(loc.name);
  }

  delayLabel(min: number): string {
    return min < 60 ? `in ${min} Min.` : `in ${min / 60} Std.`;
  }

  keepLabel(): string {
    const at = this.existingSwitchAt();
    return at ? `um ${formatTime(at)} (bisher)` : '';
  }

  async submit(): Promise<void> {
    this.submitted.set(true);
    if (Object.keys(this.errors()).length > 0) {
      document.querySelector('.has-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const d = this.draft();
    const delay = this.switchDelay();
    const switchAt = !this.switchOn()
      ? null
      : delay === 'keep'
        ? this.existingSwitchAt()
        : switchTimeIn(delay);
    const input = {
      category: d.category!,
      title: d.title,
      startsAt: dayAt(d.day, d.time)!,
      lat: d.lat!,
      lng: d.lng!,
      placeName: d.placeName,
      minParticipants: d.minParticipants,
      maxParticipants: d.maxParticipants,
      visibility: d.visibility,
      visibilityAfter: switchAt ? d.visibilityAfter : null,
      visibilitySwitchAt: switchAt,
    };

    this.busy.set(true);
    try {
      const editId = this.id();
      if (editId) {
        await this.data.updateActivity(editId, input);
        await this.toast('Änderungen gespeichert.');
        await this.router.navigate(['/a', editId], { replaceUrl: true });
      } else {
        const id = await this.data.createActivity(input);
        this.metrics.activityCreated();
        await this.router.navigate(['/a', id], { replaceUrl: true });
      }
    } catch (e) {
      console.error('Speichern fehlgeschlagen', e);
      const belowCount = String((e as { message?: string })?.message ?? '').includes('max_below_count');
      await this.toast(
        belowCount
          ? 'Das Limit ist kleiner als die Zahl der Zugesagten.'
          : 'Speichern hat nicht geklappt. Prüfe die Internetverbindung.',
        'danger',
      );
    } finally {
      this.busy.set(false);
    }
  }

  private async toast(message: string, color?: string): Promise<void> {
    const t = await this.toasts.create({ message, duration: 3000, color, position: 'top' });
    await t.present();
  }
}
