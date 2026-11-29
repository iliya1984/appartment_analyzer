import { DELTA_THRESHOLD } from '@/domain/insights';
import { kindLabel, outdoorLabel, pct, storageLevelLabel, categoryLabel } from '@/domain/format';
import { apartmentNoteDisplays, type NotesSnapshot } from '@/domain/notes';
import type { Apartment } from '@/domain/types';
import { he } from '@/i18n/he';
import type { TagTone } from '@/shared/ui/Content';

export interface CardTag {
  key: string;
  tone: TagTone;
  text: string;
}

/** Tags shown on an apartment card, in display order. */
export function cardTags(a: Apartment): CardTag[] {
  const tags: CardTag[] = [{ key: 'cat', tone: 'default', text: categoryLabel(a.category) }];
  if (a.kind !== 'T') tags.push({ key: 'kind', tone: 'default', text: kindLabel(a.kind) });
  tags.push({ key: 'out', tone: 'default', text: outdoorLabel(a) });
  tags.push({
    key: 'sto',
    tone: 'default',
    text:
      a.storage.floor === 'קרקע'
        ? he.card.storageGround
        : he.card.storageLevel(storageLevelLabel(a.storage.floor)),
  });
  if (a.balconyDirection)
    tags.push({
      key: 'dir',
      tone: 'default',
      text: he.card.balconyDirection(he.balconyDirections[a.balconyDirection]),
    });
  const delta = a.comparison?.delta;
  if (delta != null) {
    tags.push({
      key: 'delta',
      tone: delta <= -DELTA_THRESHOLD ? 'good' : delta >= DELTA_THRESHOLD ? 'bad' : 'default',
      text: he.card.vsPeers(pct(delta)),
    });
  } else {
    tags.push({ key: 'delta', tone: 'warn', text: he.card.priceNotPublished });
  }
  return tags;
}

/** The apartment's notes as tags: "label: value" for a note with text, the label when checked. */
export function noteTags(notes: NotesSnapshot, apartmentId: string): CardTag[] {
  return apartmentNoteDisplays(notes, apartmentId).map((n) => ({
    key: `note:${n.code}`,
    tone: 'note',
    text: n.value != null ? he.notes.tag(n.label, n.value) : n.label,
  }));
}
