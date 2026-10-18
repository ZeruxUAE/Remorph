import "./style.css";
import {
  animateMosaicTransition,
  createReferenceMosaic,
  loadImageFile,
  type LoadedImage,
  type MosaicResult,
} from "./transform";

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) throw new Error("The app container is missing.");

root.innerHTML = `
  <div class="app-shell">
    <header class="topbar">
      <a class="brand" href="/" aria-label="Reference Mosaic home">
        <span class="brand-mark" aria-hidden="true">
          <i></i><i></i><i></i><i></i>
        </span>
        <span class="brand-name">reference<span>mosaic</span></span>
      </a>
      <div class="topbar-center"><span class="status-dot"></span> PRIVATE BY DESIGN <span class="topbar-divider">/</span> RUNS IN YOUR BROWSER</div>
      <button class="quiet-button" id="clear-button" type="button" aria-label="Clear both images and reset the workspace">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6h12M8 6V4h4v2m2 0-.7 10H6.7L6 6m2.5 2.5v5m3-5v5" /></svg>
        <span>Clear workspace</span>
      </button>
    </header>

    <main class="page-content">
      <section class="intro-row" aria-labelledby="page-title">
        <div class="intro-copy">
          <p class="eyebrow"><span>IMAGE STUDY</span><span class="eyebrow-separator">—</span><span>01 / REFERENCE-DRIVEN</span></p>
          <h1 id="page-title">Give an image <em>a new signal.</em></h1>
          <p class="intro-description">Recompose a photo around the colors and rhythm of a reference. The source stays yours; the reference sets the direction.</p>
        </div>
        <div class="intro-note">
          <span class="note-index">A NOTE ON THE RESULT</span>
          <p>Choose images with a similar subject scale and lighting for a stronger resemblance. Wide photos are center-cropped to a square.</p>
        </div>
      </section>

      <section class="workbench" aria-label="Reference Mosaic workspace">
        <aside class="control-rail">
          <div class="rail-heading">
            <div><span class="eyebrow">INPUTS</span><h2>Set the direction</h2></div>
            <span class="step-count">01 — 02</span>
          </div>

          <section class="upload-field" aria-labelledby="source-title">
            <div class="field-heading">
              <div class="field-title-wrap"><span class="step-number">01</span><h3 id="source-title">Source image</h3></div>
              <span class="field-hint">THE IMAGE TO TRANSFORM</span>
            </div>
            <div class="dropzone" id="source-zone" role="button" tabindex="0" aria-label="Choose or drop a source image">
              <input class="file-input" id="source-input" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose source image" />
              <div class="dropzone-empty" id="source-empty">
                <span class="upload-glyph" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14.5v3A2.5 2.5 0 0 0 7.5 20h9a2.5 2.5 0 0 0 2.5-2.5v-3" /></svg></span>
                <span class="drop-title">Drop a photo here</span>
                <span class="drop-subtitle">or <span class="text-link">browse files</span></span>
                <span class="format-note">JPG · PNG · WEBP / UP TO 20 MB</span>
              </div>
              <div class="dropzone-loaded" id="source-loaded" hidden>
                <img id="source-preview" alt="Source image preview" />
                <div class="loaded-copy"><span class="loaded-label">SOURCE READY</span><strong id="source-filename">Image</strong><span id="source-dimensions"></span><span class="replace-hint">Click to replace</span></div>
                <span class="replace-icon" aria-hidden="true">↗</span>
              </div>
            </div>
          </section>

          <section class="upload-field" aria-labelledby="reference-title">
            <div class="field-heading">
              <div class="field-title-wrap"><span class="step-number">02</span><h3 id="reference-title">Reference photo</h3></div>
              <span class="field-hint">THE LOOK TO MOVE TOWARD</span>
            </div>
            <div class="dropzone" id="reference-zone" role="button" tabindex="0" aria-label="Choose or drop a reference photo">
              <input class="file-input" id="reference-input" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose reference photo" />
              <div class="dropzone-empty" id="reference-empty">
                <span class="upload-glyph reference-glyph" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 18.5 9.2 13l3.2 3.2 3.1-3.1 4.5 5.4M5.5 5h13A1.5 1.5 0 0 1 20 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-11A1.5 1.5 0 0 1 5.5 5Zm3.4 5.4h.1" /></svg></span>
                <span class="drop-title">Drop a reference</span>
                <span class="drop-subtitle">or <span class="text-link">browse files</span></span>
                <span class="format-note">A FACE OR SUBJECT WORKS WELL</span>
              </div>
              <div class="dropzone-loaded" id="reference-loaded" hidden>
                <img id="reference-preview" alt="Reference photo preview" />
                <div class="loaded-copy"><span class="loaded-label">REFERENCE READY</span><strong id="reference-filename">Image</strong><span id="reference-dimensions"></span><span class="replace-hint">Click to replace</span></div>
                <span class="replace-icon" aria-hidden="true">↗</span>
              </div>
            </div>
          </section>

          <section class="tuning-panel" aria-labelledby="tuning-title">
            <div class="tuning-heading"><div><span class="eyebrow">TUNING</span><h3 id="tuning-title">Shape the match</h3></div><span class="tuning-symbol" aria-hidden="true">⌘</span></div>
            <label class="slider-control" for="influence-slider">
              <span class="slider-topline"><span>Reference influence</span><output id="influence-value" for="influence-slider">78%</output></span>
              <input id="influence-slider" type="range" min="0" max="100" value="78" step="1" />
              <span class="slider-endpoints"><span>PRESERVE SOURCE</span><span>FOLLOW REFERENCE</span></span>
            </label>
            <label class="slider-control detail-control" for="detail-slider">
              <span class="slider-topline"><span>Cell detail</span><output id="detail-value" for="detail-slider">64 × 64</output></span>
              <input id="detail-slider" type="range" min="24" max="104" value="64" step="8" />
              <span class="slider-endpoints"><span>BLOCKIER</span><span>FINER</span></span>
            </label>
            <p class="tuning-help">Higher influence follows the reference more closely. More cells reveal finer detail.</p>
          </section>

          <button class="generate-button" id="generate-button" type="button" disabled>
            <span class="button-label">Generate mosaic</span>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-4 4 4-4 4" /></svg>
          </button>
          <p class="run-note"><span class="mini-lock" aria-hidden="true">▣</span> Your photos never leave this device.</p>
        </aside>

        <section class="result-rail" aria-labelledby="result-title">
          <div class="result-header">
            <div class="result-heading">
              <span class="eyebrow">OUTPUT / 01</span>
              <h2 id="result-title">Mosaic preview</h2>
            </div>
            <div class="result-actions">
              <button class="compare-button" id="compare-button" type="button" disabled>
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 5.5h13v9h-13zM7 5.5v9m6-9v9" /></svg><span>View source</span>
              </button>
              <button class="replay-button" id="replay-button" type="button" aria-label="Replay tile movement animation" disabled>
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 9a5.5 5.5 0 1 1 1.6 4.4M4 4.5v4.8h4.8" /></svg><span>Replay</span>
              </button>
              <button class="download-button" id="download-button" type="button" disabled>
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3.5v8m0 0 3-3m-3 3-3-3M4.5 13v2.5h11V13" /></svg><span>Download PNG</span>
              </button>
            </div>
          </div>

          <div class="stage-window" id="stage-window">
            <div class="stage-grid" aria-hidden="true"></div>
            <div class="empty-result" id="empty-result">
              <div class="empty-art" aria-hidden="true">
                <div class="art-frame art-frame-back"><i></i><i></i><i></i><i></i></div>
                <div class="art-frame art-frame-front"><i></i><i></i><i></i><i></i></div>
                <span class="art-spark spark-one">✳</span><span class="art-spark spark-two">✳</span>
              </div>
              <p class="eyebrow" id="empty-kicker">YOUR CANVAS IS OPEN</p>
              <h3 id="empty-title">Two images. One new pattern.</h3>
              <p id="empty-copy">Add a source and a reference photo to begin shaping the mosaic.</p>
            </div>
            <canvas id="result-canvas" width="960" height="960" hidden aria-label="Generated reference mosaic"></canvas>
            <img id="source-comparison" alt="Original source image for comparison" hidden />
            <div class="progress-card" id="progress-card" hidden>
              <div class="progress-card-top"><span id="progress-label">Mapping the pixels</span><output id="progress-value">0%</output></div>
              <div class="progress-track" role="progressbar" aria-label="Mosaic processing progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span id="progress-fill"></span></div>
              <p>Matching source colors to the reference palette…</p>
            </div>
            <span class="stage-corner stage-corner-left" aria-hidden="true">RM—01</span>
            <span class="stage-corner stage-corner-right" aria-hidden="true">SQUARE / 1:1</span>
          </div>
          <div class="result-caption">
            <span class="caption-indicator" id="caption-indicator"></span>
            <p id="result-caption">Add both photos to open the preview.</p>
            <span class="caption-meta" id="result-meta">LOCAL WORKSPACE</span>
          </div>
        </section>
      </section>

      <footer class="page-footer">
        <span><span class="footer-mark">RM</span> REFERENCE MOSAIC <span class="footer-slash">/</span> PHOTO STUDY 01</span>
        <span>MADE FOR PLAYING WITH PICTURES</span>
      </footer>
    </main>
    <div class="toast" id="toast" role="status" aria-live="polite"></div>
  </div>
`;

