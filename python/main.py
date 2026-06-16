from app.openai_client import generate_structured_brief

# Ahora el brief tiene estructura confiable (no solo texto libre).
brief = generate_structured_brief("Quiero lanzar un workshop de IA en Bogota.")

print(brief.title)
print(brief.channels)
