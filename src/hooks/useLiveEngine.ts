"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { COACH_CONFIG } from "../config/coach";
import type { AudioState } from "../lib/audio/engine";
import { BreathAudioEngine, emptyAudioState } from "../lib/audio/engine";
import type { DetectorInfo } from "../lib/vision/detector";
import {
  DeviceTracker,
  MotionTracker,
  type TrackedDevice,
} from "../lib/rules/trackers";
import type { VisionFrame } from "../lib/types";
import { VisionAnalyzer } from "../lib/vision/analyzer";

export type EngineStatus = "idle" | "loading" | "streaming" | "error";

export interface LiveSnapshot {
  t: number;
  frame: VisionFrame;
  device?: TrackedDevice;
  motionRatio: number;
  audio: AudioState;
  detector: DetectorInfo & { usingModelBoxes: boolean };
}

export interface LiveQuality {
  faceAndShoulders: boolean;
  face: boolean;
  shoulders: boolean;
  inhaler: boolean;
  lightOk: boolean;
  lightLevel: number;
  micOn: boolean;
  quiet: boolean | null;
  micUsable: boolean;
  calibrating: boolean;
  ready: boolean;
  detectorUsingModel: boolean;
  detectorStatus: DetectorInfo["status"];
  detectorVersion: string | null;
}

export interface LiveEngineApi {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  status: EngineStatus;
  error: string | null;
  loadingLabel: string;
  micWanted: boolean;
  toggleMic: (enabled: boolean) => Promise<void>;
  recalibrateAudio: () => void;
  start: () => Promise<void>;
  stop: () => void;
  snapshot: LiveSnapshot | null;
  quality: LiveQuality | null;
  audio: AudioState;
  subscribe: (listener: (snapshot: LiveSnapshot) => void) => () => void;
  getSnapshot: () => LiveSnapshot | null;
  resetAudioTracking: () => void;
  now: () => number;
}

const MIC_ERROR = "Microphone unavailable. Practice will use timers only.";

function friendlyCameraError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Camera access was blocked. Allow camera access in your browser, or use guided mode.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No camera was found on this device. Guided mode works without one.";
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "The camera is busy in another app. Close that app and try again, or use guided mode.";
  }
  if (name === "OverconstrainedError") {
    return "This camera could not match the requested video settings. Try guided mode instead.";
  }
  return "The camera did not start. Use guided mode to keep practicing.";
}

function buildQuality(live: LiveSnapshot, micOn: boolean): LiveQuality {
  const frame = live.frame;
  const audio = live.audio;
  const faceAndShoulders = frame.faceVisible && frame.shouldersVisible;
  const lightLevel = Math.round(frame.lightLevel);
  const lightOk =
    lightLevel >= COACH_CONFIG.quality.goodLightMin &&
    lightLevel <= COACH_CONFIG.quality.goodLightMax;
  const inhaler = !!live.device;
  const micUsable = micOn && audio.enabled && audio.calibrated && audio.quiet === true;
  return {
    faceAndShoulders,
    face: frame.faceVisible,
    shoulders: frame.shouldersVisible,
    inhaler,
    lightOk,
    lightLevel,
    micOn,
    quiet: micOn ? audio.quiet : null,
    micUsable,
    calibrating: micOn && audio.calibrating,
    ready: faceAndShoulders && inhaler && lightOk && (!micOn || micUsable),
    detectorUsingModel: frame.detector.usingModelBoxes,
    detectorStatus: live.detector.status,
    detectorVersion: live.detector.modelVersion,
  };
}

function stopStream(stream: MediaStream | null): void {
  stream?.getTracks().forEach((track) => track.stop());
}

const AUDIO_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: false,
  autoGainControl: false,
};

const VIDEO_CONSTRAINTS: MediaTrackConstraints = {
  facingMode: "user",
  width: { ideal: 1280 },
  height: { ideal: 720 },
  frameRate: { ideal: 30, max: 30 },
};