const byId = <T extends HTMLElement>(id: string): T => {
  const element = root.querySelector<T>(`#${id}`);
  if (!element) throw new Error(`Missing interface element: ${id}`);
  return element;
};

const sourceInput = byId<HTMLInputElement>("source-input");
const referenceInput = byId<HTMLInputElement>("reference-input");
const sourceZone = byId<HTMLDivElement>("source-zone");
const referenceZone = byId<HTMLDivElement>("reference-zone");
const generateButton = byId<HTMLButtonElement>("generate-button");
const downloadButton = byId<HTMLButtonElement>("download-button");
const compareButton = byId<HTMLButtonElement>("compare-button");
const replayButton = byId<HTMLButtonElement>("replay-button");
const influenceSlider = byId<HTMLInputElement>("influence-slider");
const detailSlider = byId<HTMLInputElement>("detail-slider");
const resultCanvas = byId<HTMLCanvasElement>("result-canvas");
const sourceComparison = byId<HTMLImageElement>("source-comparison");
const stageWindow = byId<HTMLDivElement>("stage-window");
const emptyResult = byId<HTMLDivElement>("empty-result");
const progressCard = byId<HTMLDivElement>("progress-card");
const progressFill = byId<HTMLSpanElement>("progress-fill");
const progressValue = byId<HTMLOutputElement>("progress-value");
const progressTrack = byId<HTMLDivElement>("progress-card").querySelector<HTMLDivElement>("[role='progressbar']");
const toast = byId<HTMLDivElement>("toast");
const resultStatus = byId<HTMLParagraphElement>("result-caption");
const resultMeta = byId<HTMLSpanElement>("result-meta");
const captionIndicator = byId<HTMLSpanElement>("caption-indicator");
const emptyKicker = byId<HTMLParagraphElement>("empty-kicker");
const emptyTitle = byId<HTMLHeadingElement>("empty-title");
const emptyCopy = byId<HTMLParagraphElement>("empty-copy");
const generateLabel = generateButton.querySelector<HTMLSpanElement>(".button-label");
const compareLabel = compareButton.querySelector<HTMLSpanElement>("span");

