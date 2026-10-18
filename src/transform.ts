export type LoadedImage = {
  file: File;
  url: string;
  image: HTMLImageElement;
  width: number;
  height: number;
};

export type TransformOptions = {
  cells: number;
  influence: number;
  onProgress?: (progress: number) => void;
};

export type MosaicResult = {
  canvas: HTMLCanvasElement;
  cells: number;
  sourcePixels: Uint8ClampedArray;
  /** source-cell index for each destination cell */
  mapping: Int32Array;
};

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_DECODED_PIXELS = 80_000_000;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function loadImageFile(file: File): Promise<LoadedImage> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Choose a JPG, PNG, or WebP image. Other formats are not supported yet.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("That image is larger than 20 MB. Choose a smaller file and try again.");
  }

  const url = URL.createObjectURL(file);
  const image = new Image();
  image.decoding = "async";
  image.src = url;

  try {
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error("The selected file did not contain a readable image.");
    }
    if (image.naturalWidth * image.naturalHeight > MAX_DECODED_PIXELS) {
      throw new Error("This image has too many pixels to process safely. Try a smaller image.");
    }
    return {
      file,
      url,
      image,
      width: image.naturalWidth,
      height: image.naturalHeight,
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    if (error instanceof Error && error.message !== "The selected file did not contain a readable image.") {
      throw new Error("The image could not be decoded. Try a JPG, PNG, or WebP file.");
    }
    throw error;
  }
}

function sampleSquare(image: HTMLImageElement, cells: number): Uint8ClampedArray {
  const canvas = document.createElement("canvas");
  canvas.width = cells;
  canvas.height = cells;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Your browser could not prepare this image for processing.");

  const side = Math.min(image.naturalWidth, image.naturalHeight);
  const sourceX = (image.naturalWidth - side) / 2;
  const sourceY = (image.naturalHeight - side) / 2;
  context.drawImage(image, sourceX, sourceY, side, side, 0, 0, cells, cells);
  return context.getImageData(0, 0, cells, cells).data;
}

function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

function yieldToBrowser(): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, 0));
}

/**
 * Reassigns the source image's sampled color cells across a square grid. Each source
 * cell is used once; the reference photo steers placement while the spatial term
 * preserves more of the original composition at lower influence settings.
 */
export async function createReferenceMosaic(
  source: HTMLImageElement,
  reference: HTMLImageElement,
  options: TransformOptions,
): Promise<MosaicResult> {
  const { cells, onProgress } = options;
  const influence = Math.max(0, Math.min(1, options.influence / 100));
  const sourcePixels = sampleSquare(source, cells);
  const referencePixels = sampleSquare(reference, cells);
  const count = cells * cells;
  const available = new Int32Array(count);
  const positionOf = new Int32Array(count);
  const mapping = new Int32Array(count);
  const resultPixels = new Uint8ClampedArray(count * 4);
  const random = createRandom(cells * 31_415 + Math.round(influence * 9_973));
  let remaining = count;

  for (let i = 0; i < count; i += 1) {
    available[i] = i;
    positionOf[i] = i;
  }

  for (let destination = 0; destination < count; destination += 1) {
    const targetOffset = destination * 4;
    const targetX = destination % cells;
    const targetY = Math.floor(destination / cells);
    const candidateCount = Math.min(64, remaining);
    let bestCell = available[remaining - 1];
    let bestPosition = remaining - 1;
    let bestScore = Number.POSITIVE_INFINITY;

    const scoreCandidate = (cell: number, position: number): void => {
      const sourceOffset = cell * 4;
      const red = sourcePixels[sourceOffset] - referencePixels[targetOffset];
      const green = sourcePixels[sourceOffset + 1] - referencePixels[targetOffset + 1];
      const blue = sourcePixels[sourceOffset + 2] - referencePixels[targetOffset + 2];
      const colorDistance = (red * red + green * green + blue * blue) / 195075;
      const sourceX = cell % cells;
      const sourceY = Math.floor(cell / cells);
      const deltaX = (sourceX - targetX) / Math.max(1, cells - 1);
      const deltaY = (sourceY - targetY) / Math.max(1, cells - 1);
      const spatialDistance = (deltaX * deltaX + deltaY * deltaY) / 2;
      const score = colorDistance * influence + spatialDistance * (1 - influence) * 0.72;
      if (score < bestScore) {
        bestScore = score;
        bestCell = cell;
        bestPosition = position;
      }
    };

    // Keep the unmodified source location in the candidate set when it remains free.
    const sameLocation = positionOf[destination];
    if (sameLocation < remaining && available[sameLocation] === destination) {
      scoreCandidate(destination, sameLocation);
    }
    for (let sample = 0; sample < candidateCount; sample += 1) {
      const position = Math.floor(random() * remaining);
      scoreCandidate(available[position], position);
    }

    const chosen = bestCell;
    const lastPosition = remaining - 1;
    const lastCell = available[lastPosition];
    available[bestPosition] = lastCell;
    positionOf[lastCell] = bestPosition;
    remaining -= 1;
    mapping[destination] = chosen;

    const sourceOffset = chosen * 4;
    const outputOffset = destination * 4;
    resultPixels[outputOffset] = sourcePixels[sourceOffset];
    resultPixels[outputOffset + 1] = sourcePixels[sourceOffset + 1];
    resultPixels[outputOffset + 2] = sourcePixels[sourceOffset + 2];
    resultPixels[outputOffset + 3] = 255;

    if (destination % cells === cells - 1) {
      const progress = Math.round(((destination + 1) / count) * 100);
      onProgress?.(progress);
      if (targetY % 4 === 3) await yieldToBrowser();
    }
  }

  const smallCanvas = document.createElement("canvas");
  smallCanvas.width = cells;
  smallCanvas.height = cells;
  const smallContext = smallCanvas.getContext("2d");
  if (!smallContext) throw new Error("Your browser could not draw the mosaic result.");
  smallContext.putImageData(new ImageData(resultPixels, cells, cells), 0, 0);

  const output = document.createElement("canvas");
  const exportSize = 960;
  output.width = exportSize;
  output.height = exportSize;
  const outputContext = output.getContext("2d");
  if (!outputContext) throw new Error("Your browser could not prepare the download.");
  outputContext.imageSmoothingEnabled = false;
  outputContext.drawImage(smallCanvas, 0, 0, exportSize, exportSize);
  onProgress?.(100);
  return { canvas: output, cells, sourcePixels, mapping };
}

