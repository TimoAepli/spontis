import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { checkmarkCircle } from 'ionicons/icons';
import { friendsLine } from '../core/logic/groups';
import { participation, spotsHint } from '../core/logic/participation';
import { formatTime, relativeShort } from '../core/logic/time';
import { CATEGORIES, Activity, VISIBILITY_ICONS } from '../core/models';
import { HappeningBadgeComponent } from '../shared/happening-badge.component';
import { SegmentsComponent } from '../shared/segments.component';

/** Eine Aktivität im Tagesprogramm: Zeit links, Inhalt rechts. */
@Component({
  selector: 'app-activity-card',
  imports: [RouterLink, IonIcon, SegmentsComponent, HappeningBadgeComponent],
  template: `
    @let a = activity();
    @let p = progress();
    <a class="row" [class.happening]="p.isHappening" [routerLink]="['/a', a.id]">
      <div class="rail">
        <span class="time">{{ time() }}</span>
        <span class="relative">{{ relative() }}</span>
      </div>

      <div class="event">
        <div class="top">
          <span class="sp-cat" [attr.aria-label]="category().label"><ion-icon [name]="category().icon" /></span>
          <h2 class="title">{{ a.title }}</h2>
        </div>

        <p class="meta">
          <ion-icon name="location-outline" aria-hidden="true" />
          <span>{{ a.placeName }}</span>
        </p>
        <p class="meta">
          <ion-icon name="person-outline" aria-hidden="true" />
          <span>von {{ a.creatorFirstName }}</span>
          @if (a.visibilityNow !== 'public') {
            <span class="private"><ion-icon [name]="visIcon()" aria-hidden="true" />{{ visLabel() }}</span>
          }
        </p>
        @if (friends()) {
          <p class="meta friends">
            <ion-icon name="people-outline" aria-hidden="true" />
            <span>{{ friends() }}</span>
          </p>
        }

        <div class="status">
          <app-segments [count]="p.count" [min]="p.min" />
          <div class="status-line">
            @if (p.isFull) {
              <span class="full">Ausgebucht</span>
            } @else if (p.isHappening) {
              <app-happening-badge />
            } @else {
              <span class="count">{{ p.count }} von {{ p.min }} dabei</span>
            }
            @if (spots() && !p.isFull) {
              <span class="spots">{{ spots() }}</span>
            }
            @if (a.isJoined) {
              <span class="joined"><ion-icon name="checkmark-circle" aria-hidden="true" />Du bist dabei</span>
            }
          </div>
        </div>
      </div>
    </a>
  `,
  styleUrl: './activity-card.component.scss',
})
export class ActivityCardComponent {
  readonly activity = input.required<Activity>();
  /** Für «in 25 Min.»; von der Seite übergeben, damit alle Karten gleichzeitig aktualisieren. */
  readonly now = input<Date>(new Date());

  readonly category = computed(() => CATEGORIES[this.activity().category]);
  readonly time = computed(() => formatTime(this.activity().startsAt));
  readonly relative = computed(() => relativeShort(this.activity().startsAt, this.now()));
  readonly progress = computed(() =>
    participation(this.activity().participantCount, this.activity().minParticipants, this.activity().maxParticipants),
  );
  readonly spots = computed(() => spotsHint(this.progress()));
  readonly friends = computed(() => friendsLine(this.activity().friendNames));
  readonly visLabel = computed(() =>
    this.activity().visibilityNow === 'friends' ? 'Nur Freunde' : 'Freunde von Freunden',
  );
  readonly visIcon = computed(() => VISIBILITY_ICONS[this.activity().visibilityNow]);

  constructor() {
    addIcons({ checkmarkCircle });
  }
}
