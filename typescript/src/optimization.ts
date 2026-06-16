import fs from "fs";

import { client } from "./openaiClient";

// --- Prompt caching ---------------------------------------------------------
// OpenAI puede cachear PREFIJOS repetidos. Por eso conviene poner las
// instrucciones ESTABLES al inicio (reglas de marca, contexto fijo) y dejar
// el contenido variable despues. Asi el prefijo se reutiliza entre requests.
export const stableInstructions = `
  Eres el generador oficial de contenido de la marca.
  Usa siempre un tono cercano, claro y educativo.
  Evita hype exagerado y promesas irreales.
`;

// Llamada normal, pero con instrucciones estables al inicio (cacheables).
export async function generateWithCache(prompt: string) {
  const response = await client.responses.create({
    model: "gpt-5.4",
    instructions: stableInstructions,
    input: prompt,
  });

  return response.output_text;
}

// --- Batch API --------------------------------------------------------------
// Caso de uso: clasificar 500 ideas de contenido por canal recomendado.
// Batch NO sirve para UX interactiva; si para trabajos masivos en segundo plano.

// Construye el archivo JSONL con una linea por request.
export function buildBatchFile(
  ideas: string[],
  path = "batch/requests.jsonl"
): string {
  const lines = ideas.map((idea, index) =>
    JSON.stringify({
      custom_id: `idea-${index + 1}`,
      method: "POST",
      url: "/v1/responses",
      body: {
        model: "gpt-5.4-mini",
        input: `Clasifica esta idea por canal recomendado: ${idea}`,
      },
    })
  );

  fs.writeFileSync(path, lines.join("\n") + "\n");

  return path;
}

// Sube el JSONL y crea el batch. Luego se consulta estado y se descargan
// los resultados (no es inmediato).
export async function submitBatch(path = "batch/requests.jsonl") {
  const batchFile = await client.files.create({
    file: fs.createReadStream(path),
    purpose: "batch",
  });

  const batch = await client.batches.create({
    input_file_id: batchFile.id,
    endpoint: "/v1/responses",
    completion_window: "24h",
  });

  return batch;
}
