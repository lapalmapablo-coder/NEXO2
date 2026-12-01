# NEXO · Sistema DNDO (prototipo)

Prototipo de sistema para la Dirección Nacional de Diseño Organizacional que integra tres secciones:

- **Revisión**: control de cambios de los Anexos II y IV con las jurisdicciones.
- **Control Cruzado**: cruce de los Anexos I a V y conteo de organigramas.
- **Verificación de organigramas**: organigramas en PowerPoint contra la BIME (solo administrador).

Es una versión de demostración: los usuarios, los criterios y el historial se guardan en el navegador de cada computadora. No usa servidor ni base de datos.

## Cómo abrirlo

Se publica como sitio estático (por ejemplo, con GitHub Pages) y se abre `index.html`.

Cuentas de prueba:

| Rol | Usuario | Contraseña |
| --- | --- | --- |
| Administrador | admin | Admin2026 |
| Analista DNDO | analista | Analista2026 |
| Jurisdicción | jurisdiccion | Jurisdiccion2026 |

Para la demostración, ingresar como administrador y tocar **Cargar datos de ejemplo** en Inicio. Los datos de ejemplo son ficticios.

## Archivos

| Archivo | Qué es |
| --- | --- |
| `index.html` | Ingreso, menú, historial, criterios, usuarios y auditoría |
| `nexo-comun.js` | Funciones comunes: sesión, criterios, historial e informes Word |
| `demo-nexo.js` | Datos de ejemplo para la demostración |
| `nexo.html` | Sección Revisión |
| `cc.html` | Sección Control Cruzado |
| `verificador/` | Sección Verificación de organigramas |

Las librerías (JSZip, ExcelJS, SheetJS) se cargan desde cdnjs, así que hace falta conexión a internet.
