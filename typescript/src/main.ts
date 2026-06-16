import "dotenv/config";
import OpenAI from "openai";

// El cliente lee la API key desde las variables de entorno.
// Nunca escribimos la key directamente en el codigo.
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function main() {
  // Primera llamada usando la Responses API (la API principal del curso).
  const response = await client.responses.create({
    model: "gpt-5.4",
    input: "Genera una idea corta para una campana de lanzamiento.",
  });

  // output_text es la forma simple de leer el texto generado.
  console.log(response.output_text);

  // usage nos deja pensar en tokens y costos desde el inicio.
  console.log(response.usage);
}

main();
