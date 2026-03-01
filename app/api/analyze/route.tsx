import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

// ── Lightweight scenario validator ───────────────────────────────────────────
// Returns null if valid, or a rejection reason string if not.
async function classifyScenario(scenario: string): Promise<string | null> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  const prompt = `You are a strict input validator for a decision-analysis app.

Evaluate whether the following user input describes a REAL, SPECIFIC, meaningful personal decision or dilemma that a person is genuinely facing.

INPUT: "${scenario}"

Reply with ONLY one of these two formats (no explanation, no markdown):
VALID
INVALID: <one short reason why, max 12 words>

Reject if the input is:
- A vague topic, single word, or random phrase (e.g. "career", "money", "life")
- A simple yes/no question with no context (e.g. "should I eat lunch")
- A trivial or joking scenario (e.g. "should I drink water")
- Gibberish, a test string, or nonsensical text
- A question about a third party with no personal stake
- Something with no real decision to be made

Accept if the input:
- Describes a personal situation the user is navigating
- Involves a meaningful trade-off or dilemma
- Has enough context to generate logical vs emotional paths`;

  const result = await model.generateContent(prompt);
  const reply = result.response.text().trim();

  if (reply.startsWith("INVALID:")) {
    return reply.replace(/^INVALID:\s*/i, "").trim();
  }
  return null; // VALID
}

export async function POST(req: NextRequest) {
  try {
    const { scenario } = await req.json();

    if (!scenario?.trim()) {
      return NextResponse.json({ error: "No scenario provided." }, { status: 400 });
    }

    // Basic length guard (catches anything that slipped past client validation)
    if (scenario.trim().length < 15 || scenario.trim().split(/\s+/).length < 4) {
      return NextResponse.json(
        { error: "Your scenario is too vague. Please describe a real decision you're facing." },
        { status: 422 }
      );
    }

    // AI-powered scenario classification
    const rejectionReason = await classifyScenario(scenario);
    if (rejectionReason) {
      return NextResponse.json(
        { error: `This doesn't look like a real decision scenario — ${rejectionReason}. Try describing a meaningful situation you're actually facing.` },
        { status: 422 }
      );
    }

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `
You are MindSplit, a decision-analysis assistant.
Given this scenario: "${scenario}"

Generate exactly 4 steps for both a logical path and an emotional path, plus 4 external circumstances (one per step pair).

Respond ONLY with valid JSON in this exact shape (no markdown, no extra text, no code fences):
{
  "jekyllSteps": [
    { "index": 0, "text": "...", "shortTermImpact": 6, "longTermImpact": 8 },
    { "index": 1, "text": "...", "shortTermImpact": 5, "longTermImpact": 9 },
    { "index": 2, "text": "...", "shortTermImpact": 7, "longTermImpact": 7 },
    { "index": 3, "text": "...", "shortTermImpact": 6, "longTermImpact": 8 }
  ],
  "hydeSteps": [
    { "index": 0, "text": "...", "shortTermImpact": 8, "longTermImpact": 4 },
    { "index": 1, "text": "...", "shortTermImpact": 9, "longTermImpact": 3 },
    { "index": 2, "text": "...", "shortTermImpact": 7, "longTermImpact": 4 },
    { "index": 3, "text": "...", "shortTermImpact": 8, "longTermImpact": 3 }
  ],
  "externalCircumstances": [
    { "index": 0, "text": "...", "modifier": 1 },
    { "index": 1, "text": "...", "modifier": -1 },
    { "index": 2, "text": "...", "modifier": 2 },
    { "index": 3, "text": "...", "modifier": -2 }
  ],
  "meterValue": 5,
  "meterLabel": "Moderate Risk",
  "impactDescription": "2-3 sentence summary of the tradeoffs between logical and emotional paths."
}

Rules:
- jekyllSteps = logical, rational, practical action steps (favour long-term gains, shortTermImpact 4-7, longTermImpact 6-10).
- hydeSteps   = emotional, intuitive, self-reflective steps (favour short-term satisfaction, shortTermImpact 7-10, longTermImpact 2-5).
- externalCircumstances = real-world events that may affect outcome; modifier is an integer between -2 and 2.
- meterValue  = integer 0-10 representing overall decision risk (0 = very safe, 10 = extreme risk).
- Keep step text under 20 words.
- Return ONLY the JSON, no markdown, no explanation.
`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    // Strip markdown code fences if Gemini wraps the JSON
    const json = text.replace(/```json|```/g, "").trim();

    const data = JSON.parse(json);
    return NextResponse.json(data);

  } catch (err) {
    console.error("[/api/analyze] Error:", err);

    const message = err instanceof Error ? err.message : "Internal server error.";
    const isQuota = message.includes("429") || message.includes("quota") || message.includes("Too Many Requests");

    return NextResponse.json(
      {
        error: isQuota
          ? "Rate limit reached. Please wait a moment and try again."
          : message,
      },
      { status: isQuota ? 429 : 500 }
    );
  }
}