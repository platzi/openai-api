import json

from app.openai_client import client

# --- Prompt caching ---------------------------------------------------------
# OpenAI puede cachear PREFIJOS repetidos. Por eso conviene poner las
# instrucciones ESTABLES al inicio (reglas de marca, contexto fijo) y dejar
# el contenido variable despues. Asi el prefijo se reutiliza entre requests.
stable_instructions = """
Eres el generador oficial de contenido de la marca.
Usa siempre un tono cercano, claro y educativo.
Evita hype exagerado y promesas irreales.
"""


def generate_with_cache(prompt: str) -> str:
    """Llamada normal, pero con instrucciones estables al inicio (cacheables)."""
    response = client.responses.create(
        model="gpt-5.4",
        instructions=stable_instructions,
        input=prompt,
    )

    return response.output_text


# --- Batch API --------------------------------------------------------------
# Caso de uso: clasificar 500 ideas de contenido por canal recomendado.
# Batch NO sirve para UX interactiva; si para trabajos masivos en segundo plano.


def build_batch_file(ideas: list[str], path: str = "batch/requests.jsonl") -> str:
    """Construye el archivo JSONL con una linea por request."""
    with open(path, "w", encoding="utf-8") as file:
        for index, idea in enumerate(ideas, start=1):
            line = {
                "custom_id": f"idea-{index}",
                "method": "POST",
                "url": "/v1/responses",
                "body": {
                    "model": "gpt-5.4-mini",
                    "input": f"Clasifica esta idea por canal recomendado: {idea}",
                },
            }
            file.write(json.dumps(line, ensure_ascii=False) + "\n")

    return path


def submit_batch(path: str = "batch/requests.jsonl"):
    """Sube el JSONL y crea el batch. Luego se consulta estado y se descargan
    los resultados (no es inmediato)."""
    batch_file = client.files.create(file=open(path, "rb"), purpose="batch")

    batch = client.batches.create(
        input_file_id=batch_file.id,
        endpoint="/v1/responses",
        completion_window="24h",
    )

    return batch