let sourceImage: LoadedImage | null = null;
let referenceImage: LoadedImage | null = null;
let hasResult = false;
let hasGeneratedBefore = false;
let showingSource = false;
let finalMosaic: MosaicResult | null = null;
let cancelMosaicAnimation: (() => void) | null = null;
let processing = false;
let toastTimeout = 0;

function showToast(message: string, isError = false): void {
  window.clearTimeout(toastTimeout);
  toast.textContent = message;
  toast.classList.toggle("toast-error", isError);
  toast.classList.add("toast-visible");
  toastTimeout = window.setTimeout(() => toast.classList.remove("toast-visible"), 4200);
}

function setImageCard(kind: "source" | "reference", image: LoadedImage): void {
  const zone = kind === "source" ? sourceZone : referenceZone;
  const empty = byId<HTMLDivElement>(`${kind}-empty`);
  const loaded = byId<HTMLDivElement>(`${kind}-loaded`);
  const preview = byId<HTMLImageElement>(`${kind}-preview`);
  const filename = byId<HTMLElement>(`${kind}-filename`);
  const dimensions = byId<HTMLElement>(`${kind}-dimensions`);
  preview.src = image.url;
  filename.textContent = image.file.name;
  dimensions.textContent = `${image.width.toLocaleString()} × ${image.height.toLocaleString()} px`;
  empty.hidden = true;
  loaded.hidden = false;
  zone.classList.add("is-loaded");
}

