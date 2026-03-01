"use client";

import Header from "./components/Header";
import InputCard from "./components/InputCard";
import { useState } from "react";

const METER_VALUE = 0;
const METER_LABEL = "";
const SHORT_TERM = 0;
const LONG_TERM = 0;
const IMPACT_DESC = "";

export default function Home() {
  const [scenario, setScenario] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  function handleSubmit() {
    if (!scenario.trim()) return;
    setIsLoading(true);
    setHasSubmitted(false);
    setIsFinished(false);
    setActiveIndex(0);
    setTimeout(() => {
      setIsLoading(false);
      setHasSubmitted(true);
    }, 700);
  }

  return (
    <div className="node-canvas relative min-h-screen overflow-x-hidden pb-40 bg-zinc-950">
      <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-center gap-8 py-32 px-16 bg-zinc-950 mx-auto">

        {/* Header */}
        <Header />

        {/* Scenario Input */}
        <div className="flex justify-center px-4 w-full">
          <div
            id="input-node"
            className="w-full max-w-sm rounded-2xl border border-white/10 bg-zinc-900/80 p-5 shadow-[0_0_60px_rgba(99,102,241,0.15)] backdrop-blur-xl"
          >
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white/90">
              Your Scenario
            </p>
            <textarea
              rows={3}
              className="w-full resize-none bg-transparent text-sm text-white placeholder:text-white/20 focus:outline-none"
              placeholder='"Should I quit my job to travel the world?"'
              value={scenario}
              onChange={(e) => setScenario(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") handleSubmit();
              }}
              disabled={isLoading}
            />
            <div className="mt-3 flex items-center justify-between border-t border-white/8 pt-3">
              <span className="text-[10px] text-white/20">⌘ Enter</span>
              <button
                onClick={handleSubmit}
                disabled={isLoading || !scenario.trim()}
                className="rounded-lg bg-indigo-500 px-5 py-1.5 text-xs font-bold text-white transition-all hover:bg-indigo-400 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {isLoading ? "Analyzing…" : "Analyze →"}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
