// Commandless classification heuristics for MVP
// Output is intentionally simple and stable so the UI can evolve.

const dateLike = /\b(?:\d{1,2}[\/-]\d{1,2}(?:[\/-]\d{2,4})?|today|tomorrow|tonight|next\s+(?:week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b/i;
const timeLike = /\b(?:\d{1,2}:\d{2}\s*(?:am|pm)?|\d{1,2}\s*(?:am|pm))\b/i;
const taskLike = /\b(?:please|plz|can you|could you|need to|remind me|todo|to-do|buy|call|email|send|pay|book|schedule)\b/i;

export function classifyText(text = '') {
  const t = (text || '').trim();
  if (!t) return { kind: 'note', confidence: 0.2, signals: ['empty'] };

  const signals = [];

  if (t.includes('?')) signals.push('question_mark');
  if (taskLike.test(t)) signals.push('task_like');
  if (dateLike.test(t)) signals.push('date_like');
  if (timeLike.test(t)) signals.push('time_like');

  // Simple precedence:
  // - event if date/time present (even if task) so it appears in pipeline/review later
  // - task if task-like or imperative
  // - question if contains '?'
  // - note otherwise
  let kind = 'note';
  let confidence = 0.55;

  if (signals.includes('date_like') || signals.includes('time_like')) {
    kind = 'event';
    confidence = 0.7;
  } else if (signals.includes('task_like') || /^[A-Z].*\bplease\b/i.test(t)) {
    kind = 'task';
    confidence = 0.7;
  } else if (signals.includes('question_mark')) {
    kind = 'question';
    confidence = 0.65;
  }

  return { kind, confidence, signals };
}
