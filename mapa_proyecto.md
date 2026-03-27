# 🗺️ Mapa de Variables y Funciones: Adagames

Este documento sirve como guía técnica para el equipo sobre el funcionamiento interno de la plataforma de puntuación Adagames.

## 🌟 Esencia del Proyecto
Adagames es un sistema de gestión de tiempo real para competencias de robótica. Permite el registro de equipos, la calificación de rondas eliminatorias (Fase 1) y el seguimiento de la Gran Final (Fase 2), calculando automáticamente los podios basados en eficacia (%) y eficiencia (tiempo).

---

## 📂 Estructura de Datos (JSON)
El archivo `adagames_data.json` almacena un array de objetos `team`. Cada objeto tiene la siguiente estructura:

| Propiedad | Tipo | Descripción |
| :--- | :--- | :--- |
| `id` | String | Timestamp único generado al crear el equipo. |
| `name` | String | Nombre del equipo. |
| `weight` | Float | Peso del robot (g). Factor de desempate final. |
| `phase1` | Object | Contiene `round1`, `round2`, `round3` (arrays de intentos). |
| `phase2` | Array | Intentos de la Gran Final (máximo 5 sugeridos). |
| `suddenDeath` | Object | Almacena `%` y `tiempo` para desempates críticos. |

---

## 🖥️ Backend (`server.py`)
Un servidor HTTP ligero en Python que maneja la persistencia.

### Funciones Principales
- **`do_GET()`**: Endpoint `/api/data`. Lee y sirve el contenido de `adagames_data.json`.
- **`do_POST()`**: Endpoint `/api/data`. Recibe el estado completo del frontend y lo sobreescribe en el archivo JSON para persistencia permanente.

---

## 🎨 Frontend (`index.html` / `AdaGamesDashboard.jsx`)
Construido con React, Tailwind CSS y Lucide Icons.

### Variables de Estado Global (React Hooks)
- `teams`: El "Single Source of Truth". Array con toda la información de la competencia.
- `activeTab`: Controla la navegación entre vistas (`teams`, `phase1`, `phase2`, `leaderboard`).
- `isUpdating`: Ref (`useRef`) para prevenir bucles infinitos durante la sincronización con el servidor.

### Funciones de Utilidad
- **`formatTime(seconds)`**: Formatea segundos a `MM:SS`. Maneja casos de `Infinity` o errores.
- **`getBestAttempt(attempts)`**: Lógica principal de comparación. Un intento es mejor que otro si:
  1. Tiene un % de recorrido mayor.
  2. A igual %, tiene un tiempo menor.

### Manejadores de Eventos (Handlers)
- **`syncRefresh()`**: Consulta la API cada 5 segundos para actualizar la UI si hubo cambios externos.
- **`addTeam(e)`**: Procesa el formulario de registro y genera el ID único.
- **`addAttempt(tid, ph, round, p, t)`**: Inserta un intento en la fase y ronda correspondiente del equipo `tid`.
- **`setSuddenDeath(tid, p, t)`**: Registra la "Muerte Súbita" para resolución de empates en el podio.

---

## 🏆 Lógica de Ranking y Desempates
La plataforma calcula los resultados automáticamente usando `useMemo` para optimizar el rendimiento.

### Fase 1 (Eliminatorias)
1. **Suma de %**: Se suman los mejores porcentajes de las 3 rondas (Max: 300%).
2. **Suma de Tiempos**: En caso de empate en %, gana el menor tiempo total acumulado.

### Fase 2 (Gran Final)
El orden de prioridad para el podio es:
1. **% Mejor Intento Final**: El recorrido más largo en la final.
2. **Tiempo Mejor Intento Final**: El tiempo más rápido en ese recorrido.
3. **Tiempo Acumulado Fase 1**: Desempate basado en la consistencia previa.
4. **Muerte Súbita**: Evaluación manual en pista si persiste el empate.
5. **Peso del Robot**: El robot más ligero gana (premio a la optimización de hardware).

---
> [!TIP]
> Para ver los cambios reflejados en otros dispositivos, asegúrate de que el firewall permita conexiones al puerto 8000.
