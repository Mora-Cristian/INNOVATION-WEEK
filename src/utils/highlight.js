/**
 * Divide un testo in segmenti normali e segmenti da evidenziare.
 * Gli intervalli sovrapposti vengono ignorati per evitare evidenziazioni doppie.
 */
export function buildHighlightSegments(text = '', clues = []) {
  if (!text) {
    return [];
  }

  const ranges = [];
  const normalizedText = text.toLowerCase();

  clues.forEach((clue) => {
    const needle = String(clue.testo ?? '').toLowerCase();
    if (!needle) {
      return;
    }

    let fromIndex = 0;
    while (fromIndex < normalizedText.length) {
      const start = normalizedText.indexOf(needle, fromIndex);
      if (start === -1) {
        break;
      }
      const end = start + needle.length;
      const overlaps = ranges.some((range) => start < range.end && end > range.start);
      if (!overlaps) {
        ranges.push({ start, end, clue });
      }
      fromIndex = end;
    }
  });

  ranges.sort((first, second) => first.start - second.start);

  const segments = [];
  let cursor = 0;

  ranges.forEach((range) => {
    if (range.start > cursor) {
      segments.push({ text: text.slice(cursor, range.start), clue: null });
    }
    segments.push({ text: text.slice(range.start, range.end), clue: range.clue });
    cursor = range.end;
  });

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), clue: null });
  }

  return segments;
}
