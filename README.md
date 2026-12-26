# WalkHero 3D — prototipo PWA

## Qué incluye
- Escenario 3D y personaje con animación de caminata.
- Joystick táctil para mover al personaje en modo juego.
- Modo GPS con permiso del navegador, medición aproximada de distancia y guardado local de XP/progreso.
- Interfaz adaptable a iPhone.

## Importante
- El GPS necesita que la app esté publicada en una dirección HTTPS y que el usuario autorice la ubicación.
- El GPS no demuestra que una persona haya caminado ni genera pasos en Apple Salud. El modo GPS de este prototipo solo mide cambios de ubicación para el juego.
- El joystick mueve al personaje dentro del juego, pero no crea actividad física.
- Este prototipo no se integra con HealthKit. Una PWA no puede escribir datos en Apple Salud.

## Cómo probarlo gratis
1. Subí el contenido de esta carpeta a un repositorio público de GitHub.
2. En el repositorio, abrí Settings → Pages.
3. En "Build and deployment", elegí "Deploy from a branch", rama `main`, carpeta `/root`, y guardá.
4. Esperá a que GitHub Pages publique la URL HTTPS.
5. Abrí esa URL en Safari del iPhone → botón Compartir → "Agregar a pantalla de inicio".

El módulo Three.js se carga desde jsDelivr, por lo que la primera carga necesita conexión a Internet.

## Siguiente etapa
Mejorar el modelo 3D, añadir objetivos/coleccionables y probar la precisión del GPS en exteriores.
