import { generateText } from "./openaiClient";

// Ahora la logica de OpenAI vive en src/openaiClient.ts
// y aqui solo la usamos.
async function main() {
  const result = await generateText(
    "Quiero lanzar un workshop de IA para developers."
  );

  console.log(result.text);
  console.log(result.usage);
}

main();
