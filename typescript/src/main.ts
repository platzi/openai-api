import { generateWithCache, buildBatchFile } from "./optimization";

async function main() {
  // Prompt caching: las instrucciones estables van al inicio (prefijo cacheable).
  console.log(await generateWithCache("Genera un post sobre un workshop de IA."));

  // Batch API: construimos el JSONL para procesar muchas ideas en segundo plano.
  const ideas = [
    "workshop de IA para developers en Bogota",
    "newsletter semanal sobre prompts utiles",
    "reel corto mostrando un demo de la app",
  ];
  const path = buildBatchFile(ideas);
  console.log(`Archivo de batch listo en: ${path}`);
}

main();
