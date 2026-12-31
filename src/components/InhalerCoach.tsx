"use client";

import { useCallback, useState } from "react";
import { STEPS } from "../content/steps";
import { useLiveEngine } from "../hooks/useLiveEngine";
import type { Mode, StepId, StepResults } from "../lib/types";
import { LandingScreen } from "./LandingScreen";
import { PracticeScreen } from "./PracticeScreen";
import { ReviewScreen } from "./ReviewScreen";
import { SetupScreen } from "./SetupScreen";

type Phase = "landing" | "setup" | "practice" | "review";

interface PracticeConfig {
  key: number;
  startStep: StepId;
  initialResults: Partial<StepResults>;
}

interface ReviewData {
  attemptId: string;
  results: StepResults;
  micUsed: boolean;
}

function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `attempt-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function scrollTop(): void {
  if (typeof window !== "undefined") {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }
}

export function InhalerCoach() {
  const live = useLiveEngine();
  const [phase, setPhase] = useState<Phase>("landing");
  const [mode, setMode] = useState<Mode>("guided");
  const [practiceConfig, setPracticeConfig] = useState<PracticeConfig>({
    key: 0,
    startStep: 0,
    initialResults: {},
  });
  const [reviewData, setReviewData] = useState<ReviewData | null>(null);
  const [autoStartPractice, setAutoStartPractice] = useState(false);
  const [retryNote, setRetryNote] = useState<{ stepName: string } | null>(null);

  const handleLandingStart = useCallback(() => {
    live.stop();
    setMode("camera");
    setAutoStartPractice(false);
    setRetryNote(null);
    setPhase("setup");
    scrollTop();
  }, [live]);

  const handleSetupStart = useCallback(() => {
    if (!autoStartPractice) {
      setPracticeConfig((prev) => ({
        key: prev.key + 1,
        startStep: 0,
        initialResults: {},
      }));
    }
    setMode("camera");
    setAutoStartPractice(false);
    setRetryNote(null);
    setPhase("practice");
    scrollTop();
  }, [autoStartPractice]);

  const handleGuidedFromSetup = useCallback(() => {
    setMode("guided");
    setPracticeConfig((prev) => ({
      key: prev.key + 1,
      startStep: 0,
      initialResults: {},
    }));
    setAutoStartPractice(false);
    setRetryNote(null);
    setPhase("practice");
    scrollTop();
  }, []);

  const handleSetupBack = useCallback(() => {
    setAutoStartPractice(false);
    setRetryNote(null);
    setPhase("landing");
    scrollTop();
  }, []);

  const handlePracticeFinish = useCallback(
    (results: StepResults, micUsed: boolean) => {
      live.stop();
      setReviewData({ attemptId: newId(), results, micUsed });
      setAutoStartPractice(false);
      setRetryNote(null);
      setPhase("review");
      scrollTop();
    },
    [live],
  );

  const handleExitPractice = useCallback(() => {
    live.stop();
    setAutoStartPractice(false);
    setRetryNote(null);
    setPhase("landing");
    scrollTop();
  }, [live]);

  const handleReviewTryAgain = useCallback(
    (startStep: StepId, initialResults: Partial<StepResults>) => {
      setPracticeConfig((prev) => ({
        key: prev.key + 1,
        startStep,
        initialResults,
      }));
      setRetryNote(startStep > 0 ? { stepName: STEPS[startStep].name } : null);
      if (mode === "camera") {
        // The camera is stopped during review. Start it again inside this click so the
        // browser treats it as a user action. Setup continues on its own when ready.
        setAutoStartPractice(true);
        setPhase("setup");
        void live.start();
      } else {
        setAutoStartPractice(false);
        setPhase("practice");
      }
      scrollTop();
    },
    [live, mode],
  );

  const handleReviewHome = useCallback(() => {
    live.stop();
    setAutoStartPractice(false);
    setRetryNote(null);
    setReviewData(null);
    setPhase("landing");
    scrollTop();
  }, [live]);

  if (phase === "setup") {
    return (
      <SetupScreen
        live={live}
        onStart={handleSetupStart}
        onGuided={handleGuidedFromSetup}
        onBack={handleSetupBack}
        autoStartPractice={autoStartPractice}
        retryNote={retryNote}
      />
    );
  }

  if (phase === "practice") {
    return (
      <PracticeScreen
        key={practiceConfig.key}
        mode={mode}
        live={live}
        initialStep={practiceConfig.startStep}
        initialResults={practiceConfig.initialResults}
        onFinish={handlePracticeFinish}
        onExit={handleExitPractice}
      />
    );
  }

  if (phase === "review" && reviewData) {
    return (
      <ReviewScreen
        key={reviewData.attemptId}
        mode={mode}
        micUsed={reviewData.micUsed}
        results={reviewData.results}
        attemptId={reviewData.attemptId}
        onTryAgain={handleReviewTryAgain}
        onHome={handleReviewHome}
      />
    );
  }

  return <LandingScreen onStart={handleLandingStart} />;
}
