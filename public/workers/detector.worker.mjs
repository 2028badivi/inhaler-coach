// Inhaler detector worker: YOLO-style ONNX model -> normalized boxes.
// Runs off the main thread so landmark tracking and UI drawing stay smooth.
import * as ort from "/ort/ort.wasm.bundle.min.mjs";

ort.env.wasm.wasmPaths = new URL("/ort/", self.location.origin).href;
ort.env.wasm.numThreads = 1;
ort.env.wasm.proxy = false;
ort.env.logLevel = "error";

let session = null;
let manifest = null;
let inputName = "images";
let outputName = "output0";
let canvas = null;
let ctx = null;

function post(message, transfer) {
  self.postMessage(message, transfer || []);
}

async function init(message) {
  const manifestUrl = new URL(message.manifestUrl, self.location.origin);
  post({ type: "status", status: "loading", message: "Loading inhaler detector", modelVersion: null });

  const response = await fetch(manifestUrl, { cache: "no-store" });
  if (!response.ok) throw new Error(`Model manifest returned HTTP ${response.status}`);
  const raw = await response.json();
  manifest = {
    inputSize: 640,
    classes: ["inhaler_body", "canister_top"],
    confidenceThreshold: 0.35,
    iouThreshold: 0.45,
    hasObjectness: false,
    modelVersion: "unknown",
    ...raw,
  };
  if (!manifest.modelFile) throw new Error("Manifest has no modelFile");

  const modelUrl = new URL(manifest.modelFile, manifestUrl).href;
  const options = {
    executionProviders: ["wasm"],
    graphOptimizationLevel: "all",
  };
  session = await ort.InferenceSession.create(modelUrl, options);
  inputName = session.inputNames[0] || "images";
  outputName = session.outputNames[0] || "output0";
  post({
    type: "status",
    status: "ready",
    message: `Detector ready (${manifest.modelVersion})`,
    modelVersion: manifest.modelVersion,
  });
}

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

function iou(a, b) {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.h, b.y + b.h);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const union = a.w * a.h + b.w * b.h - inter;
  return union > 0 ? inter / union : 0;
}

/**
 * Supports YOLOv8/11 output [1, 4+nc, N] and YOLOv5-style [1, N, 4+1+nc].
 * Coordinates are mapped from the letterboxed square back to the frame.
 */
function decodeYolo(tensor, layout) {
  const data = tensor.data;
  const dims = Array.from(tensor.dims || []);
  const classes = manifest.classes;
  const nc = classes.length;
  const hasObjectness = !!manifest.hasObjectness;
  const expected = 4 + (hasObjectness ? 1 : 0) + nc;
  if (dims.length !== 3) return [];

  let channels;
  let anchors;
  let channelsFirst;
  if (dims[1] === expected) {
    channels = dims[1];
    anchors = dims[2];
    channelsFirst = true;
  } else if (dims[2] === expected) {
    channels = dims[2];
    anchors = dims[1];
    channelsFirst = false;
  } else {
    // Unknown output layout (for example, a placeholder with no classes).
    return [];
  }
  if (!anchors || anchors < 1) return [];

  const at = channelsFirst
    ? (anchor, channel) => data[channel * anchors + anchor]
    : (anchor, channel) => data[anchor * channels + channel];

  const candidates = [];
  for (let a = 0; a < anchors; a += 1) {
    const objectness = hasObjectness ? at(a, 4) : 1;
    const offset = hasObjectness ? 5 : 4;
    let bestClass = -1;
    let bestScore = 0;
    for (let c = 0; c < nc; c += 1) {
      const score = at(a, offset + c) * objectness;
      if (score > bestScore) {
        bestScore = score;
        bestClass = c;
      }
    }
    if (bestClass < 0 || bestScore < manifest.confidenceThreshold) continue;

    const cx = at(a, 0);
    const cy = at(a, 1);
    const w = at(a, 2);
    const h = at(a, 3);
    if (!(w > 0) || !(h > 0)) continue;

    const x1 = clamp01((cx - w / 2 - layout.dx) / layout.dw);
    const y1 = clamp01((cy - h / 2 - layout.dy) / layout.dh);
    const x2 = clamp01((cx + w / 2 - layout.dx) / layout.dw);
    const y2 = clamp01((cy + h / 2 - layout.dy) / layout.dh);
    if (x2 - x1 <= 0 || y2 - y1 <= 0) continue;

    candidates.push({
      cls: bestClass,
      label: classes[bestClass],
      score: bestScore,
      x: x1,
      y: y1,
      w: x2 - x1,
      h: y2 - y1,
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  const kept = [];
  for (const candidate of candidates) {
    const overlaps = kept.some(
      (other) => other.cls === candidate.cls && iou(other, candidate) > manifest.iouThreshold,
    );
    if (!overlaps) kept.push(candidate);
    if (kept.length >= 12) break;
  }
  return kept.map(({ cls, label, score, x, y, w, h }) => ({ cls, label, score, x, y, w, h }));
}

async function detect(message) {
  const bitmap = message.bitmap;
  try {
    const inputSize = manifest.inputSize || 640;
    const bw = bitmap.width;
    const bh = bitmap.height;
    const scale = Math.min(inputSize / bw, inputSize / bh);
    const dw = Math.max(1, Math.round(bw * scale));
    const dh = Math.max(1, Math.round(bh * scale));
    const dx = Math.floor((inputSize - dw) / 2);
    const dy = Math.floor((inputSize - dh) / 2);

    if (!canvas || canvas.width !== inputSize || canvas.height !== inputSize) {
      canvas = new OffscreenCanvas(inputSize, inputSize);
      ctx = canvas.getContext("2d", { willReadFrequently: true });
    }
    ctx.fillStyle = "#727272";
    ctx.fillRect(0, 0, inputSize, inputSize);
    ctx.drawImage(bitmap, dx, dy, dw, dh);
    const pixels = ctx.getImageData(0, 0, inputSize, inputSize).data;
    bitmap.close();

    const area = inputSize * inputSize;
    const input = new Float32Array(3 * area);
    for (let i = 0; i < area; i += 1) {
      input[i] = pixels[i * 4] / 255;
      input[area + i] = pixels[i * 4 + 1] / 255;
      input[2 * area + i] = pixels[i * 4 + 2] / 255;
    }

    const tensor = new ort.Tensor("float32", input, [1, 3, inputSize, inputSize]);
    const outputs = await session.run({ [inputName]: tensor });
    const firstOutput = outputs[outputName] || outputs[Object.keys(outputs)[0]];
    const boxes = firstOutput ? decodeYolo(firstOutput, { dx, dy, dw, dh }) : [];
    post({ type: "result", id: message.id, t: message.t, boxes });
  } catch (error) {
    try {
      bitmap.close();
    } catch {
      // Bitmap may already be closed.
    }
    post({
      type: "detector-error",
      id: message.id,
      message: error instanceof Error ? error.message : "Detector inference failed",
    });
  }
}

self.onmessage = async (event) => {
  const message = event.data || {};
  if (message.type === "init") {
    try {
      await init(message);
    } catch (error) {
      post({
        type: "status",
        status: "error",
        message: error instanceof Error ? error.message : "Detector failed to load",
        modelVersion: null,
      });
    }
    return;
  }
  if (message.type === "detect") {
    if (!session) {
      try {
        message.bitmap?.close();
      } catch {
        // Ignore.
      }
      post({ type: "detector-error", id: message.id, message: "Detector is not ready" });
      return;
    }
    await detect(message);
  }
};
