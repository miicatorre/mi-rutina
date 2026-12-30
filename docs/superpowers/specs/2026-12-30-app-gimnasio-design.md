# App personal de gimnasio: diseño

Estado: aprobado en el chat el 2026-12-30.

## Intención
App personal que decide qué entrenar según objetivo, edad, altura y peso, guía la sesión con vídeo y descripción, ofrece alternativas (casa / máquina ocupada) y registra pesos. Lectura propuesta del porqué: llegar al gimnasio sin pensar qué toca y ver el progreso.

## Enfoques
- **App web instalable en el móvil (elegido):** iPhone y Android, icono propio. Requiere publicarla en un alojamiento web para instalarla.
- **Nativa de iPhone:** mejor integración con el móvil y Apple Watch, pero instalación más complicada y sin Android.

## Qué hace
- **Perfil:** objetivo (músculo, fuerza, perder grasa, tonificar), edad, altura, peso, sexo opcional, nivel, días, minutos, material y molestias.
- **Plan semanal automático:** objetivo, nivel y días deciden ejercicios, series y repeticiones. Edad y medidas ajustan volumen, descanso, impacto y pesos iniciales orientativos.
- **Hoy:** la sesión que toca y botón para empezar.
- **Sesión guiada:** vídeo, técnica, errores comunes, registro de peso y repeticiones, descanso automático.
- **Cardio:** ritmo continuo, HIIT o Tabata (20/10 × 8), con cronómetro por intervalos. El plan los propone como mucho dos días por semana, desde nivel medio y sin motivos de cautela.
- **Cambiar ejercicio:** "Máquina ocupada" / "Estoy en casa" dan equivalentes del mismo músculo.
- **Progresión:** todas las repeticiones completas, propone subir; varios fallos, bajar.
- **Progreso:** historial, récords, gráficas de cargas y peso corporal.
- **Catálogo:** unos 60 ejercicios, en español.
- **Datos:** en el móvil, sin cuenta, con copia de seguridad exportable e importable.

## Fuera de alcance
Nutrición, funciones sociales, reloj.

## Límites
- Los vídeos son de YouTube insertados: necesitan conexión. El resto funciona sin ella.
- Los pesos y ajustes son orientativos, no consejo médico.

## Decisiones del constructor
- HTML, CSS y JavaScript sin dependencias ni compilación; lógica en módulos puros probados con `node --test`.
- Cada vídeo debe comprobarse (existe y permite inserción) antes de entrar en el catálogo.
- Una sesión a medias se conserva si se cierra la app.
