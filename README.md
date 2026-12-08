# Ranking Padel

Aplicacion estatica para publicar el ranking de padel del grupo en GitHub Pages. La web es solo de consulta: nadie puede editar resultados desde el navegador.

## Como se actualiza

Solo puede cambiar la liga quien tenga permiso de escritura en el repositorio de GitHub.

1. Edita `data/resultados.csv` desde GitHub, el movil o tu ordenador.
2. Sube el cambio:

```sh
git add data/resultados.csv
git commit -m "Actualiza resultados"
git push
```

GitHub Actions genera `public/league.json`, comprueba los datos y publica la web automaticamente en GitHub Pages.

Si quieres comprobarlo antes de subir:

```sh
npm run apply:results
npm run validate:data
```

## Escribir resultados en resultados.csv

Cada fila es un partido. Lo normal es tocar solo estas columnas:

- `status`: `pending`, `completed` o `postponed`.
- `winnerTeam`: `1` si gana la pareja izquierda, `2` si gana la derecha.
- `sets`: formato corto, por ejemplo `6-4 7-5`.
- `postponedNote`: solo si esta aplazado.

Partido pendiente:

```csv
m_1_2,pending,,,,,Pista 2
```

Gana la pareja 1 por 6-4 y 6-3:

```csv
m_1_2,completed,1,"6-4 6-3",,,Pista 2
```

Gana la pareja 2 en tres sets:

```csv
m_1_2,completed,2,"6-4 3-6 4-6",,,Pista 2
```

Partido aplazado:

```csv
m_1_2,postponed,,,,Pendiente de nueva fecha,Pista 2
```

No cambies los `id`: son el enlace entre tu tabla y el calendario final.

## Actualizar desde el movil

Puedes publicar un resultado sin ordenador desde GitHub:

1. Abre el repositorio en la app o web de GitHub.
2. Entra en **Actions**.
3. Abre **Actualizar resultado**.
4. Pulsa **Run workflow**.
5. Rellena los campos:

```text
match_id: m_1_2
status: completed
winner_team: 1
sets: 6-4 7-5
played_date:
postponed_note:
court: Pista 2
```

Para aplazar un partido:

```text
match_id: m_4_2
status: postponed
winner_team:
sets:
postponed_note: Pendiente de fecha
court:
```

GitHub actualiza `data/resultados.csv`, genera `public/league.json`, valida los datos y publica la web.

## Publicacion inicial

```sh
git init
git add .
git commit -m "Primera version"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/ranking-padel.git
git push -u origin main
```

En GitHub activa **Settings -> Pages -> Build and deployment -> Source -> GitHub Actions**.

## Seguridad

La web es publica y de solo lectura. Los cambios de resultados requieren acceso de escritura al repositorio; no hay claves API ni credenciales en el navegador.

- Actions usa permisos por trabajo, acciones fijadas por SHA y credenciales de Git disponibles solo en el paso de guardado. La actualizacion manual solo se ejecuta en la rama principal.
- Las dependencias se instalan sin scripts automaticos. El despliegue comprueba `npm audit --audit-level=high`; Dependabot propone actualizaciones semanales de npm y Actions, sin fusion automatica.
- La compilacion incorpora una Content Security Policy: scripts y conexiones del mismo origen, sin scripts inline, objetos, formularios ni marcos. Se permiten Google Fonts y estilos inline necesarios para React y las animaciones.
- Los datos se validan antes de publicar y al leerlos. Las fotos deben estar en `fotos_ranking`; se rechazan controles de texto, filas CSV duplicadas y entradas de mas de 200 caracteres. La descarga JSON tiene un limite de 128 KiB y 15 segundos.
- El servidor de desarrollo escucha solo en localhost. No lo expongas a Internet.

Comprobaciones: `npm test`, `npm run build` y `npm audit`. Los tests de seguridad ejercitan entradas malformadas en copias temporales, sin modificar los resultados reales.

Limites: GitHub Pages no permite configurar desde este repositorio cabeceras HTTP propias como `frame-ancestors` (proteccion contra incrustacion) o `Permissions-Policy`. La CSP se aplica mediante una etiqueta meta en produccion; no sustituye esas cabeceras. La seguridad de la cuenta GitHub, sus colaboradores y las reglas de rama se administra en GitHub. Una auditoria sin avisos conocidos no garantiza ausencia de vulnerabilidades.

## Desarrollo local

```sh
npm ci
npm run dev
```

Abre `http://localhost:3000`.

Antes de subir cambios de codigo:

```sh
npm test
npm run build
```

## Estructura

- `data/resultados.csv`: tabla comoda para actualizar resultados.
- `public/league.json`: datos publicados del ranking, generados desde el CSV.
- `public/fotos_ranking/`: avatares publicados.
- `src/components/`: interfaz de consulta.
- `src/services/leagueSchema.ts`: validacion del archivo de datos.
- `.github/workflows/deploy.yml`: despliegue automatico en GitHub Pages.