function setImageCardEmpty(kind: "source" | "reference"): void {
  const zone = kind === "source" ? sourceZone : referenceZone;
  byId<HTMLDivElement>(`${kind}-empty`).hidden = false;
  byId<HTMLDivElement>(`${kind}-loaded`).hidden = true;
  byId<HTMLImageElement>(`${kind}-preview`).removeAttribute("src");
  byId<HTMLElement>(`${kind}-filename`).textContent = "Image";
  byId<HTMLElement>(`${kind}-dimensions`).textContent = "";
  zone.classList.remove("is-loaded", "is-dragging", "is-loading");
}

function updateEmptyState(): void {
  if (sourceImage && referenceImage) {
    emptyKicker.textContent = "READY WHEN YOU ARE";
    emptyTitle.textContent = "Two images. One new pattern.";
    emptyCopy.textContent = "Tune the match, then generate your reference-driven mosaic.";
    resultStatus.textContent = "Both images are ready. Generate a mosaic to preview the result.";
    resultMeta.textContent = "LOCAL WORKSPACE";
    captionIndicator.classList.remove("is-live");
  } else if (sourceImage || referenceImage) {
    emptyKicker.textContent = "ONE IMAGE IN";
    emptyTitle.textContent = "Add the other point of view.";
    emptyCopy.textContent = sourceImage
      ? "Your source is ready. Add a reference photo to set the target look."
      : "Your reference is ready. Add a source photo to transform.";
    resultStatus.textContent = "One more photo is needed before you can generate.";
    resultMeta.textContent = "LOCAL WORKSPACE";
    captionIndicator.classList.remove("is-live");
  } else {
    emptyKicker.textContent = "YOUR CANVAS IS OPEN";
    emptyTitle.textContent = "Two images. One new pattern.";
    emptyCopy.textContent = "Add a source and a reference photo to begin shaping the mosaic.";
    resultStatus.textContent = "Add both photos to open the preview.";
    resultMeta.textContent = "LOCAL WORKSPACE";
    captionIndicator.classList.remove("is-live");
  }
}

function updateGenerateButton(): void {
  generateButton.disabled = !sourceImage || !referenceImage || processing;
  sourceInput.disabled = processing;
  referenceInput.disabled = processing;
  influenceSlider.disabled = processing;
  detailSlider.disabled = processing;
  byId<HTMLButtonElement>("clear-button").disabled = processing;
  sourceZone.classList.toggle("is-busy", processing);
  referenceZone.classList.toggle("is-busy", processing);
  sourceZone.setAttribute("aria-disabled", String(processing));
  referenceZone.setAttribute("aria-disabled", String(processing));
  if (generateLabel) {
    generateLabel.textContent = processing
      ? "Generating mosaic…"
      : hasGeneratedBefore
        ? "Generate again"
        : "Generate mosaic";
  }
}

function stopMosaicAnimation(showFinalFrame: boolean): void {
  cancelMosaicAnimation?.();
  cancelMosaicAnimation = null;
  stageWindow.removeAttribute("aria-busy");
  if (!showFinalFrame || !finalMosaic) return;
  const context = resultCanvas.getContext("2d");
  if (!context) return;
  resultCanvas.width = finalMosaic.canvas.width;
  resultCanvas.height = finalMosaic.canvas.height;
  context.imageSmoothingEnabled = false;
  context.drawImage(finalMosaic.canvas, 0, 0);
}

