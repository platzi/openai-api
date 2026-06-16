import { client, brandVoiceTool } from "./openaiClient";

async function main() {
  // El modelo puede PEDIR usar una tool, pero no ejecuta codigo por si mismo.
  // Aqui solo vemos la solicitud; ejecutar la funcion y devolver el resultado
  // (el loop manual) queda fuera del alcance de esta clase.
  // En la clase 15 veremos tools nativas (web_search) que ejecuta OpenAI.
  const response = await client.responses.create({
    model: "gpt-5.4",
    input: "Genera un post de LinkedIn para una campana de IA.",
    tools: [brandVoiceTool],
  });

  // En response.output veremos un item de tipo function_call si el modelo
  // decide usar la herramienta.
  console.log(response.output);
}

main();