export function useLiveEngine(): LiveEngineApi {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [status, setStatus] = useState<EngineStatus>("idle");
  const statusRef = useRef<EngineStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [loadingLabel, setLoadingLabel] = useState("Getting ready");
  const [micWanted, setMicWanted] = useState(true);
  const micWantedRef = useRef(true);
  const [snapshot, setSnapshot] = useState<LiveSnapshot | null>(null);
  const [quality, setQuality] = useState<LiveQuality | null>(null);
  const [audio, setAudio] = useState<AudioState>(() => emptyAudioState());

  const generationRef = useRef(0);
  const streamRef = useRef<MediaStream | null>(null);
  const analyzerRef = useRef<VisionAnalyzer | null>(null);
  const audioEngineRef = useRef<BreathAudioEngine | null>(null);
  const audioErrorRef = useRef<string | null>(null);
  const deviceTrackerRef = useRef(new DeviceTracker());
  const motionTrackerRef = useRef(new MotionTracker());
  const snapshotRef = useRef<LiveSnapshot | null>(null);
  const subscribersRef = useRef(new Set<(snapshot: LiveSnapshot) => void>());
  const rafRef = useRef<number | null>(null);
  const lastAnalyzeRef = useRef(-Infinity);
  const lastUiRef = useRef(-Infinity);
  const lastAudioUiRef = useRef(-Infinity);
  const micToggleBusyRef = useRef(false);

  const setStatusBoth = useCallback((next: EngineStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const setMicWantedBoth = useCallback((next: boolean) => {
    micWantedRef.current = next;
    setMicWanted(next);
  }, []);

  const currentAudio = useCallback((): AudioState => {
    const engine = audioEngineRef.current;
    if (engine) {
      return { ...engine.snapshot(), error: audioErrorRef.current };
    }
    return emptyAudioState(audioErrorRef.current);
  }, []);

  const teardown = useCallback(() => {
    generationRef.current += 1;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    analyzerRef.current?.dispose();
    analyzerRef.current = null;
    audioEngineRef.current?.dispose();
    audioEngineRef.current = null;
    stopStream(streamRef.current);
    // Some tracks may live in a separate audio-only stream created later.
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    streamRef.current = null;
    snapshotRef.current = null;
    deviceTrackerRef.current.reset();
    motionTrackerRef.current.reset();
    audioErrorRef.current = null;
    lastAnalyzeRef.current = -Infinity;
    lastUiRef.current = -Infinity;
  }, []);

  const stop = useCallback(() => {
    teardown();
    setStatusBoth("idle");
    setError(null);
    setLoadingLabel("Getting ready");
    setSnapshot(null);
    setQuality(null);
    setAudio(emptyAudioState());
  }, [setStatusBoth, teardown]);

  const emit = useCallback((live: LiveSnapshot) => {
    for (const listener of Array.from(subscribersRef.current)) {
      try {
        listener(live);
      } catch (error) {
        console.error("[inhaler-coach] live listener failed", error);
      }
    }
  }, []);

  const loopRef = useRef<(() => void) | null>(null);

  const start = useCallback(async () => {
    teardown();
    const gen = generationRef.current;
    setError(null);
    setStatusBoth("loading");
    setLoadingLabel("Waiting for camera permission");
    setSnapshot(null);
    setQuality(null);
    audioErrorRef.current = null;
    setAudio(emptyAudioState());

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError("Camera access needs a secure page (HTTPS or localhost). Use guided mode instead.");
      setStatusBoth("error");
      return;
    }

    const wantMic = micWantedRef.current;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: VIDEO_CONSTRAINTS,
        audio: wantMic ? AUDIO_CONSTRAINTS : false,
      });
    } catch (firstError) {
      if (gen !== generationRef.current) return;
      if (wantMic) {
        // The microphone may be blocked or missing. Try the camera alone.
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: VIDEO_CONSTRAINTS,
            audio: false,
          });
          if (gen !== generationRef.current) {
            stopStream(stream);
            return;
          }
          setMicWantedBoth(false);
          audioErrorRef.current = MIC_ERROR;
          setAudio(emptyAudioState(MIC_ERROR));
        } catch (secondError) {
          if (gen !== generationRef.current) return;
          setError(friendlyCameraError(secondError));
          setStatusBoth("error");
          return;
        }
      } else {
        setError(friendlyCameraError(firstError));
        setStatusBoth("error");
        return;
      }
    }

    if (gen !== generationRef.current) {
      stopStream(stream);
      return;
    }
    streamRef.current = stream;

    if (wantMic && stream.getAudioTracks().length > 0) {
      const audioStream = new MediaStream(stream.getAudioTracks());
      const engine = new BreathAudioEngine();
      try {
        await engine.attach(audioStream);
        if (gen !== generationRef.current) {
          engine.dispose();
          return;
        }
        audioEngineRef.current = engine;
      } catch {
        engine.dispose();
        if (gen !== generationRef.current) return;
        setMicWantedBoth(false);
        audioErrorRef.current = MIC_ERROR;
        setAudio(emptyAudioState(MIC_ERROR));
      }
    } else if (wantMic) {
      setMicWantedBoth(false);
      audioErrorRef.current = MIC_ERROR;
    }

    const video = videoRef.current;
    if (!video) {
      teardown();
      setError("The camera preview could not start. Reload the page and try again.");
      setStatusBoth("error");
      return;
    }
    video.srcObject = stream;
    try {
      await video.play();
    } catch {
      // Autoplay can reject while the stream is still warming up. The loop waits for frames.
    }
    if (gen !== generationRef.current) return;

    setLoadingLabel("Getting the vision models ready");
    const analyzer = new VisionAnalyzer();
    analyzerRef.current = analyzer;
    try {
      await analyzer.init((label) => {
        if (gen === generationRef.current) setLoadingLabel(label);
      });
    } catch (initError) {
      if (gen !== generationRef.current) return;
      console.error("[inhaler-coach] vision model load failed", initError);
      teardown();
      setError("The vision models could not load. Check your connection and reload, or use guided mode.");
      setStatusBoth("error");
      return;
    }
    if (gen !== generationRef.current) {
      analyzer.dispose();
      return;
    }

    lastAnalyzeRef.current = -Infinity;
    lastUiRef.current = -Infinity;
    let lastPlayAttempt = -Infinity;
    const loop = () => {
      if (gen !== generationRef.current) return;
      rafRef.current = requestAnimationFrame(loop);
      const currentVideo = videoRef.current;
      const currentAnalyzer = analyzerRef.current;
      if (!currentVideo || !currentAnalyzer) return;
      const now = performance.now();
      // Setup and Practice each mount their own <video>. When the route changes,
      // attach the live stream to the new element so frames keep flowing.
      if (currentVideo.srcObject !== stream) {
        currentVideo.srcObject = stream;
        lastPlayAttempt = -Infinity;
      }
      if (currentVideo.paused && now - lastPlayAttempt > 500) {
        lastPlayAttempt = now;
        void currentVideo.play().catch(() => undefined);
      }
      if (currentVideo.readyState < 2 || !currentVideo.videoWidth) return;
      if (now - lastAnalyzeRef.current < 1000 / 25) return;
      lastAnalyzeRef.current = now;

      let frame: VisionFrame;
      try {
        frame = currentAnalyzer.analyze(currentVideo, now);
      } catch (analyzeError) {
        console.warn("[inhaler-coach] frame analysis failed", analyzeError);
        return;
      }

      const device = deviceTrackerRef.current.push(now, frame.device);
      const motionRatio = motionTrackerRef.current.push(now, frame.motion);
      const audioState = currentAudio();
      const detector = currentAnalyzer.detectorInfo;
      const live: LiveSnapshot = {
        t: now,
        frame,
        device,
        motionRatio,
        audio: audioState,
        detector: { ...detector, usingModelBoxes: frame.detector.usingModelBoxes },
      };
      snapshotRef.current = live;
      emit(live);

      if (statusRef.current === "loading") {
        setStatusBoth("streaming");
      }
      if (now - lastUiRef.current >= COACH_CONFIG.ui.uiUpdateMs) {
        lastUiRef.current = now;
        setSnapshot(live);
        setQuality(buildQuality(live, micWantedRef.current));
      }
      if (now - lastAudioUiRef.current >= 250) {
        lastAudioUiRef.current = now;
        setAudio(audioState);
      }
    };
    loopRef.current = loop;
    rafRef.current = requestAnimationFrame(loop);
  }, [currentAudio, emit, setMicWantedBoth, setStatusBoth, teardown]);

  const toggleMic = useCallback(
    async (enabled: boolean) => {
      if (micToggleBusyRef.current) return;
      if (statusRef.current !== "streaming") {
        setMicWantedBoth(enabled);
        if (enabled) {
          audioErrorRef.current = null;
          setAudio(emptyAudioState());
        }
        return;
      }

      if (!enabled) {
        audioEngineRef.current?.dispose();
        audioEngineRef.current = null;
        audioErrorRef.current = null;
        setMicWantedBoth(false);
        setAudio(emptyAudioState());
        return;
      }

      micToggleBusyRef.current = true;
      const gen = generationRef.current;
      try {
        const micStream = await navigator.mediaDevices.getUserMedia({
          audio: AUDIO_CONSTRAINTS,
          video: false,
        });
        if (gen !== generationRef.current) {
          stopStream(micStream);
          return;
        }
        const engine = new BreathAudioEngine();
        try {
          await engine.attach(micStream);
        } catch {
          engine.dispose();
          stopStream(micStream);
          throw new Error("Audio engine failed");
        }
        if (gen !== generationRef.current) {
          engine.dispose();
          return;
        }
        audioEngineRef.current = engine;
        audioErrorRef.current = null;
        setMicWantedBoth(true);
      } catch {
        audioErrorRef.current = MIC_ERROR;
        setMicWantedBoth(false);
        setAudio(emptyAudioState(MIC_ERROR));
      } finally {
        micToggleBusyRef.current = false;
      }
    },
    [setMicWantedBoth],
  );

  const recalibrateAudio = useCallback(() => {
    audioEngineRef.current?.recalibrate();
  }, []);

  const subscribe = useCallback((listener: (live: LiveSnapshot) => void) => {
    subscribersRef.current.add(listener);
    return () => {
      subscribersRef.current.delete(listener);
    };
  }, []);

  const getSnapshot = useCallback(() => snapshotRef.current, []);
  const resetAudioTracking = useCallback(() => {
    audioEngineRef.current?.resetTracking();
  }, []);
  const now = useCallback(() => performance.now(), []);

  useEffect(() => {
    return () => {
      teardown();
    };
  }, [teardown]);

  return useMemo<LiveEngineApi>(
    () => ({
      videoRef,
      status,
      error,
      loadingLabel,
      micWanted,
      toggleMic,
      recalibrateAudio,
      start,
      stop,
      snapshot,
      quality,
      audio,
      subscribe,
      getSnapshot,
      resetAudioTracking,
      now,
    }),
    [
      audio,
      getSnapshot,
      loadingLabel,
      micWanted,
      now,
      quality,
      recalibrateAudio,
      resetAudioTracking,
      snapshot,
      start,
      status,
      stop,
      subscribe,
      toggleMic,
      error,
      videoRef,
    ],
  );
}
