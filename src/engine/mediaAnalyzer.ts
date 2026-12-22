/**
 * On-device real image & video pixel/metadata analyzer.
 * Uses browser Canvas and HTMLVideoElement directly — zero cloud calls, zero fabricated objects.
 */

export interface DominantColor {
  hex: string;
  name: string;
  percent: number;
}

export interface MediaAnalysisResult {
  summaryMarkdown: string;
  width: number;
  height: number;
  dominantColors: DominantColor[];
  brightness: number; // 0..100
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function nameColor(r: number, g: number, b: number): string {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lum = (max + min) / 2;
  const delta = max - min;

  if (lum < 38) return 'Near Black';
  if (lum > 224) return 'Near White';
  if (delta < 22) return lum < 120 ? 'Dark Gray' : 'Light Gray';

  let hue = 0;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  hue = Math.round(hue * 60);
  if (hue < 0) hue += 360;

  if (hue < 18 || hue >= 342) return 'Red';
  if (hue < 45) return 'Orange';
  if (hue < 70) return 'Yellow';
  if (hue < 160) return 'Green';
  if (hue < 195) return 'Cyan';
  if (hue < 255) return 'Blue';
  if (hue < 295) return 'Purple';
  return 'Magenta';
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function simplifyAspect(width: number, height: number): string {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  if (!width || !height) return 'unknown';
  const d = gcd(width, height);
  const aw = Math.round(width / d);
  const ah = Math.round(height / d);
  if (aw > 32 || ah > 32) {
    return `${(width / height).toFixed(2)}:1`;
  }
  return `${aw}:${ah}`;
}

function analyzeCanvasPixels(ctx: CanvasRenderingContext2D, sampleW: number, sampleH: number): {
  dominantColors: DominantColor[];
  brightness: number;
  contrast: number;
} {
  const data = ctx.getImageData(0, 0, sampleW, sampleH).data;
  const buckets = new Map<string, { count: number; rSum: number; gSum: number; bSum: number }>();
  let totalPixels = 0;
  let lumSum = 0;
  let lumSqSum = 0;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 128) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    lumSum += lum;
    lumSqSum += lum * lum;
    totalPixels++;

    // Quantize into 24-level RGB buckets for fast, accurate clustering
    const br = Math.round(r / 32) * 32;
    const bg = Math.round(g / 32) * 32;
    const bb = Math.round(b / 32) * 32;
    const key = `${br},${bg},${bb}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.count++;
      existing.rSum += r;
      existing.gSum += g;
      existing.bSum += b;
    } else {
      buckets.set(key, { count: 1, rSum: r, gSum: g, bSum: b });
    }
  }

  if (totalPixels === 0) {
    return { dominantColors: [], brightness: 0, contrast: 0 };
  }

  const avgLum = lumSum / totalPixels;
  const variance = Math.max(0, lumSqSum / totalPixels - avgLum * avgLum);
  const contrast = Math.round((Math.sqrt(variance) / 128) * 100);
  const brightness = Math.round((avgLum / 255) * 100);

  const sorted = Array.from(buckets.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map((b) => {
      const r = b.rSum / b.count;
      const g = b.gSum / b.count;
      const bl = b.bSum / b.count;
      return {
        hex: rgbToHex(r, g, bl),
        name: nameColor(r, g, bl),
        percent: Math.round((b.count / totalPixels) * 100),
      };
    });

  return { dominantColors: sorted, brightness, contrast };
}

export function analyzeImageLocally(dataUrl: string, fileName: string, fileSize: number, mimeType: string): Promise<MediaAnalysisResult> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth;
      const height = img.naturalHeight;
      const sampleSize = 96;
      const ratio = width && height ? width / height : 1;
      const sw = ratio >= 1 ? sampleSize : Math.max(16, Math.round(sampleSize * ratio));
      const sh = ratio >= 1 ? Math.max(16, Math.round(sampleSize / ratio)) : sampleSize;

      const canvas = document.createElement('canvas');
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, sw, sh);
      const { dominantColors, brightness, contrast } = analyzeCanvasPixels(ctx, sw, sh);

      const toneLabel = brightness < 35 ? 'dark / low-key' : brightness > 70 ? 'bright / high-key' : 'balanced mid-tone';
      const orientation = width > height ? 'landscape' : height > width ? 'portrait' : 'square';
      const colorLines = dominantColors.map((c) => `- **${c.name}** (\`${c.hex}\`) — ~${c.percent}%`).join('\n');

      const summaryMarkdown =
        `**Local Image Analysis — ${fileName}**\n\n` +
        `- **Dimensions:** ${width} × ${height} px (${orientation}, ${simplifyAspect(width, height)})\n` +
        `- **Format & size:** ${mimeType || 'image'} · ${formatBytes(fileSize)}\n` +
        `- **Lighting & contrast:** ${brightness}% brightness (${toneLabel}) · ${contrast}% contrast index\n\n` +
        `**Dominant color palette:**\n${colorLines || '- No opaque pixels detected.'}\n\n` +
        `*Analyzed 100% locally in your browser by Mahigo Spark 1 (no image data left your device).*`;

      resolve({ summaryMarkdown, width, height, dominantColors, brightness });
    };
    img.onerror = () => reject(new Error('Could not decode image file.'));
    img.src = dataUrl;
  });
}

