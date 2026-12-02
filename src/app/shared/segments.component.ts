import { Component, computed, input } from '@angular/core';

/**
 * Zusagestand als Segmente: ein Feld pro Person, die es braucht (inkl. Ersteller).
 * Gefüllte Felder = Zusagen. Sobald alle voll sind, werden sie orange («Findet statt»).
 * Mehr Zusagen als nötig erscheinen als «+2».
 */
@Component({
  selector: 'app-segments',
  template: `
    <div
      class="segments"
      [class.done]="done()"
      [class.large]="size() === 'large'"
      role="img"
      [attr.aria-label]="count() + ' von ' + min() + ' dabei'"
    >
      @for (s of slots(); track $index) {
        <span class="seg" [class.on]="s"></span>
      }
      @if (extra() > 0) {
        <span class="extra">+{{ extra() }}</span>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .segments { display: flex; align-items: center; gap: 4px; }
    .seg {
      flex: 1 1 0;
      height: 8px;
      border-radius: 999px;
      background: var(--sp-sunken);
      transition: background-color 250ms ease;
    }
    .large .seg { height: 12px; }
    .seg.on { background: var(--sp-navy); }
    .done .seg.on { background: var(--sp-spark); }
    .extra {
      margin-left: 2px;
      font-size: 13px;
      font-weight: 700;
      color: var(--sp-spark);
    }
  `,
})
export class SegmentsComponent {
  readonly count = input.required<number>();
  readonly min = input.required<number>();
  readonly size = input<'small' | 'large'>('small');

  readonly done = computed(() => this.count() >= this.min());
  readonly slots = computed(() => Array.from({ length: this.min() }, (_, i) => i < this.count()));
  readonly extra = computed(() => Math.max(0, this.count() - this.min()));
}
