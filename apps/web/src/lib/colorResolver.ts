const NAMED_INTERIOR_COLORS: Record<string, string> = {
  alabaster: '#F7F5F0',
  'warm linen': '#E6DCCD',
  linen: '#E6DCCD',
  cream: '#F5EFE2',
  ivory: '#FFFFF0',
  greige: '#C8C0B4',
  sand: '#CCB89D',
  taupe: '#B5A899',
  sage: '#9CAF9C',
  'sage mist': '#9CAF9C',
  olive: '#6F806B',
  eucalyptus: '#6F806B',
  mint: '#B8D4C2',
  emerald: '#486357',
  terracotta: '#C67D63',
  blush: '#D9B3A3',
  clay: '#C88D77',
  ochre: '#CFA563',
  mustard: '#D4A84F',
  walnut: '#5B402D',
  espresso: '#4E3729',
  oak: '#B98B56',
  ash: '#D6C7B2',
  slate: '#6C8496',
  navy: '#2C3E50',
  'midnight blue': '#283A4D',
  charcoal: '#3B3D40',
  graphite: '#55565A',
  nero: '#232426',
  champagne: '#E8DEC8',
  lavender: '#B6B2BE',
  'powder blue': '#9DB3C2',
};

function expandShortHex(hex: string): string {
  const clean = hex.replace('#', '').toUpperCase();
  if (clean.length === 3) {
    return `#${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`;
  }
  return `#${clean}`;
}

function toTitleCase(text: string): string {
  return text
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

export function normalizeHex(raw: string | null | undefined): string {
  if (!raw) return '#DDD8CE';
  const trimmed = raw.trim();
  if (/^#?[0-9a-fA-F]{3}$/.test(trimmed) || /^#?[0-9a-fA-F]{6}$/.test(trimmed)) {
    return expandShortHex(trimmed);
  }
  return trimmed.toUpperCase();
}

export function resolveColorInput(rawInput: string): { hex: string; name: string } | null {
  const cleaned = rawInput.trim();
  if (!cleaned) return null;

  // 1. Direct hex (#RGB, #RRGGBB, RGB, RRGGBB)
  if (/^#?[0-9a-fA-F]{3}$/.test(cleaned) || /^#?[0-9a-fA-F]{6}$/.test(cleaned)) {
    const hex = expandShortHex(cleaned);
    const matchedEntry = Object.entries(NAMED_INTERIOR_COLORS).find(([, h]) => h === hex);
    return { hex, name: matchedEntry ? toTitleCase(matchedEntry[0]) : `Custom ${hex}` };
  }

  // 2. Curated interior color names
  const lower = cleaned.toLowerCase();
  if (NAMED_INTERIOR_COLORS[lower]) {
    return { hex: NAMED_INTERIOR_COLORS[lower], name: toTitleCase(cleaned) };
  }

  // 3. Standard browser CSS color names (e.g. "coral", "teal", "steelblue", "plum")
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#010203';
      ctx.fillStyle = lower.replace(/\s+/g, '');
      const firstPass = ctx.fillStyle;
      if (firstPass !== '#010203') {
        const hex = normalizeHex(firstPass);
        return { hex, name: toTitleCase(cleaned) };
      }
      ctx.fillStyle = '#040506';
      ctx.fillStyle = lower.replace(/\s+/g, '');
      if (ctx.fillStyle !== '#040506') {
        return { hex: normalizeHex(ctx.fillStyle), name: toTitleCase(cleaned) };
      }
    }
  }

  return null;
}
