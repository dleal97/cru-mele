# Melé · asistente del CD Córdoba Rugby Unión

Asistente con IA que responde dudas sobre el club: cómo apuntarse, horarios,
próximo partido, cuotas o normas. Cita las fuentes de cada respuesta y consulta
los datos con herramientas en vez de inventarlos. Funciona con modelos
abiertos en local (Ollama), sin coste.

> **Datos ficticios.** El club existe, pero todos los partidos, rivales,
> horarios, cuotas, contactos y textos de este repositorio son inventados.

Proyecto final del máster **AI Expert** de [DevExpert](https://devexpert.io).
Además de la app, el entregable es el arnés de desarrollo con agentes que la
ha construido (ver [AGENTS.md](AGENTS.md)).

## Arranque rápido

Requisitos: Node 22, pnpm 10 y [Ollama](https://ollama.com) con los modelos
`qwen2.5:3b` y `bge-m3` (`ollama pull qwen2.5:3b && ollama pull bge-m3`).

```bash
./init.sh            # instala y verifica (lint, formato, tipos, tests, build)
pnpm rag:index       # indexa la base de conocimiento
pnpm dev             # http://localhost:3000
```

## Estado

El avance feature a feature está en [PROGRESS.md](PROGRESS.md) y
[feature_list.json](feature_list.json).
