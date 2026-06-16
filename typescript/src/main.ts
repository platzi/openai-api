import { generateStructuredBrief } from "./openaiClient";

async function main() {
  // Ahora el brief tiene estructura confiable (no solo texto libre).
  const brief = await generateStructuredBrief(
    "Quiero lanzar un workshop de IA en Bogota."
  );

  console.log(brief?.title);
  console.log(brief?.channels);
}

main();