function playMosaicAnimation(): void {
  if (!finalMosaic || !hasResult) return;
  stopMosaicAnimation(false);
  showingSource = false;
  resultCanvas.hidden = false;
  sourceComparison.hidden = true;
  if (compareLabel) compareLabel.textContent = "View source";
  stageWindow.setAttribute("aria-busy", "true");
  const mosaic = finalMosaic;
  resultStatus.textContent = "Source tiles are moving into the reference pattern.";
  const cancel = animateMosaicTransition(resultCanvas, mosaic, () => {
    cancelMosaicAnimation = null;
    stageWindow.removeAttribute("aria-busy");
    resultStatus.textContent = `${mosaic.cells} × ${mosaic.cells} cells · ${mosaic.cells ** 2} source tiles remapped.`;
  });
  cancelMosaicAnimation = stageWindow.getAttribute("aria-busy") === "true" ? cancel : null;
}

function invalidateResult(): void {
  hasResult = false;
  showingSource = false;
  resultCanvas.hidden = true;
  sourceComparison.hidden = true;
  stopMosaicAnimation(false);
  finalMosaic = null;
  compareButton.disabled = true;
  replayButton.disabled = true;
  downloadButton.disabled = true;
  progressCard.hidden = true;
  emptyResult.hidden = false;
  updateEmptyState();
  updateGenerateButton();
}

function formatResultReady(): void {
  hasResult = true;
  hasGeneratedBefore = true;
  showingSource = false;
  emptyResult.hidden = true;
  sourceComparison.hidden = true;
  resultCanvas.hidden = false;
  compareButton.disabled = false;
  replayButton.disabled = false;
  downloadButton.disabled = false;
  compareLabel && (compareLabel.textContent = "View source");
  resultStatus.textContent = `${Number(detailSlider.value)} × ${Number(detailSlider.value)} cells · ${Number(detailSlider.value) ** 2} source tiles remapped.`;
  resultMeta.textContent = "PNG READY";
  captionIndicator.classList.add("is-live");
  updateGenerateButton();
}

async function acceptFile(kind: "source" | "reference", file: File | undefined): Promise<void> {
  if (!file) return;
  const zone = kind === "source" ? sourceZone : referenceZone;
  zone.classList.add("is-loading");
  try {
    const loaded = await loadImageFile(file);
    const previous = kind === "source" ? sourceImage : referenceImage;
    if (previous) URL.revokeObjectURL(previous.url);
    if (kind === "source") sourceImage = loaded;
    else referenceImage = loaded;
    setImageCard(kind, loaded);
    invalidateResult();
    showToast(kind === "source" ? "Source image ready." : "Reference photo ready.");
  } catch (error) {
    zone.classList.remove("is-loading");
    showToast(error instanceof Error ? error.message : "The image could not be opened. Try another file.", true);
  } finally {
    zone.classList.remove("is-loading");
    if (kind === "source") sourceInput.value = "";
    else referenceInput.value = "";
  }
}

function bindDropzone(kind: "source" | "reference"): void {
  const zone = kind === "source" ? sourceZone : referenceZone;
  const input = kind === "source" ? sourceInput : referenceInput;
  input.addEventListener("change", () => void acceptFile(kind, input.files?.[0]));
  zone.addEventListener("click", () => {
    if (!processing) input.click();
  });
  zone.addEventListener("keydown", (event) => {
    if (processing) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      input.click();
    }
  });
  zone.addEventListener("dragover", (event) => {
    if (processing) return;
    event.preventDefault();
    zone.classList.add("is-dragging");
  });
  zone.addEventListener("dragleave", (event) => {
    if (!zone.contains(event.relatedTarget as Node | null)) zone.classList.remove("is-dragging");
  });
  zone.addEventListener("drop", (event) => {
    if (processing) return;
    event.preventDefault();
    zone.classList.remove("is-dragging");
    void acceptFile(kind, event.dataTransfer?.files[0]);
  });
}

bindDropzone("source");
bindDropzone("reference");

