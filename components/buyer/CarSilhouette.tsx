import { resolveCarColorTint } from '@/lib/car-color';

interface SilhouetteGeometry {
  body: string;
  windows: string;
  wheelLeftCx: number;
  wheelRightCx: number;
  wheelCy: number;
  wheelR: number;
}

const SILHOUETTES: Record<string, SilhouetteGeometry> = {
  hatchback: {
    body: 'M 28 84 L 28 70 Q 32 58 58 56 L 82 36 Q 94 31 124 31 L 158 32 Q 178 34 188 55 L 194 69 Q 196 81 186 84 Z',
    windows: 'M 86 40 L 122 38 L 122 55 L 68 55 Z M 128 38 L 156 39 Q 169 40 176 55 L 128 55 Z',
    wheelLeftCx: 62,
    wheelRightCx: 162,
    wheelCy: 84,
    wheelR: 15,
  },
  sedan: {
    body: 'M 20 84 L 22 69 Q 28 57 58 56 L 84 36 Q 98 31 132 31 Q 152 32 168 54 L 196 57 Q 204 61 204 74 Q 204 82 195 84 Z',
    windows: 'M 88 40 L 118 38 L 118 54 L 68 54 Z M 124 38 L 146 39 Q 156 42 162 54 L 124 54 Z',
    wheelLeftCx: 58,
    wheelRightCx: 168,
    wheelCy: 84,
    wheelR: 15,
  },
  suv: {
    body: 'M 22 83 L 24 62 Q 28 52 54 51 L 78 29 Q 88 25 130 25 L 178 26 Q 192 28 197 50 L 201 66 Q 202 80 192 83 Z',
    windows: 'M 82 33 L 116 32 L 116 50 L 64 50 Z M 122 32 L 154 32 L 154 50 L 122 50 Z M 160 32 L 180 33 Q 186 38 188 50 L 160 50 Z',
    wheelLeftCx: 58,
    wheelRightCx: 166,
    wheelCy: 84,
    wheelR: 17,
  },
  muv: {
    body: 'M 20 84 L 22 65 Q 28 52 52 49 L 76 28 Q 88 24 138 24 L 184 26 Q 197 29 201 53 L 203 70 Q 203 82 193 84 Z',
    windows: 'M 80 32 L 114 31 L 114 49 L 62 49 Z M 120 31 L 154 31 L 154 49 L 120 49 Z M 160 32 L 185 33 Q 191 39 193 49 L 160 49 Z',
    wheelLeftCx: 58,
    wheelRightCx: 168,
    wheelCy: 84,
    wheelR: 15,
  },
  coupe: {
    body: 'M 20 84 L 22 71 Q 30 58 64 57 L 94 38 Q 112 32 142 35 Q 164 40 182 57 L 200 61 Q 206 66 204 78 Q 202 84 192 84 Z',
    windows: 'M 98 42 Q 116 38 138 40 Q 154 44 166 56 L 78 56 Z',
    wheelLeftCx: 60,
    wheelRightCx: 168,
    wheelCy: 84,
    wheelR: 15,
  },
  pickup: {
    body: 'M 20 83 L 22 61 Q 27 52 54 51 L 76 29 Q 86 26 122 26 L 128 26 L 130 52 L 202 53 L 202 74 Q 202 82 192 83 Z',
    windows: 'M 80 33 L 119 32 L 121 51 L 64 51 Z',
    wheelLeftCx: 58,
    wheelRightCx: 168,
    wheelCy: 84,
    wheelR: 17,
  },
  other: {
    body: 'M 24 84 L 26 67 Q 32 56 58 55 L 82 35 Q 94 30 132 30 L 164 32 Q 182 35 192 55 L 198 70 Q 199 82 189 84 Z',
    windows: 'M 86 39 L 124 38 L 124 54 L 68 54 Z M 130 38 L 160 39 Q 172 41 179 54 L 130 54 Z',
    wheelLeftCx: 60,
    wheelRightCx: 164,
    wheelCy: 84,
    wheelR: 15,
  },
};

export function CarSilhouette({
  bodyType,
  color,
  showCaption = true,
}: {
  bodyType: string;
  color?: string | null;
  showCaption?: boolean;
}) {
  const key = bodyType.toLowerCase();
  const shape = SILHOUETTES[key] ?? SILHOUETTES.other;
  const fill = resolveCarColorTint(color);
  const isVeryLight = fill === '#F1F5F9' || fill === '#CBD5E1' || fill === '#D6C7A9';
  const strokeColor = isVeryLight ? '#64748B' : '#0F172A';

  return (
    <div className="aspect-[16/10] w-full bg-zinc-100/90 dark:bg-zinc-800/80 px-4 py-4 flex flex-col items-center justify-center border-b border-zinc-200/80 dark:border-zinc-800">
      <svg
        viewBox="0 0 224 108"
        role="img"
        aria-label={`${key} silhouette`}
        className="w-full max-w-[220px] h-24 sm:h-28 text-slate-300 dark:text-zinc-600"
      >
        <line
          x1="14"
          y1="99"
          x2="210"
          y2="99"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />

        <path
          d={shape.body}
          fill={fill}
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        <path
          d={shape.windows}
          fill="#E2E8F0"
          fillOpacity="0.88"
          stroke={strokeColor}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />

        <circle
          cx={shape.wheelLeftCx}
          cy={shape.wheelCy}
          r={shape.wheelR}
          fill="#18181B"
          stroke="#F8FAFC"
          strokeWidth="2"
        />
        <circle
          cx={shape.wheelLeftCx}
          cy={shape.wheelCy}
          r={Math.round(shape.wheelR * 0.45)}
          fill="#CBD5E1"
        />

        <circle
          cx={shape.wheelRightCx}
          cy={shape.wheelCy}
          r={shape.wheelR}
          fill="#18181B"
          stroke="#F8FAFC"
          strokeWidth="2"
        />
        <circle
          cx={shape.wheelRightCx}
          cy={shape.wheelCy}
          r={Math.round(shape.wheelR * 0.45)}
          fill="#CBD5E1"
        />
      </svg>

      {showCaption && (
        <span className="mt-1 text-[11px] text-zinc-700 dark:text-zinc-400 tracking-wide">
          Representative image
        </span>
      )}
    </div>
  );
}
