// Estima el costo aproximado de un request a partir de los tokens.
// Los precios cambian con el tiempo y dependen del modelo: verifica siempre
// la documentacion oficial de OpenAI antes de grabar o pasar a produccion.
export function estimateCost(
  inputTokens: number,
  outputTokens: number
): number {
  // Precios de ejemplo (USD por millon de tokens). Ajustalos al modelo real.
  const inputCostPerMillion = 2.5;
  const outputCostPerMillion = 15.0;

  const inputCost = (inputTokens / 1_000_000) * inputCostPerMillion;
  const outputCost = (outputTokens / 1_000_000) * outputCostPerMillion;

  return inputCost + outputCost;
}
