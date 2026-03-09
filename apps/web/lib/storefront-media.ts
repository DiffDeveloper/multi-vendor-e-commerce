function hashValue(input: string) {
  let hash = 0;
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
}

const monochromePairs: Array<[string, string]> = [
  ["#0B0B0D", "#1A1A1F"],
  ["#101114", "#2A2C31"],
  ["#15161A", "#34363D"],
  ["#1B1C21", "#3F434C"],
  ["#111215", "#2F3138"],
];

export function createPlaceholderImage(label: string, seed = 0) {
  const paletteIndex = hashValue(`${label}-${seed}`) % monochromePairs.length;
  const palette = monochromePairs[paletteIndex] ??
    monochromePairs[0] ?? ["#0B0B0D", "#1A1A1F"];
  const [toneA, toneB] = palette;
  const safeLabel = label.replace(/[<&>]/g, "").slice(0, 28);

  const svg = `
  <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 900'>
    <defs>
      <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
        <stop offset='0%' stop-color='${toneA}' />
        <stop offset='100%' stop-color='${toneB}' />
      </linearGradient>
    </defs>
    <rect width='1200' height='900' fill='url(#g)' />
    <circle cx='1020' cy='180' r='190' fill='rgba(255,255,255,0.08)' />
    <circle cx='170' cy='740' r='250' fill='rgba(255,255,255,0.05)' />
    <rect x='88' y='690' width='510' height='130' rx='18' fill='rgba(255,255,255,0.08)' />
    <text x='122' y='770' fill='rgba(255,255,255,0.86)' font-size='56' font-family='Arial, sans-serif'>${safeLabel}</text>
  </svg>`;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function resolveGalleryImages(
  productId: string,
  title: string,
  imageUrls: string[],
  minimum = 3,
) {
  const real = imageUrls.filter(Boolean);
  if (real.length >= minimum) {
    return real;
  }

  const placeholders = Array.from(
    { length: minimum - real.length },
    (_, index) =>
      createPlaceholderImage(
        `${title} ${index + 1}`,
        hashValue(productId) + index,
      ),
  );

  return [...real, ...placeholders];
}
