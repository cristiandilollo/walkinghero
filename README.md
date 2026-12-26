# WalkHero 3D — versión 0.7

## Nuevo en 0.7
- Enemigos por nivel, hechizos (botón o tecla F), 5 vidas, una poción por nivel, camino ancho y héroe enano.

## Nuevo en 0.6
- Niveles de 500 m con 4 mundos, héroe hechicero, obstáculos encantados, retroceso y audio corregido en iPhone.

## Nuevo en 0.5
- Estilo anime (colores planos y contornos), héroe scout de pelo largo y trote automático.

## Nuevo en 0.4
- Salto (botón o espacio), troncos para saltar y monedas en altura.
- Sonidos de salto, pasos, golpe y monedas, música suave y botón para silenciar.
- Cielo, nubes, montañas, flores, texturas, mejores sombras y partículas.
- Controles de teclado (flechas o WASD).

## Novedades
- Personaje 3D con rostro, pelo, mochila y extremidades articuladas.
- Cámara de seguimiento en tercera persona.
- Sendero, árboles, rocas y entorno con niebla/iluminación.
- Monedas coleccionables que suman 15 XP.
- GPS registra distancia aproximada para el juego y mueve al personaje a lo largo del sendero.
- Progreso local: XP, monedas y distancia.

## Publicar en GitHub Pages
Reemplazá los archivos de la carpeta `walkinghero` del repositorio por estos archivos (manteniendo la carpeta raíz del sitio), hacé commit y push. Esperá a que GitHub Pages termine el deploy y recargá la web en Safari.

Si la app ya estaba agregada a la pantalla de inicio, cerrala completamente y volvé a abrirla. Si sigue mostrando la versión anterior, recargá la página en Safari; el service worker puede tardar en actualizar.

## Límites
- GPS requiere HTTPS y permiso de ubicación.
- El GPS mide desplazamiento aproximado, no verifica pasos.
- No se escribe actividad en Apple Salud.
- El joystick solo mueve el personaje dentro del juego.
- Three.js se descarga desde jsDelivr; la primera carga requiere Internet.
