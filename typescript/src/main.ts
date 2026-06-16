import {
  generateStructuredBrief,
  generateContentPiece,
} from "./openaiClient";

async function main() {
  // El brief estructurado se reutiliza como fuente de verdad.
  const brief = await generateStructuredBrief(
    "Quiero lanzar un workshop de IA en Bogota."
  );
  if (!brief) return;

  // Y de ahi generamos una pieza concreta para un canal.
  const piece = await generateContentPiece(brief, "LinkedIn");

  console.log(piece?.title);
  console.log(piece?.body);
  console.log(piece?.call_to_action);
}

main();
