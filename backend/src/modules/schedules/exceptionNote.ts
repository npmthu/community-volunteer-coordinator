const PREFIX = '[EXCEPTION]';

export interface ExceptionNoteData {
  waived: string[];
  conditions: string;
  coordinatorId: number;
  date: string;
}

export function sanitizeExceptionConditions(value: string): string {
  const printable = Array.from(value)
    .filter((character) => {
      const code = character.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join('');
  return printable.replace(/\s+/g, ' ').trim().slice(0, 240);
}

export function buildExceptionNote(data: ExceptionNoteData, existing: string | null): string {
  const conditions = sanitizeExceptionConditions(data.conditions);
  const first = `${PREFIX} waived: ${data.waived.join(', ')} | conditions: ${conditions} | approved by coordinator ${data.coordinatorId} on ${data.date}`;
  const tail = existing
    ?.split('\n')
    .filter((line) => !line.startsWith(PREFIX))
    .join('\n')
    .trim();
  return tail ? `${first}\n${tail}` : first;
}

export function parseExceptionNote(notes: string | null): string | null {
  const first = notes?.split('\n', 1)[0];
  return first?.startsWith(PREFIX) ? first : null;
}

export function notesForVolunteer(notes: string | null): string | null {
  const lines = (notes ?? '').split('\n').filter((line) => !line.startsWith(PREFIX));
  return lines.join('\n').trim() || null;
}

export function protectExceptionNote(previous: string | null, next: string | null): string | null {
  const marker = parseExceptionNote(previous);
  if (!marker) return next;
  return `${marker}${
    next?.split('\n').filter((line) => !line.startsWith(PREFIX)).length
      ? `\n${next
          .split('\n')
          .filter((line) => !line.startsWith(PREFIX))
          .join('\n')}`
      : ''
  }`;
}
