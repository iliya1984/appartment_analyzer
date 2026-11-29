/**
 * Notes the ETL computes (view_type, air_directions): each module builds its rows and adds them
 * to set.computedNotes, which replaceProject() writes in the load's transaction.
 */

/**
 * Replaces the computed rows of one note code in set.computedNotes (rows of other codes are kept).
 *
 * @param {import('../../layer/model.mjs').LoadSet} set
 * @param {string} code
 * @param {import('../../layer/notes.mjs').NoteRow[]} rows
 */
export function setComputedNotes(set, code, rows) {
  const prev = set.computedNotes;
  set.computedNotes = {
    codes: [...(prev?.codes ?? []).filter((c) => c !== code), code],
    rows: [...(prev?.rows ?? []).filter((r) => r.note_code !== code), ...rows],
  };
}
