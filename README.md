# ParkingFree

Puzles originales de aparcamiento en un tablero de 6 × 6. El coche rojo debe cruzar la salida derecha. El tutorial «Cómo jugar» guía los tres primeros desplazamientos en un tablero independiente.

## Inicio

Usa Node.js 24 y npm. El catálogo verificado ya está incluido.

```sh
npm ci
npm run dev
```

Para probar la aplicación instalable, ejecuta `npm run build` y luego `npm run preview`. Sirve el contenido de `dist/` desde la raíz de un origen HTTPS o localhost. La instalación del service worker necesita una primera visita con conexión. Workbox precarga los archivos para jugar sin red y React solo solicita y decodifica el paquete de la partida elegida. Una versión en espera se activa desde el menú principal. IndexedDB se conserva entre versiones en el mismo origen. Borrar los datos del sitio borra las partidas.

## Juego

- Jugar abre el primer nivel pendiente. Continuar recupera la partida activa. Empezar otro nivel sustituye esa partida. Los récords se conservan. El tutorial no sustituye la partida.
- Niveles permite elegir dificultad y navegar en grupos de 25. Juego libre sortea únicamente niveles pendientes de la dificultad elegida.
- Arrastra con el dedo o el ratón. Un desplazamiento de varias casillas cuenta una vez. Al despejar el pasillo, arrastra el rojo más allá del borde derecho.
- Con teclado, Q y E seleccionan vehículos. Las flechas desplazan una casilla o sacan el coche si tiene el camino libre. Para recorrer varias casillas, pulsa Intro, ajusta la posición con las flechas y confirma con Intro. Z deshace, Y rehace, H pide una pista y Escape abre la pausa.
- En mando estándar, LB y RB seleccionan. La cruceta y el joystick izquierdo desplazan. A activa y confirma el modo de precisión. X deshace, Y pide pista y Start pausa. En menús usa la cruceta para recorrer botones y A para aceptar.
- Una pista muestra dirección y distancia desde el estado actual. Intro o A ejecutan la pista. Hay tres por intento. Deshacer conserva el consumo de pistas. Reiniciar abre un intento nuevo.
- Tres estrellas requieren el óptimo. Dos admiten hasta el óptimo más el 30 % redondeado hacia arriba. Cada pista rebaja en una estrella el máximo hasta una. Se conserva el mejor resultado de cada métrica por separado. El tiempo es informativo.

## Catálogo v1

| Dificultad | Niveles | Mínimos observados |
| --- | ---: | ---: |
| Principiante | 2.000 | 3–4 |
| Fácil | 2.000 | 5–6 |
| Normal | 2.000 | 7–9 |
| Difícil | 2.000 | 10–13 |
| Experto | 2.000 | 14–17 |
| Maestro | 2.000 | 18–40 |

`npm run generate` regenera los 120 paquetes de 100 tableros con la semilla 291245 y ejecuta la verificación. `npm run verify` solo lee los paquetes y vuelve a emitir [verification.json](verification.json) con su huella SHA-256, totales y distribución de mínimos. Ambos comandos se ejecutan en Node.js.

El generador ensambla posiciones con salida libre y reutiliza componentes resolubles para explorar variaciones. Recorre movimientos legales reversibles y descarta componentes con más de 1.500 estados para mantener acotado el coste de las pistas. Una BFS desde todos los estados con salida libre calcula distancias incluyendo el último movimiento. Dentro de un componente se aceptan hasta siete posiciones que difieran como mínimo en cuatro vehículos. El orden prioriza el mínimo y desempata por vehículos indirectos, desplazamientos repetidos y ocupación. Estos dos primeros indicadores se miden sobre una solución óptima concreta.

La verificación vuelve a resolver cada tablero desde cero con BFS, reproduce cada movimiento, comprueba los límites de dificultad y el orden y rechaza duplicados. La clave canónica fija el objetivo y ordena los demás vehículos por geometría. En esta cuadrícula solo la identidad conserva la salida de la tercera fila derecha. La reflexión horizontal la llevaría a la cuarta fila.

El identificador permanente en v1 es el índice de dificultad por 2.000 más el índice local, ambos desde cero. El fichero `public/levels/d-p.json` guarda filas con código, mínimo y desempate. Cada carácter del código identifica la celda inicial más 36 si mide tres casillas, más 72 si es vertical, con desplazamiento Unicode 35. El primer carácter representa el objetivo. Para ampliar el catálogo, conserva la asignación v1 o migra los identificadores antes de cambiar el orden.

## Arquitectura y pruebas

- `src/engine.ts` contiene las reglas, el códec, la puntuación y el solucionador. `scripts/catalog.ts` genera y verifica los niveles sin React.
- `src/store.ts` gestiona el historial con Zustand y guarda ajustes, resultados y partida con Dexie. Una copia temporal en localStorage protege el último movimiento durante una recarga.
- `src/Board.tsx` dibuja el tablero y los vehículos SVG. `src/themes.ts` configura las ocho paletas. `src/controls.ts` adapta teclado y Gamepad API. Motion anima los movimientos y Web Audio sintetiza efectos locales.
- `npm test` ejecuta las pruebas de Vitest con IndexedDB en memoria. `npm run lint` ejecuta Oxlint.
- Instala Chromium con `npx playwright install chromium` si falta y ejecuta `npm run test:ui`. La prueba levanta una vista previa local en el puerto 4195 y comprueba la interfaz a 390 × 844, 844 × 390 y 768 × 1024, gestos táctiles, ratón, recuperación sin red, resultados, juego libre, teclado y un mando simulado. Las capturas se escriben en /tmp/pf-*.png. La prueba no certifica el hardware de Steam Deck.

## Analítica agregada

Analítica de juego: contamos aperturas, acciones y resultados agregados, además del tipo de dispositivo y navegador. No guardamos tu IP, User-Agent completo ni identificadores en la analítica, ni usamos cookies de medición. Respetamos DNT y GPC del navegador. Los eventos solo se envían desde el dominio HTTPS oficial; la red o el bloqueador de privacidad nunca impiden jugar. No se mide a personas únicas.
