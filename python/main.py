from app.openai_client import generate_with_web_search

# web_search es una tool nativa (hospedada): la ejecuta OpenAI, no nosotros.
# Solo la declaramos; el modelo decide cuando buscar y responde citando fuentes.
result = generate_with_web_search(
    "Quiero comprar unas zapatillas jordan, dame un listado de las mejores tiendas online para comprar."
)

print(result)
