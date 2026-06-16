from app.openai_client import (
    generate_text,
    generate_text_with_chat_completions,
)

prompt = "Quiero lanzar un workshop de IA para developers."

# Forma moderna: Responses API (instructions + input -> output_text)
modern = generate_text(prompt)
print("== Responses API ==")
print(modern["text"])

# Forma heredada: Chat Completions (messages -> choices[0].message.content)
legacy = generate_text_with_chat_completions(prompt)
print("\n== Chat Completions (heredado) ==")
print(legacy)
