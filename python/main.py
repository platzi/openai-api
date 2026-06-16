from app.openai_client import generate_text
from app.costs import estimate_cost

result = generate_text("Genera una campana corta para un evento de IA.")

usage = result["usage"]

print(result["text"])
print(usage)

# Ajustar los nombres exactos segun el objeto usage vigente del SDK.
cost = estimate_cost(
    input_tokens=usage.input_tokens,
    output_tokens=usage.output_tokens,
)

print(f"Costo aproximado: ${cost:.6f}")
