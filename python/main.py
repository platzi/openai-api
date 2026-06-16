from app.optimization import generate_with_cache, build_batch_file

# Prompt caching: las instrucciones estables van al inicio (prefijo cacheable).
print(generate_with_cache("Genera un post sobre un workshop de IA."))

# Batch API: construimos el JSONL para procesar muchas ideas en segundo plano.
ideas = [
    "workshop de IA para developers en Bogota",
    "newsletter semanal sobre prompts utiles",
    "reel corto mostrando un demo de la app",
]
path = build_batch_file(ideas)
print(f"Archivo de batch listo en: {path}")
