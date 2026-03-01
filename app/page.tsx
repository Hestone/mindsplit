"use client";

import Header from "./components/Header";
import { useState, useRef, useEffect, useCallback } from "react";

// ── How-To Guide Modal ────────────────────────────────────────────────────────
function HowToGuide({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative z-10 w-full max-w-md rounded-2xl border border-white/10 bg-zinc-900/95 p-6 shadow-[0_0_80px_rgba(99,102,241,0.25)] backdrop-blur-xl node-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-400">How it works</p>
            <h2 className="mt-1 text-lg font-bold text-white">Your decision, visualised</h2>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 rounded-lg p-1.5 text-zinc-500 hover:bg-white/5 hover:text-white transition-all"
            aria-label="Close guide"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Steps */}
        <ol className="space-y-4">
          {[
            {
              icon: "✏️",
              title: "Describe your scenario",
              desc: "Type any decision you're wrestling with — career, relationships, finances, anything.",
            },
            {
              icon: "🤖",
              title: "AI splits it in two",
              desc: "Gemini generates a logical (Jekyll) path and an emotional (Hyde) path, each with 4 decision steps.",
            },
            {
              icon: "🧭",
              title: "Navigate the node graph",
              desc: "A visual graph appears. Each column is one decision step. Click the blue (logical) or red (emotional) node to choose your approach for that step.",
            },
            {
              icon: "⚡",
              title: "External events fire randomly",
              desc: "After each choice, a 50/50 coin flip may trigger an external circumstance that boosts or penalises your score.",
            },
            {
              icon: "📊",
              title: "See your outcome",
              desc: "After 4 steps, a results node appears showing your short-term & long-term score, plus the opportunity cost of the path not taken.",
            },
          ].map((item, idx) => (
            <li key={idx} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-zinc-800 text-sm">{item.icon}</span>
              <div>
                <p className="text-xs font-semibold text-white">{item.title}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-500">{item.desc}</p>
              </div>
            </li>
          ))}
        </ol>

        <button
          onClick={onClose}
          className="mt-6 w-full rounded-xl bg-indigo-500 py-2.5 text-xs font-bold text-white transition-all hover:bg-indigo-400"
        >
          Got it — let's go →
        </button>
      </div>
    </div>
  );
}

// ── Types ──────────────────────────────────────────────────────────────────────
interface ApiStep {
  index: number;
  text: string;
  shortTermImpact: number;
  longTermImpact: number;
}

interface ApiCircumstance {
  index: number;
  text: string;
  modifier: number;
}

interface AnalysisData {
  jekyllSteps: ApiStep[];
  hydeSteps: ApiStep[];
  externalCircumstances: ApiCircumstance[];
  meterValue: number;
  meterLabel: string;
  impactDescription: string;
}

interface ResolvedCircumstance {
  text: string;
  triggered: boolean;
  modifier: number;
}

interface ChosenStep {
  stepIndex: number;
  path: "logical" | "emotional";
  text: string;
  shortTermImpact: number;
  longTermImpact: number;
  resolvedCircumstance: ResolvedCircumstance;
  shortTermApplied: number;
  longTermApplied: number;
}

// ── Helpers ────────────────────────────────────────────────────────────────────
function rollCircumstance(circ: ApiCircumstance): ResolvedCircumstance {
  const triggered = Math.random() < 0.5;
  if (!triggered) return { text: circ.text, triggered: false, modifier: 0 };
  const options = [-2, -1, 1, 2] as const;
  const modifier = options[Math.floor(Math.random() * options.length)];
  return { text: circ.text, triggered: true, modifier };
}

