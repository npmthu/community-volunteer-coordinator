interface QRCodeDisplayProps {
  qrToken: string | null;
}

function buildPattern(token: string, size = 15): boolean[][] {
  let seed = 2166136261;
  for (let i = 0; i < token.length; i += 1) {
    seed ^= token.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }

  return Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (__, c) => {
      // Giữ 3 góc định vị QR chuẩn
      const inTopLeft = r < 4 && c < 4;
      const inTopRight = r < 4 && c >= size - 4;
      const inBottomLeft = r >= size - 4 && c < 4;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const isBorder =
          r === 0 ||
          r === 3 ||
          c === 0 ||
          c === 3 ||
          (inTopRight && (c === size - 4 || c === size - 1)) ||
          (inBottomLeft && (r === size - 4 || r === size - 1));
        const isCenter = (r === 1 || r === 2) && (c === 1 || c === 2 || c >= size - 3);
        const isBottomCenter = (r === size - 3 || r === size - 2) && (c === 1 || c === 2);
        return isBorder || isCenter || isBottomCenter;
      }

      seed ^= (r * 31 + c * 17 + token.length) >>> 0;
      seed = Math.imul(seed, 16777619);
      return ((seed >>> 24) & 1) === 1;
    }),
  );
}

export function QRCodeDisplay({ qrToken }: QRCodeDisplayProps) {
  if (!qrToken) return null;

  const matrix = buildPattern(qrToken);
  const size = matrix.length;

  return (
    <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-4">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="h-40 w-40 rounded-md bg-white p-1"
        role="img"
        aria-label="Shift QR Code"
      >
        {matrix.map((row, rIdx) =>
          row.map((filled, cIdx) =>
            filled ? (
              <rect key={`${rIdx}-${cIdx}`} x={cIdx} y={rIdx} width={1} height={1} fill="#1e293b" />
            ) : null,
          ),
        )}
      </svg>
      <div className="mt-2 max-w-full truncate rounded bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700">
        {qrToken}
      </div>
    </div>
  );
}
