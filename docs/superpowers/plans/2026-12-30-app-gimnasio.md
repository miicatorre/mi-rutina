# App de gimnasio: plan de construcción

**Objetivo:** app web instalable que genera, guía y registra entrenamientos personales.
**Arquitectura:** módulos ES sin compilación. Datos y reglas puras separados de la interfaz; `localStorage` para guardar.
**Diseño:** `docs/superpowers/specs/2026-12-30-app-gimnasio-design.md`
**Ejecución:** directa en la sesión (el usuario ya dio el visto bueno a construir).

## Restricciones
Español, sin cuenta, sin dependencias, móvil primero, unos 60 ejercicios, cada vídeo verificado con oEmbed.

## Puntos a vigilar (cada uno con prueba)
1. IMC bajo o menor de edad con "perder grasa": no generar plan de pérdida; avisar.
2. Dominada asistida: progresar es bajar los kilos de ayuda.
3. Casa sin material: siempre hay alternativa y sesión.
4. Copia de seguridad corrupta o manipulada: se rechaza sin tocar los datos.
5. App cerrada a mitad de sesión: se retoma con lo registrado.

## Tareas
1. `js/ejercicios.js`: `EJERCICIOS`, `porId(id)`. Prueba: ids y vídeos únicos, fichas completas.
2. `js/plan.js`: `analizar(perfil)`, `generarPlan(perfil, semilla)`, `alternativas(id, motivo, perfil, excluidos)`, `pesoInicial(ej, perfil, reps)`. Pruebas: 1, 3, molestias, tiempo.
3. `js/progreso.js`: `sugerencia(item, perfil, sesiones)`, `unoRM`, `records`, `discosPorLado`. Pruebas: 2, subir, mantener, bajar.
4. `js/datos.js`: `cargar`, `guardar`, `validarCopia`. Pruebas: 4, 5.
5. `index.html`, `css/app.css`, `js/app.js`: Hoy, Plan, Ejercicios, Progreso, Perfil y sesión guiada.
6. `manifest.webmanifest`, `sw.js`, iconos: instalación y uso sin conexión.
7. Comprobar todo el recorrido a 375 px.
