from app.openai_client import generate_structured_brief, generate_content_piece

# El brief estructurado se reutiliza como fuente de verdad.
brief = generate_structured_brief("Quiero lanzar un workshop de IA en Bogota.")

# Y de ahi generamos una pieza concreta para un canal.
piece = generate_content_piece(brief, "LinkedIn")

print(piece.title)
print(piece.body)
print(piece.call_to_action)