// Walk up offsetParent chain to get position relative to `container`.
// This is purely DOM-layout based — completely unaffected by scroll position.
function getOffsetPos(el: HTMLElement, container: HTMLElement): { x: number; y: number; w: number; h: number } {
  let x = 0, y = 0;
  let cur: HTMLElement | null = el;
  while (cur && cur !== container) {
    x += cur.offsetLeft;
    y += cur.offsetTop;
    cur = cur.offsetParent as HTMLElement | null;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

function getRightPort(el: HTMLElement, container: HTMLElement) {
  const p = getOffsetPos(el, container);
  return { x: p.x + p.w, y: p.y + p.h / 2 };
}

function getLeftPort(el: HTMLElement, container: HTMLElement) {
  const p = getOffsetPos(el, container);
  return { x: p.x, y: p.y + p.h / 2 };
}

function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = (x2 - x1) * 0.55;
  return `M${x1},${y1} C${x1 + cx},${y1} ${x2 - cx},${y2} ${x2},${y2}`;
}

// ── NodeCard ──────────────────────────────────────────────────────────────────
type StepState = "active" | "completed" | "upcoming";

interface NodeCardProps {
  id: string;
  label: string;
  text: string;
  variant: "blue" | "red" | "root" | "finish";
  state?: StepState;
  onClick?: () => void;
  children?: React.ReactNode;
}

const variantStyles = {
  root:   { border: "border-white/25",      header: "bg-zinc-800/90",    glow: "shadow-[0_0_20px_2px_rgba(255,255,255,0.06)]", labelColor: "text-white/50"  },
  blue:   { border: "border-blue-400/60",   header: "bg-blue-950/90",    glow: "shadow-[0_0_28px_4px_rgba(59,130,246,0.3)]",   labelColor: "text-blue-300"  },
  red:    { border: "border-rose-400/60",   header: "bg-rose-950/90",    glow: "shadow-[0_0_28px_4px_rgba(244,63,94,0.3)]",    labelColor: "text-rose-300"  },
  finish: { border: "border-amber-400/60",  header: "bg-amber-950/90",   glow: "shadow-[0_0_36px_8px_rgba(245,158,11,0.25)]",  labelColor: "text-amber-300" },
};

const stateOpacity: Record<StepState, string> = {
  active:    "opacity-100",
  completed: "opacity-55",
  upcoming:  "opacity-15 pointer-events-none",
};

function NodeCard({ id, label, text, variant, state = "active", onClick, children }: NodeCardProps) {
  const v = variantStyles[variant];
  const isClickable = state === "active" && !!onClick;
  return (
    <div
      id={id}
      onClick={isClickable ? onClick : undefined}
      role={isClickable ? "button" : undefined}
      tabIndex={isClickable ? 0 : -1}
      onKeyDown={(e) => { if (isClickable && (e.key === "Enter" || e.key === " ")) onClick?.(); }}
      className={[
        "node-in relative w-56 rounded-xl border backdrop-blur-md transition-all duration-300 select-none",
        v.border, v.glow, stateOpacity[state],
        isClickable ? "cursor-pointer hover:scale-[1.04] hover:brightness-125 active:scale-[0.97]" : "cursor-default",
        state === "active" && variant === "blue" ? "pulse-blue" : "",
        state === "active" && variant === "red"  ? "pulse-red"  : "",
      ].join(" ")}
    >
      <div className={`flex items-center gap-1.5 rounded-t-xl px-3 py-1.5 ${v.header}`}>
        <span className="h-2 w-2 rounded-full bg-white/20" />
        <span className="h-2 w-2 rounded-full bg-white/20" />
        <span className="h-2 w-2 rounded-full bg-white/20" />
        <span className={`ml-auto text-[10px] font-bold uppercase tracking-widest ${v.labelColor}`}>{label}</span>
      </div>
      <div className="bg-zinc-900/85 px-3 py-3 rounded-b-xl space-y-2">
        <p className="text-xs leading-relaxed text-zinc-200">{text}</p>
        {children}
      </div>
    </div>
  );
}

// ── ImpactBar ─────────────────────────────────────────────────────────────────
function ImpactBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[10px] text-zinc-400">
        <span>{label}</span><span className="font-bold text-white">{pct}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-zinc-800">
        <div className={`h-1.5 rounded-full transition-all duration-700 ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ── SVG Connector Layer ───────────────────────────────────────────────────────
interface Connection {
  fromId: string;
  toId: string;
  color: string;        // active/chosen color
  dimColor: string;     // unactivated dim color
  active: boolean;
  key: string;
}

function ConnectorLayer({ connections, containerRef }: {
  connections: Connection[];
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const [paths, setPaths] = useState<(Connection & { d: string })[]>([]);

  const recalc = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const next = connections.flatMap((conn) => {
      const from = document.getElementById(conn.fromId);
      const to   = document.getElementById(conn.toId);
      if (!from || !to) return [];
      const p1 = getRightPort(from, container);
      const p2 = getLeftPort(to, container);
      return [{ ...conn, d: bezier(p1.x, p1.y, p2.x, p2.y) }];
    });
    setPaths(next);
  }, [connections, containerRef]);

  useEffect(() => {
    recalc();
    window.addEventListener("resize", recalc);
    return () => window.removeEventListener("resize", recalc);
  }, [recalc]);

  useEffect(() => { setTimeout(recalc, 60); }, [connections.length, recalc]);

  return (
    <svg className="pointer-events-none absolute inset-0" style={{ width: "100%", height: "100%", overflow: "visible", zIndex: 0 }}>
      <defs>
        <filter id="glow-blue" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="glow-red" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="glow-amber" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="glow-indigo" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      {paths.map((p) => {
        const filterId = p.active
          ? p.color.includes("59,130") ? "url(#glow-blue)"
          : p.color.includes("244,63") ? "url(#glow-red)"
          : p.color.includes("245,158") ? "url(#glow-amber)"
          : "url(#glow-indigo)"
          : undefined;
        return (
          <path
            key={p.key}
            d={p.d}
            fill="none"
            stroke={p.active ? p.color : p.dimColor}
            strokeWidth={p.active ? 2.5 : 1}
            strokeOpacity={1}
            vectorEffect="non-scaling-stroke"
            pathLength={1}
            className={p.active ? "connector-line" : ""}
            filter={filterId}
          />
        );
      })}
    </svg>
  );
}

// ── Layout constants ──────────────────────────────────────────────────────────
const STEP_COUNT = 4;
const MAX_SCORE  = STEP_COUNT * 12;
const NODE_W     = 224;   // node card width px (w-56 = 14rem = 224px)
const COL_GAP    = 60;    // gap between node columns
const COL_STRIDE = NODE_W + COL_GAP;

// Canvas left-padding so the input node starts visually centered in the viewport.
// We use a fixed 200px pad — scroller auto-scrolls to the right on each step.
const CANVAS_PAD_LEFT = 200;

// columnsVisible: input(0) + branches(1) + steps(2..5) + results(6)
// We always show input+branches. Step columns appear as the user progresses.
function canvasWidth(stepsVisible: number, finishVisible: boolean) {
  // cols: input, branches, stepsVisible step-pairs, finish
  const cols = 2 + stepsVisible + (finishVisible ? 1 : 0);
  return CANVAS_PAD_LEFT + cols * COL_STRIDE + NODE_W;
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function Home() {
  const [scenario,       setScenario]       = useState("");
  const [isLoading,      setIsLoading]      = useState(false);
  const [analysis,       setAnalysis]       = useState<AnalysisData | null>(null);
  const [currentStep,    setCurrentStep]    = useState(0);
  const [chosenSteps,    setChosenSteps]    = useState<ChosenStep[]>([]);
  const [shortTermScore, setShortTermScore] = useState(0);
  const [longTermScore,  setLongTermScore]  = useState(0);
  const [isFinished,     setIsFinished]     = useState(false);
  const [error,          setError]          = useState("");
  const [lastCircumstance, setLastCircumstance] = useState<ResolvedCircumstance | null>(null);
  const [showGuide,      setShowGuide]      = useState(true);

  const canvasRef    = useRef<HTMLDivElement>(null);
  const scrollerRef  = useRef<HTMLDivElement>(null);

  // Scroll right whenever a new column appears
  useEffect(() => {
    if (scrollerRef.current) {
      scrollerRef.current.scrollTo({ left: scrollerRef.current.scrollWidth, behavior: "smooth" });
    }
  }, [currentStep, isFinished]);

  // ── Input validation (client-side) ──────────────────────────────────────────
  function validateScenario(text: string): string | null {
    const trimmed = text.trim();

    if (trimmed.length < 20)
      return "Please describe your scenario in more detail (at least a sentence).";

    const words = trimmed.split(/\s+/).filter(Boolean);
    if (words.length < 5)
      return "Too vague — describe a real situation with at least 5 words.";

    // Reject single-word or known filler phrases
    const vaguePatterns = [
      /^(hi|hello|hey|test|testing|ok|okay|yo|sup|help|idk|lol|hmm+|ugh+|meh|.{1,3})$/i,
      /^(yes|no|maybe|sure|fine|good|bad|why|what|who|how|when|where)$/i,
    ];
    if (vaguePatterns.some((r) => r.test(trimmed)))
      return "That doesn't look like a decision scenario. Try describing a real situation you're facing.";

    // Must contain at least one verb-like word (rough heuristic)
    const verbHints = /\b(should|want|need|thinking|consider|wondering|decide|choosing|planning|leaving|staying|quit|start|stop|move|go|take|make|do|am|is|are|was|were|have|has|will|would|could|might|can|feel|feels|trying|looking)\b/i;
    if (!verbHints.test(trimmed))
      return "Please describe a decision or situation you're actually facing — not just a topic.";

    return null; // valid
  }

  async function handleAnalyze() {
    if (!scenario.trim()) return;
    const validationError = validateScenario(scenario);
    if (validationError) { setError(validationError); return; }
    setIsLoading(true); setError(""); setAnalysis(null);
    setChosenSteps([]); setCurrentStep(0); setShortTermScore(0);
    setLongTermScore(0); setIsFinished(false); setLastCircumstance(null);
    try {
      const res  = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scenario }) });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setAnalysis(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error.");
    } finally { setIsLoading(false); }
  }

  function handleChoose(path: "logical" | "emotional", stepIndex: number) {
    if (!analysis) return;
    const step    = path === "logical" ? analysis.jekyllSteps[stepIndex] : analysis.hydeSteps[stepIndex];
    const resolved = rollCircumstance(analysis.externalCircumstances[stepIndex]);
    const shortApplied = step.shortTermImpact + resolved.modifier;
    const longApplied  = step.longTermImpact  + resolved.modifier;
    setChosenSteps((prev) => [...prev, { stepIndex, path, text: step.text, shortTermImpact: step.shortTermImpact, longTermImpact: step.longTermImpact, resolvedCircumstance: resolved, shortTermApplied: shortApplied, longTermApplied: longApplied }]);
    setShortTermScore((prev) => Math.max(0, prev + shortApplied));
    setLongTermScore((prev)  => Math.max(0, prev + longApplied));
    setLastCircumstance(resolved);
    const next = stepIndex + 1;
    if (next >= STEP_COUNT) setIsFinished(true);
    else setCurrentStep(next);
  }

  function handleReplay() {
    setAnalysis(null); setChosenSteps([]); setCurrentStep(0);
    setShortTermScore(0); setLongTermScore(0);
    setIsFinished(false); setLastCircumstance(null); setScenario("");
  }  const opportunityCost = chosenSteps.reduce((acc, chosen) => {
    if (!analysis) return acc;
    const other = chosen.path === "logical" ? analysis.hydeSteps[chosen.stepIndex] : analysis.jekyllSteps[chosen.stepIndex];
    const m = chosen.resolvedCircumstance.modifier;
    return acc + (other.shortTermImpact + m + other.longTermImpact + m) - (chosen.shortTermApplied + chosen.longTermApplied);
  }, 0);

  const resolvedMap = new Map(chosenSteps.map((c) => [c.stepIndex, c]));

  // How many step columns are visible? Always show currentStep column (the active one)
  // plus all previously resolved ones.
  const stepsVisible = isFinished ? STEP_COUNT : currentStep + 1;
  const cw = canvasWidth(stepsVisible, isFinished);

  // ── Build connections ──
  // Rules:
  //  • Dim same-lane lines (logical→logical, emotional→emotional) always exist so the
  //    "road not taken" is visible as a faint ghost track.
  //  • The ACTIVE (glowing) line follows exactly where the user went:
  //      – Branch → Step 0  : active on the chosen lane only.
  //      – Step N → Step N+1: active on the same lane if path continues, OR
  //                           a violet CROSS line if the user switched lanes.
  //  • No extra cross lines from the unchosen branch — only the user's actual journey lights up.
  const connections: Connection[] = [];
  if (analysis) {
    const indigoActive = "rgba(129,140,248,1)";
    const indigoDim    = "rgba(99,102,241,0.25)";
    const blueActive   = "rgba(96,165,250,1)";
    const blueDim      = "rgba(59,130,246,0.18)";
    const redActive    = "rgba(251,113,133,1)";
    const redDim       = "rgba(244,63,94,0.18)";
    const crossColor   = "rgba(167,139,250,0.85)";
    const crossDim     = "rgba(167,139,250,0)";

    // Input → both branch nodes (always active — these are just the fork)
    connections.push({ fromId: "node-input", toId: "node-branch-logical",   color: indigoActive, dimColor: indigoDim, active: true, key: "in-bl" });
    connections.push({ fromId: "node-input", toId: "node-branch-emotional", color: indigoActive, dimColor: indigoDim, active: true, key: "in-be" });

    for (let i = 0; i < stepsVisible; i++) {
      const chosen     = resolvedMap.get(i);      // undefined = not yet decided
      const prevChosen = resolvedMap.get(i - 1);  // undefined for i===0
      const lChosen    = chosen?.path === "logical";
      const eChosen    = chosen?.path === "emotional";

      if (i === 0) {
        // ── Dim ghost lines: both branches → their own lane step-0 ──
        connections.push({ fromId: "node-branch-logical",   toId: "node-logical-0",   color: blueActive, dimColor: blueDim, active: false, key: "bl-l0-dim" });
        connections.push({ fromId: "node-branch-emotional", toId: "node-emotional-0", color: redActive,  dimColor: redDim,  active: false, key: "be-e0-dim" });

        // ── Active line: branch → chosen step-0 node ──
        if (lChosen) {
          // Chose logical: light up branch-logical → logical-0
          connections.push({ fromId: "node-branch-logical", toId: "node-logical-0", color: blueActive, dimColor: blueDim, active: true, key: "bl-l0-active" });
        }
        if (eChosen) {
          // Chose emotional: light up branch-emotional → emotional-0
          connections.push({ fromId: "node-branch-emotional", toId: "node-emotional-0", color: redActive, dimColor: redDim, active: true, key: "be-e0-active" });
        }
      } else {
        // ── Dim ghost lines: same-lane continuations ──
        connections.push({ fromId: `node-logical-${i-1}`,   toId: `node-logical-${i}`,   color: blueActive, dimColor: blueDim, active: false, key: `l${i-1}-l${i}-dim` });
        connections.push({ fromId: `node-emotional-${i-1}`, toId: `node-emotional-${i}`, color: redActive,  dimColor: redDim,  active: false, key: `e${i-1}-e${i}-dim` });

        // ── Active line: follows the user's actual journey ──
        if (prevChosen && chosen) {
          const prev = prevChosen.path;
          const curr = chosen.path;

          if (prev === "logical" && curr === "logical") {
            // Stayed logical → logical
            connections.push({ fromId: `node-logical-${i-1}`, toId: `node-logical-${i}`, color: blueActive, dimColor: blueDim, active: true, key: `l${i-1}-l${i}-active` });
          } else if (prev === "emotional" && curr === "emotional") {
            // Stayed emotional → emotional
            connections.push({ fromId: `node-emotional-${i-1}`, toId: `node-emotional-${i}`, color: redActive, dimColor: redDim, active: true, key: `e${i-1}-e${i}-active` });
          } else if (prev === "emotional" && curr === "logical") {
            // Switched: emotional → logical (cross line)
            connections.push({ fromId: `node-emotional-${i-1}`, toId: `node-logical-${i}`, color: crossColor, dimColor: crossDim, active: true, key: `e${i-1}-l${i}-cross` });
          } else if (prev === "logical" && curr === "emotional") {
            // Switched: logical → emotional (cross line)
            connections.push({ fromId: `node-logical-${i-1}`, toId: `node-emotional-${i}`, color: crossColor, dimColor: crossDim, active: true, key: `l${i-1}-e${i}-cross` });
          }
        }
      }
    }

    if (isFinished) {
      const amberColor = "rgba(251,191,36,1)";
      const amberDim   = "rgba(245,158,11,0.2)";
      // Both last-step nodes connect to results (the unchosen one will be dim)
      const lastChosen = resolvedMap.get(STEP_COUNT - 1);
      connections.push({ fromId: `node-logical-${STEP_COUNT-1}`,   toId: "node-finish", color: amberColor, dimColor: amberDim, active: lastChosen?.path === "logical",   key: "l-fin" });
      connections.push({ fromId: `node-emotional-${STEP_COUNT-1}`, toId: "node-finish", color: amberColor, dimColor: amberDim, active: lastChosen?.path === "emotional", key: "e-fin" });
    }
  }

  // ── Vertical positions ──
  // Branch nodes sit at 28% and 72% of the canvas height
  const CANVAS_H   = 820;
  const TOP_LOGIC  = CANVAS_H * 0.28;
  const TOP_EMOTE  = CANVAS_H * 0.72;
  const TOP_MID    = CANVAS_H * 0.50;

  return (
    <div className="node-canvas relative flex min-h-screen flex-col overflow-hidden">

      {/* ── How-to guide modal ── */}
      {showGuide && <HowToGuide onClose={() => setShowGuide(false)} />}

      {/* ── IDLE STATE: header + input card centred in the viewport ── */}
      <div className={`input-stage ${analysis || isLoading ? "stage-active" : ""}`}>

        {/* Title + ? button */}
        <div className="flex flex-col items-center">
          <Header />
          <button
            onClick={() => setShowGuide(true)}
            title="How to use MindSplit"
            className="mt-3 text-[11px] text-zinc-600 hover:text-indigo-400 transition-colors"
          >
            ? how does this work
          </button>
        </div>

        {/* Input card */}
        <div className="w-full max-w-lg px-6">
          <div className="rounded-2xl border border-white/10 bg-zinc-900/90 p-6 shadow-[0_0_60px_rgba(99,102,241,0.18)] backdrop-blur-xl">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Your Scenario</p>
            <textarea
              rows={3}
              className="w-full resize-none bg-transparent text-sm text-white placeholder:text-white/20 focus:outline-none"
              placeholder='"Should I quit my job to travel the world?"'
              value={scenario}
              onChange={(e) => setScenario(e.target.value)}
              onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") handleAnalyze(); }}
              disabled={isLoading}
            />
            <div className="mt-4 flex items-center justify-between border-t border-white/8 pt-4">
              {/* Character hint */}
              <span className={`text-[10px] transition-colors ${
                scenario.trim().length === 0
                  ? "text-white/20"
                  : scenario.trim().length < 20
                  ? "text-amber-500/70"
                  : "text-emerald-500/60"
              }`}>
                {scenario.trim().length === 0
                  ? "Describe a real decision you're facing"
                  : scenario.trim().length < 20
                  ? `${20 - scenario.trim().length} more chars needed`
                  : "Looks good ✓"}
              </span>
              <button
                onClick={handleAnalyze}
                disabled={isLoading || !scenario.trim()}
                className="rounded-lg bg-indigo-500 px-6 py-2 text-xs font-bold text-white transition-all hover:bg-indigo-400 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Analyze →
              </button>
            </div>
            {error && (
              <p className="mt-3 flex items-start gap-1.5 text-xs text-rose-400">
                <span className="mt-px shrink-0">⚠</span>
                {error}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── ACTIVE STATE: compact header pinned to top ── */}
      <div className={`pinned-header ${analysis || isLoading ? "pinned-visible" : ""}`}>
        <div className="flex items-center gap-3">
          {/* Compact inline title */}
          <span className="text-2xl font-bold tracking-tight">
            <span className="bg-linear-to-br from-blue-300 via-indigo-400 to-violet-400 bg-clip-text text-transparent">Mind</span><span className="bg-linear-to-br from-rose-300 via-pink-400 to-orange-300 bg-clip-text text-transparent">Split</span>
          </span>
          <button
            onClick={() => setShowGuide(true)}
            title="How to use MindSplit"
            className="flex h-5 w-5 items-center justify-center rounded-full border border-white/10 bg-zinc-800/80 text-[10px] text-zinc-400 hover:border-indigo-500/40 hover:text-indigo-300 transition-all"
          >
            ?
          </button>
          {analysis && (
            <span className="text-xs text-zinc-500">
              {isFinished
                ? <span className="text-amber-400 font-semibold">✓ Complete</span>
                : <>Step <span className="text-white font-bold">{currentStep + 1}</span>/<span className="text-white font-bold">{STEP_COUNT}</span></>}
            </span>
          )}
          {isLoading && (
            <span className="flex items-center gap-1.5 text-xs text-indigo-400">
              <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Analyzing…
            </span>
          )}
          {analysis && (
            <button onClick={handleReplay} className="text-xs text-zinc-600 hover:text-zinc-300 transition-colors">↺ restart</button>
          )}
        </div>
      </div>

      {/* ── Node graph (horizontally scrollable) ── */}
      {analysis && (
        <div
          ref={scrollerRef}
          data-scroller
          className="relative flex-1 overflow-x-auto pb-24 pt-20"
          style={{ scrollBehavior: "smooth" }}
        >
          {/* Inner canvas — grows with each reveal */}
          <div
            ref={canvasRef}
            className="relative mt-4"
            style={{ width: `${cw}px`, height: `${CANVAS_H}px`, minWidth: "100%" }}
          >
            <ConnectorLayer connections={connections} containerRef={canvasRef} />

            {/* ── Col 0: Input node (vertically centred) ── */}
            <div className="absolute" style={{ left: CANVAS_PAD_LEFT, top: TOP_MID, transform: "translateY(-50%)" }}>
              <NodeCard id="node-input" label="Input" text={scenario} variant="root" state="completed">
                <div className="text-[10px] text-zinc-500 mt-1">
                  Risk:{" "}
                  <span className={`font-bold ${analysis.meterValue <= 3 ? "text-emerald-400" : analysis.meterValue <= 6 ? "text-amber-400" : "text-rose-400"}`}>
                    {analysis.meterLabel}
                  </span>
                </div>
              </NodeCard>
            </div>

            {/* ── Col 1: Branch nodes ── */}
            <div className="absolute" style={{ left: CANVAS_PAD_LEFT + COL_STRIDE, top: TOP_LOGIC, transform: "translateY(-50%)" }}>
              <NodeCard id="node-branch-logical" label="Logical · Jekyll" text="Rational, practical path" variant="blue" state="completed" />
            </div>
            <div className="absolute" style={{ left: CANVAS_PAD_LEFT + COL_STRIDE, top: TOP_EMOTE, transform: "translateY(-50%)" }}>
              <NodeCard id="node-branch-emotional" label="Emotional · Hyde" text="Intuitive, feeling-led path" variant="red" state="completed" />
            </div>

            {/* ── Cols 2…: Step nodes (revealed one pair at a time) ── */}
            {Array.from({ length: stepsVisible }).map((_, i) => {
              const logicalStep   = analysis.jekyllSteps[i];
              const emotionalStep = analysis.hydeSteps[i];
              const circ          = analysis.externalCircumstances[i];
              const chosen        = resolvedMap.get(i);
              const lChosen       = chosen?.path === "logical";
              const eChosen       = chosen?.path === "emotional";
              const isCurrentStep = i === currentStep && !isFinished;

              const logicalState: StepState   = chosen ? (lChosen ? "completed" : "upcoming") : isCurrentStep ? "active" : "upcoming";
              const emotionalState: StepState = chosen ? (eChosen ? "completed" : "upcoming") : isCurrentStep ? "active" : "upcoming";

              const colLeft = CANVAS_PAD_LEFT + COL_STRIDE * (i + 2);

              return (
                <div key={i}>
                  {/* Logical */}
                  <div className="absolute node-in" style={{ left: colLeft, top: TOP_LOGIC, transform: "translateY(-50%)" }}>
                    <NodeCard
                      id={`node-logical-${i}`}
                      label={`Step ${i + 1}`}
                      text={logicalStep.text}
                      variant="blue"
                      state={logicalState}
                      onClick={!chosen && isCurrentStep ? () => handleChoose("logical", i) : undefined}
                    >
                      <div className="flex gap-3 text-[10px] text-zinc-500">
                        <span>ST <span className="text-zinc-300">{logicalStep.shortTermImpact}</span></span>
                        <span>LT <span className="text-zinc-300">{logicalStep.longTermImpact}</span></span>
                      </div>
                      {/* Show circumstance hint only on the active (unchosen) step */}
                      {isCurrentStep && !chosen && (
                        <div className="mt-1 border-t border-white/5 pt-1 text-[10px] text-zinc-600">
                          ⚠ {circ.text} <span className="text-zinc-700">(50%)</span>
                        </div>
                      )}
                      {lChosen && chosen && (
                        <>
                          <div className={`text-[10px] mt-1 ${chosen.resolvedCircumstance.triggered ? (chosen.resolvedCircumstance.modifier > 0 ? "text-emerald-400" : "text-rose-400") : "text-zinc-600"}`}>
                            {chosen.resolvedCircumstance.triggered ? `⚡ ${chosen.resolvedCircumstance.modifier > 0 ? "+" : ""}${chosen.resolvedCircumstance.modifier}` : "No event"}
                          </div>
                          <span className="inline-block rounded-full bg-blue-500/20 text-blue-300 px-2 py-0.5 text-[10px] font-semibold">✓ Chosen</span>
                        </>
                      )}
                    </NodeCard>
                  </div>

                  {/* Emotional */}
                  <div className="absolute node-in" style={{ left: colLeft, top: TOP_EMOTE, transform: "translateY(-50%)" }}>
                    <NodeCard
                      id={`node-emotional-${i}`}
                      label={`Step ${i + 1}`}
                      text={emotionalStep.text}
                      variant="red"
                      state={emotionalState}
                      onClick={!chosen && isCurrentStep ? () => handleChoose("emotional", i) : undefined}
                    >
                      <div className="flex gap-3 text-[10px] text-zinc-500">
                        <span>ST <span className="text-zinc-300">{emotionalStep.shortTermImpact}</span></span>
                        <span>LT <span className="text-zinc-300">{emotionalStep.longTermImpact}</span></span>
                      </div>
                      {isCurrentStep && !chosen && (
                        <div className="mt-1 border-t border-white/5 pt-1 text-[10px] text-zinc-600">
                          ⚠ {circ.text} <span className="text-zinc-700">(50%)</span>
                        </div>
                      )}
                      {eChosen && chosen && (
                        <>
                          <div className={`text-[10px] mt-1 ${chosen.resolvedCircumstance.triggered ? (chosen.resolvedCircumstance.modifier > 0 ? "text-emerald-400" : "text-rose-400") : "text-zinc-600"}`}>
                            {chosen.resolvedCircumstance.triggered ? `⚡ ${chosen.resolvedCircumstance.modifier > 0 ? "+" : ""}${chosen.resolvedCircumstance.modifier}` : "No event"}
                          </div>
                          <span className="inline-block rounded-full bg-rose-500/20 text-rose-300 px-2 py-0.5 text-[10px] font-semibold">✓ Chosen</span>
                        </>
                      )}
                    </NodeCard>
                  </div>
                </div>
              );
            })}

            {/* ── Results node (appears after all steps) ── */}
            {isFinished && (
              <div className="absolute node-in" style={{ left: CANVAS_PAD_LEFT + COL_STRIDE * (STEP_COUNT + 2), top: TOP_MID, transform: "translateY(-50%)" }}>
                <NodeCard id="node-finish" label="Results" text={analysis.impactDescription} variant="finish" state="active">
                  <div className="space-y-2 mt-1">
                    <ImpactBar label="Short-term" value={shortTermScore} max={MAX_SCORE} color="bg-amber-400" />
                    <ImpactBar label="Long-term"  value={longTermScore}  max={MAX_SCORE} color="bg-indigo-400" />
                    <div className="border-t border-white/8 pt-2 text-[10px] text-zinc-500 space-y-1">
                      <p>
                        Opportunity cost:{" "}
                        <span className={`font-bold ${opportunityCost > 0 ? "text-rose-400" : "text-emerald-400"}`}>
                          {opportunityCost > 0 ? "+" : ""}{opportunityCost.toFixed(0)} pts
                        </span>
                      </p>
                      <button
                        onClick={handleReplay}
                        className="mt-1 w-full rounded-lg border border-amber-500/30 bg-amber-950/20 py-1.5 text-[10px] font-bold text-amber-300 hover:bg-amber-950/40 transition-all"
                      >
                        ↺ New scenario
                      </button>
                    </div>
                  </div>
                </NodeCard>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Event toast (bottom-center) ── */}
      {lastCircumstance && analysis && !isFinished && (
        <div className="fixed bottom-6 left-1/2 z-50 w-full max-w-sm -translate-x-1/2">
          <div className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-xs shadow-xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-4 duration-300 ${
            !lastCircumstance.triggered     ? "border-white/10 bg-zinc-900/90 text-zinc-400"
            : lastCircumstance.modifier > 0 ? "border-emerald-500/30 bg-emerald-950/80 text-emerald-300"
                                            : "border-rose-500/30 bg-rose-950/80 text-rose-300"
          }`}>
            <span className="text-base">{!lastCircumstance.triggered ? "🌤️" : lastCircumstance.modifier > 0 ? "⚡" : "🌩️"}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">
                {!lastCircumstance.triggered ? "No external event." : lastCircumstance.modifier > 0 ? "Fortunate event!" : "Unfortunate event!"}
              </p>
              <p className="truncate opacity-60">{lastCircumstance.text}</p>
            </div>
            <span className="shrink-0 font-bold text-sm">
              {!lastCircumstance.triggered ? "±0" : `${lastCircumstance.modifier > 0 ? "+" : ""}${lastCircumstance.modifier}`}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
