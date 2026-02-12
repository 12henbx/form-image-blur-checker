/**
 * Blur Detection Utility
 * Uses Laplacian variance on an off-screen canvas to detect blurry images.
 * A lower variance score means the image is more blurry.
 */

export interface BlurResult {
  isBlurry: boolean;
  score: number;
}

const BLUR_THRESHOLD = 100;
const MAX_DIMENSION = 500; // Resize for performance

/**
 * Loads a File as an HTMLImageElement.
 */
function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    const url = URL.createObjectURL(file);
    img.src = url;
  });
}

/**
 * Converts image data to grayscale pixel array.
 */
function toGrayscale(data: Uint8ClampedArray): Float64Array {
  const gray = new Float64Array(data.length / 4);
  for (let i = 0; i < gray.length; i++) {
    const offset = i * 4;
    // Luminance formula
    gray[i] = 0.299 * data[offset] + 0.587 * data[offset + 1] + 0.114 * data[offset + 2];
  }
  return gray;
}

/**
 * Applies a 3×3 Laplacian kernel and computes variance.
 * Laplacian kernel:
 *   0  1  0
 *   1 -4  1
 *   0  1  0
 */
function laplacianVariance(gray: Float64Array, width: number, height: number): number {
  const laplacian: number[] = [];

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const val =
        gray[idx - width] +      // top
        gray[idx - 1] +           // left
        -4 * gray[idx] +          // center
        gray[idx + 1] +           // right
        gray[idx + width];        // bottom
      laplacian.push(val);
    }
  }

  // Compute variance
  const n = laplacian.length;
  if (n === 0) return 0;

  const mean = laplacian.reduce((sum, v) => sum + v, 0) / n;
  const variance = laplacian.reduce((sum, v) => sum + (v - mean) ** 2, 0) / n;

  return variance;
}

/**
 * Detects whether an image file is blurry.
 * Returns { isBlurry, score } where score is the Laplacian variance.
 * Higher score = sharper image.
 */
export async function detectBlur(file: File): Promise<BlurResult> {
  const img = await loadImage(file);

  // Scale down for performance
  let { width, height } = img;
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const scale = MAX_DIMENSION / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, width, height);

  const imageData = ctx.getImageData(0, 0, width, height);
  const gray = toGrayscale(imageData.data);
  const score = laplacianVariance(gray, width, height);

  return {
    isBlurry: score < BLUR_THRESHOLD,
    score: Math.round(score * 100) / 100,
  };
}
