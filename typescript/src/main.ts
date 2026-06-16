import {
  generateText,
  generateTextWithChatCompletions,
} from "./openaiClient";

async function main() {
  const prompt = "Quiero lanzar un workshop de IA para developers.";

  // Forma moderna: Responses API (instructions + input -> output_text)
  const modern = await generateText(prompt);
  console.log("== Responses API ==");
  console.log(modern.text);

  // Forma heredada: Chat Completions (messages -> choices[0].message.content)
  const legacy = await generateTextWithChatCompletions(prompt);
  console.log("\n== Chat Completions (heredado) ==");
  console.log(legacy);
}

main();
