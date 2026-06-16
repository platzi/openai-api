import os

from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

response = client.responses.create(
    model="gpt-5.4",
    input="Genera una idea corta para una campana de lanzamiento.",
)

print(response.output_text)

print(response.usage)
