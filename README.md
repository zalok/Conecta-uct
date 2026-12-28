# Conecta UCT

Conecta UCT es un prototipo de portal estudiantil para la Universidad Católica de Temuco. Su objetivo es reunir en una interfaz pensada para el celular las consultas que acompañan la jornada universitaria y la planificación del semestre.

Por ejemplo, antes de salir a clases puedes revisar tu próximo bloque y ubicar el edificio en el mapa. Al planificar el siguiente semestre, puedes consultar tus notas, revisar qué asignaturas tienes pendientes y explorar cómo influyen los prerrequisitos en tu avance.

## Qué puedes hacer

| Módulo | Funciones |
| --- | --- |
| Inicio y perfil | Consultar el resumen de la jornada y los datos académicos de la cuenta. |
| Horarios | Revisar los bloques de clases por día, sus horas y salas. |
| Notas | Consultar las calificaciones disponibles por asignatura. |
| Mi malla | Explorar asignaturas, créditos y prerrequisitos, y simular rutas para los próximos semestres. |
| Campus | Localizar edificios y salas del campus San Juan Pablo II con ayuda del mapa y las fotografías. |
| Atención docente | Consultar disponibilidad y gestionar solicitudes de atención. |
| Notificaciones | Configurar preferencias de avisos y recordatorios. |

El prototipo también incluye un módulo de evaluación de usabilidad. Permite registrar la experiencia de quienes prueban las tareas y recoger comentarios para mejorar la interfaz.

## Alcance

Conecta UCT combina información académica almacenada con funciones de demostración. El inicio de sesión utiliza cuentas del prototipo y no sincroniza datos con el portal institucional. La simulación de la malla no inscribe asignaturas ni modifica el historial académico.

## Qué contiene el repositorio

- **[Uct-app-web](Uct-app-web/)** contiene la interfaz en Next.js y TypeScript, los componentes de cada módulo, los recursos del mapa y los archivos para instalar la aplicación como PWA.
- **[Uct-app-backend](Uct-app-backend/)** contiene la API, la gestión de sesiones, la integración con Supabase y la lógica de atención docente, notificaciones y evaluación.

## Desarrollo local

Necesitas Bun y un entorno de Supabase con el esquema y las funciones del portal configurados. Usa cuentas de prueba y conserva la configuración privada fuera del repositorio.

Abre una terminal en cada carpeta. Ejecuta `bun install` y después `bun run dev` en ambas. La [interfaz web](http://localhost:3000) usa el puerto 3000 y la API el 3001. Para probar la interfaz desde otro dispositivo, define `DEV_FRONTEND_ORIGIN` en el servidor web con el origen exacto de desarrollo, incluido el puerto.

Para verificar el proyecto, ejecuta `bun run check:auth` en la aplicación web y `bun run check` en el backend.
