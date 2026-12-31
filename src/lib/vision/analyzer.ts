import type {
  FaceLandmarker,
  FilesetResolver as FilesetResolverType,
  HandLandmarker,
  NormalizedLandmark,
  PoseLandmarker,
  WasmFileset,
} from "@mediapipe/tasks-vision";
import type { Box, DeviceObservation, DetectorBox, FaceInfo, Point, VisionFrame } from "../types";
import { DetectorClient, type DetectorInfo } from "./detector";

type Delegate = "GPU" | "CPU";

const WASM_PATH = "/wasm/mediapipe";
const MODELS = {
  pose: "/models/mediapipe/pose_landmarker_lite.task",
  face: "/models/mediapipe/face_landmarker.task",
  hand: "/models/mediapipe/hand_landmarker.task",
};

function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function mid(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function average(points: Point[]): Point {
  const sum = points.reduce(
    (acc, point) => ({ x: acc.x + point.x, y: acc.y + point.y }),
    { x: 0, y: 0 },
  );
  return { x: sum.x / points.length, y: sum.y / points.length };
}

function deviationFromUpright(dx: number, dy: number): number {
  // Image y grows downward. A vector pointing up has dy < 0.
  return (Math.atan2(Math.abs(dx), -dy) * 180) / Math.PI;
}

function pickBox(boxes: DetectorBox[] | null, label: DetectorBox["label"]): DetectorBox | null {
  if (!boxes || boxes.length === 0) return null;
  let best: DetectorBox | null = null;
  for (const box of boxes) {
    if (box.label !== label) continue;
    if (!best || box.score > best.score) best = box;
  }
  return best;
}

function toBox(box: DetectorBox): Box {
  return { x: box.x, y: box.y, w: box.w, h: box.h };
}

function handFallbackDevice(
  hands: Point[][],
  handednessScores: number[],
  face: FaceInfo | null,
): DeviceObservation | null {
  if (hands.length === 0) return null;

  let bestIndex = 0;
  let bestScore = -Infinity;
  hands.forEach((landmarks, index) => {
    if (landmarks.length < 21) return;
    const wrist = landmarks[0];
    const indexTip = landmarks[8];
    let score = handednessScores[index] ?? 0.5;
    if (face) {
      // Prefer the hand that is holding the inhaler near the mouth.
      score -= Math.hypot(indexTip.x - face.mouth.x, indexTip.y - face.mouth.y) * 1.6;
    }
    if (!face) score -= Math.abs(wrist.x - 0.5) * 0.4;
    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  });

  const lm = hands[bestIndex];
  if (!lm || lm.length < 21) return null;

  const wrist = lm[0];
  const middleMcp = lm[9];
  const palmWidth = Math.max(dist(lm[5], lm[17]), 0.035);
  const mcpCenter = average([lm[5], lm[9], lm[13], lm[17]]);
  const width = 1.3 * palmWidth;
  const height = 1.95 * palmWidth;
  const centerX = wrist.x * 0.45 + mcpCenter.x * 0.55;
  const top = Math.min(wrist.y - 0.95 * palmWidth, mcpCenter.y - 1.35 * palmWidth);

  return {
    body: { x: centerX - width / 2, y: top, w: width, h: height },
    source: "landmarks",
    deviationDeg: deviationFromUpright(middleMcp.x - wrist.x, middleMcp.y - wrist.y),
    canisterHidden: true,
  };
}

function handHidesCanisterTop(hands: Point[][], body: Box): boolean {
  const left = body.x - body.w * 0.25;
  const right = body.x + body.w * 1.25;
  const top = body.y - body.h * 0.6;
  const bottom = body.y + body.h * 0.4;
  for (const lm of hands) {
    if (!lm || lm.length < 21) continue;
    // Fingertips and knuckles are the joints most likely to cover the metal top.
    for (const index of [4, 8, 12, 5, 9, 13]) {
      const point = lm[index];
      if (point.x >= left && point.x <= right && point.y >= top && point.y <= bottom) {
        return true;
      }
    }
  }
  return false;
}

export class VisionAnalyzer {
  private pose: PoseLandmarker | null = null;
  private face: FaceLandmarker | null = null;
  private hand: HandLandmarker | null = null;
  private detector = new DetectorClient();
  private lastTimestamp = 0;
  private lastLightAt = -Infinity;
  private lightLevel = 128;
  private lightCanvas: HTMLCanvasElement | null = null;
  private failed = new Set<string>();

  get detectorInfo(): DetectorInfo {
    return this.detector.info;
  }

  async init(onProgress?: (label: string) => void): Promise<void> {
    onProgress?.("Loading pose, face, and hand guides");
    this.detector.start();
    const vision = await import("@mediapipe/tasks-vision");
    const fileset = await vision.FilesetResolver.forVisionTasks(WASM_PATH);
    type VisionFileset = Awaited<ReturnType<typeof FilesetResolverType.forVisionTasks>>;

    const withFallback = async <T,>(
      label: string,
      create: (delegate: Delegate) => Promise<T>,
    ): Promise<T> => {
      try {
        return await create("GPU");
      } catch {
        try {
          return await create("CPU");
        } catch {
          throw new Error(`${label} could not load.`);
        }
      }
    };

    const makePose = (delegate: Delegate, fs: WasmFileset) =>
      vision.PoseLandmarker.createFromOptions(fs, {
        baseOptions: { modelAssetPath: MODELS.pose, delegate },
        runningMode: "VIDEO",
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
    const makeFace = (delegate: Delegate, fs: WasmFileset) =>
      vision.FaceLandmarker.createFromOptions(fs, {
        baseOptions: { modelAssetPath: MODELS.face, delegate },
        runningMode: "VIDEO",
        numFaces: 1,
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: false,
      });
    const makeHand = (delegate: Delegate, fs: WasmFileset) =>
      vision.HandLandmarker.createFromOptions(fs, {
        baseOptions: { modelAssetPath: MODELS.hand, delegate },
        runningMode: "VIDEO",
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

    // Some browsers share one WebGL context poorly across parallel GPU tasks.
    // Loading in order with a CPU fallback is slower to start but more reliable.
    this.pose = await withFallback("Pose guide", (delegate) => makePose(delegate, fileset as VisionFileset));
    onProgress?.("Loading face guide");
    this.face = await withFallback("Face guide", (delegate) => makeFace(delegate, fileset as VisionFileset));
    onProgress?.("Loading hand guide");
    this.hand = await withFallback("Hand guide", (delegate) => makeHand(delegate, fileset as VisionFileset));
    onProgress?.("Checking the room");
  }

  analyze(video: HTMLVideoElement, t: number): VisionFrame {
    this.detector.maybeDetect(video, t);
    const timestamp = Math.max(0, Math.floor(t));
    this.lastTimestamp = Math.max(this.lastTimestamp + 1, timestamp);
    const ts = this.lastTimestamp;

    let poseLandmarks: Point[] | null = null;
    let faceLandmarks: Point[] | null = null;
    let hands: Point[][] = [];
    let handScores: number[] = [];

    try {
      const poseResult = this.pose?.detectForVideo(video, ts);
      const raw = poseResult?.landmarks?.[0] as unknown as Point[] | undefined;
      if (raw) poseLandmarks = raw;
    } catch (error) {
      this.warnOnce("pose", error);
    }

    try {
      const faceResult = this.face?.detectForVideo(video, ts);
      const raw = faceResult?.faceLandmarks?.[0] as unknown as Point[] | undefined;
      if (raw && raw.length > 400) faceLandmarks = raw;
    } catch (error) {
      this.warnOnce("face", error);
    }

    try {
      const handResult = this.hand?.detectForVideo(video, ts);
      hands = ((handResult?.landmarks ?? []) as unknown as Point[][]).filter((lm) => lm.length >= 21);
      handScores = hands.map((_, index) => {
        const categories = handResult?.handedness?.[index];
        return categories?.[0]?.score ?? 0.5;
      });
    } catch (error) {
      this.warnOnce("hand", error);
    }

    // Face geometry. Ratios use face width, not raw pixels.
    let face: FaceInfo | null = null;
    let faceVisible = false;
    if (faceLandmarks) {
      const faceWidth = dist(faceLandmarks[234], faceLandmarks[454]);
      const center = average([faceLandmarks[234], faceLandmarks[454]]);
      const mouth = mid(faceLandmarks[13], faceLandmarks[14]);
      const mouthWidth = dist(faceLandmarks[61], faceLandmarks[291]);
      face = { mouth, mouthWidth, faceWidth, center };
      faceVisible =
        faceWidth > 0.025 &&
        center.x > 0.03 &&
        center.x < 0.97 &&
        center.y > 0.03 &&
        center.y < 0.97;
    }

    // Shoulders for framing and as a distance-independent scale.
    let shoulderWidth = 0;
    let shouldersVisible = false;
    if (poseLandmarks) {
      const left = poseLandmarks[11];
      const right = poseLandmarks[12];
      const inFrame = (point: Point | undefined) =>
        !!point &&
        (point.visibility ?? 1) >= 0.55 &&
        point.x >= 0.015 &&
        point.x <= 0.985 &&
        point.y >= 0.1 &&
        point.y <= 0.985;
      if (inFrame(left) && inFrame(right)) {
        shoulderWidth = dist(left, right);
        shouldersVisible = shoulderWidth > 0.08;
      }
    }

    // Detector boxes (fresh only) take priority. Otherwise use the hand guide.
    const boxes = this.detector.currentBoxes(t);
    const bodyBox = pickBox(boxes, "inhaler_body");
    const canisterBox = pickBox(boxes, "canister_top");
    let device: DeviceObservation | null = null;

    if (bodyBox) {
      const body = toBox(bodyBox);
      if (canisterBox) {
        const canister = toBox(canisterBox);
        const bc = { x: body.x + body.w / 2, y: body.y + body.h / 2 };
        const cc = { x: canister.x + canister.w / 2, y: canister.y + canister.h / 2 };
        device = {
          body,
          canister,
          source: "detector",
          deviationDeg: deviationFromUpright(cc.x - bc.x, cc.y - bc.y),
          canisterHidden: false,
        };
      } else {
        device = {
          body,
          canister: null,
          source: "detector",
          // Without the metal top only the box shape remains. Tall = upright.
          deviationDeg: body.h >= body.w * 1.1 ? 0 : 90,
          canisterHidden: handHidesCanisterTop(hands, body),
        };
      }
    } else {
      device = handFallbackDevice(hands, handScores, face);
    }

    const motionPoint = poseLandmarks?.[0] ?? face?.center ?? null;
    const motionScale = shouldersVisible ? shoulderWidth : face?.faceWidth ?? 0;

    const lightLevel = this.sampleLight(video, t);
    const detectorInfo = this.detector.info;
    const info = this.collectDetectorInfo();

    return {
      t,
      face,
      faceVisible,
      shouldersVisible,
      lightLevel,
      shoulderWidth,
      device,
      handsVisible: hands.length > 0,
      motion: motionPoint && motionScale > 0 ? { point: motionPoint, scale: motionScale } : null,
      detector: {
        status: detectorInfo.status,
        usingModelBoxes: device?.source === "detector",
        fps: info.fps,
        modelVersion: info.modelVersion,
        message: info.message,
      },
    };
  }

  private collectDetectorInfo(): DetectorInfo {
    return { ...this.detector.info };
  }

  private sampleLight(video: HTMLVideoElement, t: number): number {
    if (t - this.lastLightAt < 500) return this.lightLevel;
    this.lastLightAt = t;
    try {
      if (!this.lightCanvas) {
        this.lightCanvas = document.createElement("canvas");
        this.lightCanvas.width = 32;
        this.lightCanvas.height = 24;
      }
      const ctx = this.lightCanvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return this.lightLevel;
      ctx.drawImage(video, 0, 0, 32, 24);
      const data = ctx.getImageData(0, 0, 32, 24).data;
      let sum = 0;
      const pixels = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      }
      this.lightLevel = sum / pixels;
    } catch {
      // Keep the previous value if the frame cannot be sampled.
    }
    return this.lightLevel;
  }

  private warnOnce(stage: string, error: unknown): void {
    if (this.failed.has(stage)) return;
    this.failed.add(stage);
    console.warn(`[inhaler-coach] ${stage} lookup failed for this frame`, error);
  }

  dispose(): void {
    try {
      this.pose?.close();
      this.face?.close();
      this.hand?.close();
    } catch {
      // Closing an already-closed task is harmless.
    }
    this.pose = null;
    this.face = null;
    this.hand = null;
    this.detector.dispose();
  }
}

// Re-export for type-only consumers (keeps the public shape small).
export type { NormalizedLandmark };
