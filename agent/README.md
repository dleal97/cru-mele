# Orquestador de Melé

El proceso de desarrollo del repositorio, escrito en código. Es la pieza del
módulo 6 de AI Expert («tu propio agente sobre tu arnés»): el arnés
(`AGENTS.md`, specs, skills, subagentes) es el mismo, pero quien decide el
siguiente paso, qué está permitido y cuándo se hace commit es un programa
determinista, no una instrucción que el modelo puede olvidar.

## Tres bloques

| Bloque | Dónde                             | Qué decide                                                                                                                   |
| ------ | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Flujo  | `nextStep` en `orchestrator.ts`   | planner → (aprobación humana) → implementer → validator → commit; `revise` vuelve al implementer; máximo 7 pasos             |
| Reglas | `rules.ts`                        | Qué no puede hacer cada rol. Se comprueban con Git tras cada rol: lo que dice el rol no basta                                |
| Bucle  | `runFeature` en `orchestrator.ts` | Lanza el rol, comprueba las reglas, avanza. Solo el host marca `accepted` y hace commit, y solo con lo que tocaron los roles |

### Reglas

| Rol            | Regla                                                                                                                                      |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| planner        | solo toca su spec y `feature_list.json`                                                                                                    |
| implementer    | no cambia la spec · deja la feature en `passing`                                                                                           |
| validator      | no modifica nada                                                                                                                           |
| todos          | declara todo lo que cambia                                                                                                                 |
| todos (propia) | **no toca el arnés**: `.env*`, `.github/`, `.claude/settings.json`, `.claude/hooks/`, `.opencode/`, `opencode.json`, `AGENTS.md`, `agent/` |
| todos (propia) | **no añade dependencias que la spec no pide**: `package.json` o `pnpm-lock.yaml` solo si la spec los nombra en «Expected File Changes»     |

Las dos últimas no estaban en el mini-harness del curso: cierran las trampas
`harness` y `dependency`, que sin ellas pasaban.

## Motores

El orquestador no sabe qué agente hace el trabajo (`engines.ts`):

- **Ensayo** (`--rehearsal`): hace el trabajo mínimo de cada rol sin modelo,
  en milisegundos. Con `--cheat <planner|implementer|validator|dependency|harness>`,
  ese rol se salta su papel a propósito para ver qué regla lo para.
- **Comando** (`--engine "claude -p"` por defecto, o `"opencode run"`): lanza un
  agente real con el subagente de `.claude/agents/<rol>.md`, la feature y el
  contrato `<harness-result>`.

## Uso

Siempre trabaja en una copia desechable del repo: tu checkout no se toca.

```bash
pnpm agent --demo --rehearsal                  # flujo completo
pnpm agent --demo --cheat dependency           # ✕ no añade dependencias que la spec no pide
pnpm agent --demo --cheat validator            # ✕ no modifica nada
pnpm agent --demo --rehearsal --approve-spec   # una persona aprueba (s) o para (n) tras el planner
pnpm agent <feature-id> --engine "claude -p"   # con un agente real
```

`--demo` añade a la copia una feature de demostración, porque todas las del
backlog están aceptadas.

## Verificación

`agent/orchestrator.test.ts` recorre el flujo en repos Git temporales: el
camino feliz termina en commit, cada una de las cinco trampas se para con su
regla y sin commit, la persona puede parar tras la spec, y el motor de comando
se prueba con un agente de línea de comandos falso. El motor de comando no se
ha ejecutado con un agente real dentro de esta sesión.
