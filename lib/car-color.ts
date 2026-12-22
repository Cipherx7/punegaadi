/**
 * Maps common Indian automotive colour names to neutral/realistic paint hex tints
 * for the generic body-type silhouettes on /cars.
 */
const COLOR_TINT_RULES: readonly [RegExp, string][] = [
  [/white|pearl|ivory|frost|glacier|polar/i, '#F1F5F9'],
  [/silver|platinum|chrome|moonlight/i, '#CBD5E1'],
  [/grey|gray|graphite|granite|steel|titanium|magma|daytona|metallic/i, '#64748B'],
  [/black|ebony|obsidian|oberon|midnight|dark|phantom/i, '#1E293B'],
  [/red|crimson|cherry|ruby|flame|scarlet|radiant|fire/i, '#B91C1C'],
  [/maroon|burgundy|wine/i, '#7F1D1D'],
  [/blue|navy|azure|cobalt|nexa|sapphire|ocean|cyan/i, '#1D4ED8'],
  [/green|emerald|olive|forest|jade|sage/i, '#15803D'],
  [/brown|bronze|copper|coffee|espresso|mahogany/i, '#78350F'],
  [/beige|champagne|sand|khaki|tan/i, '#D6C7A9'],
  [/gold|amber/i, '#B45309'],
  [/orange|tangerine|sunset/i, '#C2410C'],
  [/yellow|mustard|sunburst/i, '#CA8A04'],
];

export const DEFAULT_SILHOUETTE_TINT = '#94A3B8';

export function resolveCarColorTint(color: string | null | undefined): string {
  if (!color?.trim()) return DEFAULT_SILHOUETTE_TINT;
  for (const [pattern, hex] of COLOR_TINT_RULES) {
    if (pattern.test(color)) {
      return hex;
    }
  }
  return DEFAULT_SILHOUETTE_TINT;
}
