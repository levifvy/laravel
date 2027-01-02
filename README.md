# Pitch_Bracket_Football

[![Tests](https://github.com/levifvy/Pitch_Bracket_Football/actions/workflows/tests.yml/badge.svg)](https://github.com/levifvy/Pitch_Bracket_Football/actions/workflows/tests.yml)
![PHP 8.4+](https://img.shields.io/badge/PHP-8.4%2B-777BB4?logo=php&logoColor=white)
![Laravel 13](https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

Aplicación web para organizar competiciones de fútbol: categorías, equipos, jugadores, partidos y resultados. La clasificación se calcula sola a partir de los resultados guardados.

La interfaz está en inglés.

![Clasificación general de los equipos](docs/img/resultados.jpg)

## Contenido

- [Funciones](#funciones)
- [Tecnologías](#tecnologías)
- [Instalación](#instalación)
- [Configuración](#configuración)
- [Permisos](#permisos)
- [Puntuación](#puntuación)
- [Imágenes](#imágenes)
- [API de noticias](#api-de-noticias)
- [Despliegue](#despliegue)
- [Desarrollo](#desarrollo)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Licencia](#licencia)

## Funciones

- **Partidos:** se programan por categoría, con fecha y campo, y se ven en mosaico o en lista. Se filtran por categoría y estado.
- **Marcador:** cada partido tiene marcador, panel de tiempos en directo y estadísticas de los jugadores que participaron.
- **Resultados:** clasificación general, por categoría, por equipo y por jugador, de la liga o del evento que se elija.
- **Eventos:** campeonatos con equipos de la aplicación o ficticios, partidos simulados y clasificación general y por campeonato. Puede haber varios a la vez, y un mismo equipo puede jugar en todos.
- **Desempates:** partido de desempate con prórroga opcional y penaltis, o sorteo, cuando un campeonato acaba igualado.
- **Pantalla para el público:** marcador a pantalla completa para un monitor, con el tiempo, los jugadores en el campo y avisos de goles, faltas y tarjetas.
- **Registro del partido:** quién marcó, cometió cada falta o recibió cada tarjeta, con fecha, hora y minuto.
- **Incidencias:** goles y tarjetas anulados, penaltis, lesiones, expulsión del cuerpo técnico, partidos suspendidos e incomparecencias.
- **Méritos de los jugadores:** clasificación por puntos de mérito, con filtros por categoría y posición.
- **Imágenes:** foto de cada jugador y escudo de cada equipo.
- **Buscador general:** encuentra equipos, categorías, jugadores y partidos.
- **Tema claro u oscuro:** sigue al del sistema hasta que se elige uno.
- **Diseño adaptable** a móvil, tableta y escritorio.

| Resultado de un partido | Partidos en mosaico, tema oscuro |
| --- | --- |
| ![Marcador y estadísticas de un partido](docs/img/partido.jpg) | ![Partidos en mosaico con el tema oscuro](docs/img/partidos-tema-oscuro.jpg) |

## Tecnologías

| Parte | Herramientas |
| --- | --- |
| Servidor | PHP 8.4 o posterior, Laravel 13, Laravel Sanctum |
| Interfaz | Blade, Tailwind CSS 4, Alpine.js, Vite 8 |
| Base de datos | MySQL 8.4, PostgreSQL 17 o SQLite |
| Calidad | PHPUnit 13, Laravel Pint, GitHub Actions |

## Instalación

Necesitas [PHP 8.4 o posterior](https://www.php.net/downloads), [Composer](https://getcomposer.org/download/) y Git. Los estilos ya están compilados en el repositorio, así que Node.js solo hace falta para modificarlos.

1. Descarga el proyecto e instala las dependencias:

   ```bash
   git clone https://github.com/levifvy/Pitch_Bracket_Football.git
   cd Pitch_Bracket_Football
   composer install
   ```

2. Crea la configuración y la clave de la aplicación:

   ```bash
   cp .env.example .env
   php artisan key:generate
   ```

3. Configura la base de datos en `.env`, con una de estas dos opciones:

   - **SQLite**, la más sencilla para probar. Cambia `DB_CONNECTION=mysql` por `DB_CONNECTION=sqlite`, borra la línea `DB_DATABASE` y crea el archivo:

     ```bash
     php -r "touch('database/database.sqlite');"
     ```

   - **MySQL**. Crea una base de datos vacía y rellena `DB_DATABASE`, `DB_USERNAME` y `DB_PASSWORD`.

4. Crea las tablas y arranca la aplicación:

   ```bash
   php artisan migrate
   php artisan serve
   ```

5. Abre <http://127.0.0.1:8000>, regístrate y, si quieres gestionarlo todo, [hazte administrador](#permisos).

Para empezar con datos de ejemplo, ejecuta `php artisan migrate --seed` en el paso 4. No lo uses en producción: crea usuarios de prueba.

## Configuración

Estas son las variables de `.env` que conviene revisar:

| Variable | Para qué sirve |
| --- | --- |
| `APP_URL` | Dirección pública de la aplicación |
| `APP_TIMEZONE` | Zona horaria de los partidos. Si no se indica, `Europe/Madrid` |
| `DB_*` | Conexión con la base de datos |
| `MAIL_*` | Servidor que envía los mensajes del formulario de contacto y los de recuperación de contraseña |
| `TRUSTED_PROXIES` | IP de los proxies de confianza, si la aplicación está detrás de un balanceador |

La dirección que recibe los mensajes de contacto se define en `app/Http/Controllers/ContactUsController.php`. Cámbiala si despliegas tu propia copia.

En producción, usa `APP_ENV=production` y `APP_DEBUG=false`. La aplicación solo responde en el dominio de `APP_URL` y sus subdominios.

## Permisos

| Quién | Qué puede hacer |
| --- | --- |
| Visitante | Consultar equipos y clasificaciones, y buscar equipos y categorías |
| Usuario registrado | Además, ver jugadores, partidos y categorías, crear categorías y equipos, y crear partidos y guardar sus resultados en las categorías sin creador |
| Creador de una categoría | Organizar sus partidos y guardar sus resultados |
| Creador de un evento | Añadir equipos a sus campeonatos, simularlos y guardar sus resultados |
| Creador de un equipo | Editarlo, gestionar sus jugadores y retirarlo de los campeonatos en los que aún no ha jugado |
| Administrador | Gestionarlo todo, también lo que no tiene creador |

Para nombrar administrador a un usuario registrado:

```bash
php artisan user:admin correo@ejemplo.com
```

Añade `--revoke` para quitarle el permiso.

## Puntuación

| Suceso | Puntos |
| --- | ---: |
| Victoria | +10 |
| Gol | +5 |
| Empate | 0 |
| Falta cometida | −2 |
| Tarjeta amarilla | −3 |
| Tarjeta roja | −4 |
| Derrota | −10 |

La puntuación de un equipo es la suma de sus resultados. Los empates en la tabla se resuelven por número de goles.

Además, la aplicación comprueba que:

- Los dos equipos sean distintos y de la misma categoría.
- Pasen al menos dos horas entre los partidos de un mismo equipo.
- Un partido con resultado no quede en el futuro: al empezar antes de lo previsto, su fecha pasa a ser la actual.
- Un jugador no tenga más tarjetas de las posibles ni sucesos después de su expulsión.

### Registro del partido

En la página del partido, el botón principal cambia según el momento: **Start**, **Pause** y **Resume**. Al lado, **Finish** termina el partido y guarda el resultado. El panel muestra la hora real de inicio, cada pausa, la hora del final y el tiempo jugado sin las pausas, que sigue contando aunque se cierre la página.

**Match log** anota goles, goles en propia puerta, faltas y tarjetas, con su jugador. Solo se puede anotar algo sin jugador si el equipo aún no tiene ninguno. Durante el partido, la hora exacta se guarda sola; si algo se olvidó, **Did it happen earlier?** permite indicar su minuto. Al terminar, o si el partido se jugó sin cronómetro, se indica el minuto.

- El marcador y los cuadros de cada equipo son la suma de lo anotado. Quien tenga abierta la página de un partido en juego los ve cambiar en unos segundos.
- La clasificación cambia al pulsar **Finish**. Después, si se añaden o borran sucesos, el resultado los sigue.
- En los resultados guardados a mano con versiones anteriores, los sucesos nuevos primero explican las cifras existentes y solo las aumentan si las superan.
- Al terminar, en **Players** se marca quién jugó y su valoración.
- Un gol en propia puerta suma al rival y no cuenta como gol del jugador.
- Un jugador puede recibir hasta dos amarillas y una roja, y no puede tener sucesos posteriores a su expulsión.

### Pantalla para el público

**Public screen**, en la página del partido, abre en otra pestaña un marcador pensado para verse de lejos. Llévala al monitor y pulsa **Full screen**, que aparece al mover el ratón.

- Muestra los equipos, el marcador, el tiempo jugado, el estado del partido y cuántos jugadores quedan en cada equipo. Se actualiza sola cada dos segundos.
- Cada gol, falta, tarjeta o anulación aparece unos segundos en la parte inferior, con su autor, su equipo y el minuto.
- Los jugadores son los del formato del campeonato, u 11 si la categoría no lo indica, menos los expulsados. La expulsión del cuerpo técnico no resta.
- El monitor puede estar en otro equipo: basta con abrir allí el mismo enlace, sin iniciar sesión. Quien tenga el enlace ve los nombres de los jugadores que aparezcan en él. Solo lo ve en la página quien puede guardar el resultado.

### Incidencias

| Qué ha pasado | Qué hacer |
| --- | --- |
| El árbitro anula un gol, una falta o una tarjeta | **Annul**, en su línea del registro, y el motivo. Sigue a la vista, tachado, pero no cuenta. **Make it count again** lo deshace |
| Se anotó algo por error | La papelera de su línea lo borra |
| Segunda amarilla | Basta con anotarla: la roja se añade sola, y desaparece si se anula o se borra una de las dos amarillas |
| Expulsión directa | **Red card** y el jugador |
| Expulsión de alguien del cuerpo técnico | **Coach sent off** y la última opción de la lista de su equipo. No suma puntos |
| Penalti marcado o fallado, o lesión | Están en **Less common**. El penalti marcado cuenta como gol; los otros dos solo quedan anotados |
| Lluvia, falta de luz, lesión grave o altercados | **Suspend**, debajo del reloj. **Resume** continúa el partido, aunque sea otro día, y **Finish** lo deja como está |
| Un equipo no se presenta, abandona o alinea a quien no puede | **Award the match**, debajo del reloj, también con el partido terminado. El otro gana 3-0, o con su resultado si ganaba por más. Se deshace con **Delete result** |

### Mérito de los jugadores

Cada partido suma al jugador los puntos de sus goles, faltas y tarjetas, con los mismos valores de la tabla anterior. Además:

| Suceso | Puntos |
| --- | ---: |
| Partido ganado | +3 |
| Partido empatado | +1 |
| Valoración del 1 al 10 (opcional) | La nota menos 5 |

La valoración la pone quien guarda el resultado, y permite que también destaquen defensas y porteros. Solo cuentan los partidos en los que se marca que el jugador participó.

## Eventos y simulación

**Events → New event** crea un evento con sus campeonatos. Propone tres, Básica, Regular y Profesional, y se pueden quitar o añadir más hasta un total de seis. En cada uno se elige:

- El número de jugadores por equipo: 5, 6, 7, 8 u 11. Cada equipo tiene además suplentes.
- Los equipos, de 6 a 10. Pueden ser equipos que ya existen, equipos nuevos o una mezcla. Para los nuevos se proponen nombres inspirados en lugares de España, y se pueden cambiar.
- Si los equipos se enfrentan una vez o a ida y vuelta.

Un equipo puede jugar varios campeonatos de varios eventos sin dejar su categoría. Después de crear el evento, se añaden o se retiran equipos desde **Manage teams**, en la página del evento, o desde la página del equipo:

- Si no se ha jugado ni cambiado ningún partido, el calendario se rehace con los equipos que hay.
- Si no, se conserva, y los equipos nuevos juegan sus partidos después de la última jornada.
- Un equipo que ya ha jugado no se puede retirar sin borrar antes sus resultados.
- El calendario evita que un equipo tenga dos partidos a la vez en campeonatos distintos.

Los jugadores de los equipos nuevos, sus posiciones y el calendario se generan solos. La simulación juega la siguiente jornada o todas, y anota cada gol, falta y tarjeta en el registro del partido. Influyen la fuerza de cada equipo, el campo propio, la posición de los jugadores y el formato: con menos jugadores, los partidos son más cortos y tienen más goles. Solo se simulan partidos cuya fecha ya ha pasado.

Las clasificaciones de un evento usan los puntos habituales: 3 por victoria y 1 por empate. Si hay igualdad, deciden la diferencia de goles, los goles a favor, los partidos entre los equipos igualados y las tarjetas. Si los equipos no han jugado el mismo número de partidos, la general se ordena por puntos por partido.

### Desempates

Si al acabar el calendario los primeros de un campeonato están igualados en todo, su página muestra **Title undecided** en lugar de un campeón. El organizador tiene dos opciones:

- **Create tiebreak** crea el partido de desempate en la fecha elegida, con prórroga o sin ella. Si acaba en empate, al terminarlo se guardan los penaltis, que deciden el ganador. Con tres equipos o más, los emparejamientos se sortean, si son impares uno pasa sin jugar, y se crea otra ronda hasta que quede uno.
- **Draw lots** decide el título al azar, por si el desempate no se puede jugar. Queda a la vista quién hizo el sorteo y cuándo, y no se puede repetir.

El desempate no suma puntos ni goles en las clasificaciones ni en los totales de los equipos, pero sí cuenta para el mérito de sus jugadores. Si después se corrige un resultado y cambia quiénes están igualados, el título se vuelve a calcular y la página avisa de los desempates que ya no cuentan.

**Simulate all** juega también los desempates, si ha pasado tiempo suficiente desde el último partido. **Delete results** los borra, junto con el sorteo.

En **Results**, el selector **Show the results of** muestra solo un evento en las cuatro pestañas. Los eventos propios salen primero. El botón **Results** de la página del evento lleva ahí directamente.

Los eventos no cambian las clasificaciones, las listas ni los totales del resto de la aplicación.

## Imágenes

Se aceptan JPG, PNG y WebP. El navegador las reduce a 800 píxeles antes de enviarlas, así que se pueden elegir fotos grandes. Se guardan en `storage/app/images`: inclúyela en tus copias de seguridad. Los escudos son públicos; las fotos de los jugadores solo las ven los usuarios registrados.

## API de noticias

`POST /api/news` guarda una noticia en la base de datos. La aplicación ya no tiene una página que las muestre. Requiere un token de Laravel Sanctum en la cabecera `Authorization: Bearer <token>`.

| Campo | Obligatorio | Formato |
| --- | :---: | --- |
| `title` | Sí | Texto, hasta 255 caracteres |
| `content` | Sí | Texto |
| `source` | Sí | Texto, hasta 255 caracteres |
| `url` | Sí | URL que no se haya publicado antes |
| `published_at` | No | Fecha |

## Despliegue

`render.yaml` publica la aplicación con los planes gratuitos de [Render](https://render.com/docs/free), que la ejecuta, y [Neon](https://neon.com/docs/introduction/plans), que guarda la base de datos y las imágenes.

1. En Neon, crea un proyecto en la región **AWS Europe Central 1 (Frankfurt)**. Crea en él un *bucket* privado para las imágenes y una credencial de almacenamiento con permiso de lectura y escritura.
2. En Render, elige **New > Blueprint** y este repositorio. Rellena los valores que pide:

   | Variable | Valor |
   | --- | --- |
   | `DB_URL` | Cadena de conexión de Neon, sin *connection pooling* |
   | `AWS_ENDPOINT` | Dirección del almacenamiento de Neon |
   | `AWS_BUCKET` | Nombre del *bucket* |
   | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Credencial de almacenamiento |

3. Regístrate en la web publicada. Para ser administrador, ejecuta en el **SQL Editor** de Neon:

   ```sql
   UPDATE users SET is_admin = true WHERE email = 'correo@ejemplo.com';
   ```

Cada cambio que llega a `main` se publica solo cuando pasan las pruebas. Al arrancar se ejecutan las migraciones pendientes, que conservan los datos.

Ten en cuenta los límites gratuitos:

- Tras 15 minutos sin visitas, la aplicación se detiene. La siguiente visita tarda alrededor de un minuto.
- Render permite 750 horas al mes entre todos los servicios gratuitos de la cuenta.
- Neon ofrece 1 GB para la base de datos y 5 GB para las imágenes, y puede borrar los proyectos que pasen más de 90 días sin actividad.
- `MAIL_MAILER=log` no envía correos: ni los del formulario de contacto ni los de recuperación de contraseña. Para enviarlos, configura las variables `MAIL_*` con un servidor que acepte el puerto 2525, porque Render bloquea los puertos 25, 465 y 587.

## Desarrollo

Ejecuta los tests, que usan una base de datos SQLite en memoria:

```bash
php vendor/bin/phpunit
```

GitHub Actions los repite con MySQL 8.4 en PHP 8.4 y 8.6 en cada pull request y en cada cambio de `main`.

Para modificar los estilos o el JavaScript necesitas Node.js:

```bash
npm ci
npm run dev
```

Antes de confirmar los cambios, ejecuta `npm run build` e incluye `public/build` en el commit.

### Cómo contribuir

1. Crea una rama a partir de `main`.
2. Añade tests para lo que cambies y comprueba que pasan todos.
3. Abre un pull request que explique qué cambia y por qué.

## Estructura del proyecto

```text
app/
├── Console/Commands/    Comando para nombrar administradores
├── Http/Controllers/    Páginas y validaciones
├── Models/              Datos, puntuación y clasificación
└── Providers/           Permisos (AuthServiceProvider) y ajustes de arranque
bootstrap/               Rutas, middleware y providers que carga la aplicación
database/                Migraciones y datos de ejemplo
resources/
├── css/ y js/           Tema, estilos y comportamiento
└── views/               Plantillas Blade
routes/                  Rutas de la web y de la API
tests/                   Tests automáticos
```

## Licencia

Distribuido bajo la [licencia MIT](LICENSE).
