from app.openai_client import generate_text

# Ahora la logica de OpenAI vive en app/openai_client.py
# y aqui solo la usamos.
result = generate_text("Quiero lanzar un workshop de IA para developers.")

print(result["text"])
print(result["usage"])