byId<HTMLOutputElement>("influence-value").textContent = `${influenceSlider.value}%`;
byId<HTMLOutputElement>("detail-value").textContent = `${detailSlider.value} × ${detailSlider.value}`;
influenceSlider.addEventListener("input", () => {
  byId<HTMLOutputElement>("influence-value").textContent = `${influenceSlider.value}%`;
  if (hasResult) invalidateResult();
});
detailSlider.addEventListener("input", () => {
  byId<HTMLOutputElement>("detail-value").textContent = `${detailSlider.value} × ${detailSlider.value}`;
  if (hasResult) invalidateResult();
});

generateButton.addEventListener("click", async () => {
  if (!sourceImage || !referenceImage || processing) return;
  stopMosaicAnimation(false);
  finalMosaic = null;
  processing = true;
  hasResult = false;
  emptyResult.hidden = true;
  resultCanvas.hidden = true;
  sourceComparison.hidden = true;
  compareButton.disabled = true;
  replayButton.disabled = true;
  downloadButton.disabled = true;
  progressCard.hidden = false;
  resultMeta.textContent = "PROCESSING";
  resultStatus.textContent = "Finding a color path between the source and reference.";
  captionIndicator.classList.add("is-live");
  if (progressTrack) progressTrack.setAttribute("aria-valuenow", "0");
  progressFill.style.width = "0%";
  progressValue.textContent = "0%";
  updateGenerateButton();

  try {
    const generated = await createReferenceMosaic(sourceImage.image, referenceImage.image, {
      cells: Number(detailSlider.value),
      influence: Number(influenceSlider.value),
      onProgress: (progress) => {
        progressFill.style.width = `${progress}%`;
        progressValue.textContent = `${progress}%`;
        if (progressTrack) progressTrack.setAttribute("aria-valuenow", String(progress));
      },
    });
    finalMosaic = generated;
    progressCard.hidden = true;
    formatResultReady();
    playMosaicAnimation();
    showToast("Mosaic ready. Download it or keep tuning.");
  } catch (error) {
    progressCard.hidden = true;
    stopMosaicAnimation(false);
    finalMosaic = null;
    emptyResult.hidden = false;
    resultMeta.textContent = "LOCAL WORKSPACE";
    captionIndicator.classList.remove("is-live");
    showToast(error instanceof Error ? error.message : "The mosaic could not be generated. Try a lower cell detail setting.", true);
    updateEmptyState();
  } finally {
    processing = false;
    updateGenerateButton();
  }
});

replayButton.addEventListener("click", playMosaicAnimation);

compareButton.addEventListener("click", () => {
  if (!hasResult || !sourceImage) return;
  stopMosaicAnimation(true);
  showingSource = !showingSource;
  sourceComparison.src = sourceImage.url;
  sourceComparison.hidden = !showingSource;
  resultCanvas.hidden = showingSource;
  if (compareLabel) compareLabel.textContent = showingSource ? "View result" : "View source";
  resultStatus.textContent = showingSource
    ? "Original source photo · click View result to switch back."
    : `${Number(detailSlider.value)} × ${Number(detailSlider.value)} cells · ${Number(detailSlider.value) ** 2} source tiles remapped.`;
});

downloadButton.addEventListener("click", () => {
  if (!hasResult || !finalMosaic) return;
  finalMosaic.canvas.toBlob((blob) => {
    if (!blob) {
      showToast("Your browser could not prepare the PNG. Try generating the mosaic again.", true);
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "reference-mosaic.png";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("PNG download started.");
  }, "image/png");
});

byId<HTMLButtonElement>("clear-button").addEventListener("click", () => {
  if (sourceImage) URL.revokeObjectURL(sourceImage.url);
  if (referenceImage) URL.revokeObjectURL(referenceImage.url);
  sourceImage = null;
  referenceImage = null;
  hasGeneratedBefore = false;
  sourceInput.value = "";
  referenceInput.value = "";
  setImageCardEmpty("source");
  setImageCardEmpty("reference");
  invalidateResult();
  showToast("Workspace cleared. Your photos are no longer in use.");
});

window.addEventListener("beforeunload", () => {
  if (sourceImage) URL.revokeObjectURL(sourceImage.url);
  if (referenceImage) URL.revokeObjectURL(referenceImage.url);
});
