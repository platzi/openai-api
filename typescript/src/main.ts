import { generateWithWebSearch } from "./openaiClient";

async function main() {
  // web_search es una tool nativa (hospedada): la ejecuta OpenAI, no nosotros.
  // Solo la declaramos; el modelo decide cuando buscar y cita las fuentes.
  const result = await generateWithWebSearch(
    "Busca tendencias recientes de marketing de contenidos con IA y resume 3."
  );

  console.log(result);
}

main();