export function analyzeVideoLocally(dataUrl: string, fileName: string, fileSize: number, mimeType: string): Promise<MediaAnalysisResult> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';

    const cleanup = () => {
      video.removeAttribute('src');
      video.load();
    };

    const buildFallbackSummary = (width: number, height: number, duration: number, dominantColors: DominantColor[], brightness: number) => {
      const mins = Math.floor(duration / 60);
      const secs = Math.floor(duration % 60);
      const durationLabel = `${mins}:${String(secs).padStart(2, '0')} (${duration.toFixed(1)}s)`;
      const colorText =
        dominantColors.length > 0
          ? `\n\n**Sampled frame palette:**\n${dominantColors.map((c) => `- **${c.name}** (\`${c.hex}\`) — ~${c.percent}%`).join('\n')}`
          : '';
      return (
        `**Local Video Analysis — ${fileName}**\n\n` +
        `- **Duration:** ${durationLabel}\n` +
        `- **Resolution:** ${width} × ${height} px (${simplifyAspect(width, height)})\n` +
        `- **Format & size:** ${mimeType || 'video'} · ${formatBytes(fileSize)}\n` +
        (brightness > 0 ? `- **Sampled frame brightness:** ${brightness}%\n` : '') +
        colorText +
        `\n\n*Analyzed 100% locally in your browser by Mahigo Spark 1 (no video data left your device).*`
      );
    };

    video.onloadedmetadata = () => {
      const width = video.videoWidth;
      const height = video.videoHeight;
      const duration = Number.isFinite(video.duration) ? video.duration : 0;

      const trySample = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 80;
          canvas.height = Math.max(24, Math.round(80 * (height / Math.max(1, width))));
          const ctx = canvas.getContext('2d');
          if (ctx && width > 0 && height > 0) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const { dominantColors, brightness } = analyzeCanvasPixels(ctx, canvas.width, canvas.height);
            cleanup();
            resolve({
              summaryMarkdown: buildFallbackSummary(width, height, duration, dominantColors, brightness),
              width,
              height,
              dominantColors,
              brightness,
            });
            return;
          }
        } catch {
          // frame sampling failed, return real metadata
        }
        cleanup();
        resolve({
          summaryMarkdown: buildFallbackSummary(width, height, duration, [], 0),
          width,
          height,
          dominantColors: [],
          brightness: 0,
        });
      };

      video.onseeked = trySample;
      video.onerror = trySample;
      try {
        video.currentTime = Math.min(0.5, duration / 2 || 0);
      } catch {
        trySample();
      }
    };

    video.onerror = () => {
      cleanup();
      reject(new Error('Could not decode video metadata.'));
    };

    video.src = dataUrl;
  });
}
