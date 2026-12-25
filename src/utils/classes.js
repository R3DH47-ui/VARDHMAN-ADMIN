export const ALL_CLASSES = Object.freeze([
  'Nursery',
  'LKG',
  'UKG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
]);

export const CANONICAL_CLASS_CODES = Object.freeze([
  'N',
  'LKG',
  'UKG',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  '11',
  '12',
]);

const CODE_TO_DISPLAY = Object.freeze({
  N: 'Nursery',
  LKG: 'LKG',
  UKG: 'UKG',
});

const DISPLAY_TO_CODE = Object.freeze({
  nursery: 'N',
  n: 'N',
  lkg: 'LKG',
  ukg: 'UKG',
});

export function codeToDisplayClass(code) {
  const s = String(code || '').trim();
  if (!s) return '';
  if (CODE_TO_DISPLAY[s]) return CODE_TO_DISPLAY[s];
  if (s.toLowerCase().startsWith('class ')) return s;
  return `Class ${s}`;
}

export function displayToClassCode(label) {
  const s = String(label || '').trim();
  if (!s) return null;
  const lower = s.toLowerCase();
  if (DISPLAY_TO_CODE[lower]) return DISPLAY_TO_CODE[lower];
  const stripped = s.replace(/^class\s+/i, '').trim();
  if (CANONICAL_CLASS_CODES.includes(stripped)) return stripped;
  return null;
}

export function formatClassRange(classes = []) {
  if (!Array.isArray(classes) || classes.length === 0) return '';
  if (classes.length === 1) return classes[0];
  return `${classes[0]} to ${classes[classes.length - 1]}`;
}

export const CLASS_PRESETS = Object.freeze([
  {
    id: 'nursery-class5',
    label: 'Nursery to Class 5',
    classes: ALL_CLASSES.slice(0, 8),
  },
  {
    id: 'nursery-class8',
    label: 'Nursery to Class 8',
    classes: ALL_CLASSES.slice(0, 11),
  },
  {
    id: 'nursery-class12',
    label: 'Nursery to Class 12',
    classes: ALL_CLASSES.slice(0, 15),
  },
  {
    id: 'class1-class12',
    label: 'Class 1 to Class 12',
    classes: ALL_CLASSES.slice(3, 15),
  },
]);

export function getMatchingPresetId(selectedClasses = []) {
  if (!selectedClasses || selectedClasses.length === 0) return null;
  const set = new Set(selectedClasses);
  for (const preset of CLASS_PRESETS) {
    if (
      preset.classes.length === selectedClasses.length &&
      preset.classes.every((c) => set.has(c))
    ) {
      return preset.id;
    }
  }
  return null;
}