/**
 * Animate unique source-color cells moving from their original grid positions to the
 * reference-matched positions. Returns a cancellation function for replay or reset.
 */
export function animateMosaicTransition(
  targetCanvas: HTMLCanvasElement,
  mosaic: MosaicResult,
  onComplete: () => void,
  duration = 1900,
): () => void {
  const size = mosaic.canvas.width;
  targetCanvas.width = size;
  targetCanvas.height = size;
  const context = targetCanvas.getContext("2d");
  if (!context) throw new Error("Your browser could not display the animated mosaic.");

  const drawFinal = (): void => {
    context.clearRect(0, 0, size, size);
    context.drawImage(mosaic.canvas, 0, 0);
  };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    drawFinal();
    onComplete();
    return () => undefined;
  }

  const { cells, mapping, sourcePixels } = mosaic;
  const count = cells * cells;
  const cellSize = size / cells;
  const delays = new Float32Array(count);
  const random = createRandom(cells * 83_117);
  for (let i = 0; i < count; i += 1) delays[i] = random() * 0.24;

  let frameId = 0;
  let startTime = 0;
  let cancelled = false;

  const drawFrame = (timestamp: number): void => {
    if (cancelled) return;
    if (startTime === 0) startTime = timestamp;
    const progress = Math.min(1, (timestamp - startTime) / duration);
    context.fillStyle = "#0c0e0c";
    context.fillRect(0, 0, size, size);

    for (let destination = 0; destination < count; destination += 1) {
      const sourceCell = mapping[destination];
      const sourceX = sourceCell % cells;
      const sourceY = Math.floor(sourceCell / cells);
      const targetX = destination % cells;
      const targetY = Math.floor(destination / cells);
      const delay = delays[destination];
      const tileProgress = Math.max(0, Math.min(1, (progress - delay) / (1 - delay)));
      const eased = tileProgress * tileProgress * (3 - 2 * tileProgress);
      const x = (sourceX + (targetX - sourceX) * eased) * cellSize;
      const y = (sourceY + (targetY - sourceY) * eased) * cellSize;
      const tileSize = cellSize * (0.88 + 0.12 * eased);
      const colorOffset = sourceCell * 4;
      context.globalAlpha = 0.74 + 0.26 * eased;
      context.fillStyle = `rgb(${sourcePixels[colorOffset]} ${sourcePixels[colorOffset + 1]} ${sourcePixels[colorOffset + 2]})`;
      context.fillRect(x + (cellSize - tileSize) / 2, y + (cellSize - tileSize) / 2, tileSize, tileSize);
    }
    context.globalAlpha = 1;

    if (progress < 1) {
      frameId = window.requestAnimationFrame(drawFrame);
    } else {
      drawFinal();
      onComplete();
    }
  };

  frameId = window.requestAnimationFrame(drawFrame);
  return () => {
    if (cancelled) return;
    cancelled = true;
    window.cancelAnimationFrame(frameId);
  };
}
