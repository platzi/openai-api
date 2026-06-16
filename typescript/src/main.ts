import { client } from "./openaiClient";
import { safeOpenAICall } from "./safeClient";

async function main() {
  // Envolvemos la llamada para que reintente ante errores transitorios.
  const result = await safeOpenAICall(() =>
    client.responses.create({
      model: "gpt-5.4",
      input: "Genera una campana corta.",
    })
  );

  console.log(result.output_text);
}

main();
