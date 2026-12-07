// Settings for the Phase 0 tests. Edit this file, not the scripts.

// The Omani rial is pegged to the US dollar: 1 USD = 0.3845 OMR.
export const OMR_PER_USD = 0.3845;

// Claude prices in US dollars per million tokens.
// Source: Anthropic model table as published on 2026-11-03. Check before
// relying on the cost column.
export const CLAUDE_USD_PER_MILLION_TOKENS: Record<
  string,
  { input: number; output: number }
> = {
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
  "claude-sonnet-5-5": { input: 2.0, output: 10.0 },
};

export const POLISH_MODELS = ["claude-haiku-5-5", "claude-sonnet-5-5"] as const;

export function usdToOmr(usd: number): string {
  return (usd * OMR_PER_USD).toFixed(3);
}
