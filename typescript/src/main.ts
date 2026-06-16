import { generateText } from "./openaiClient";
import { estimateCost } from "./costs";

async function main() {
  const result = await generateText(
    "Genera una campana corta para un evento de IA."
  );

  const usage = result.usage;

  console.log(result.text);
  console.log(usage);

  // Ajustar los nombres exactos segun el objeto usage vigente del SDK.
  const cost = estimateCost(
    usage?.input_tokens ?? 0,
    usage?.output_tokens ?? 0
  );

  console.log(`Costo aproximado: $${cost.toFixed(6)}`);
}

main();
