# NEXO · Sistema DNDO (prototipo)

Prototipo de sistema para la Dirección Nacional de Diseño Organizacional que integra tres secciones:

- **Revisión**: control de cambios de los Anexos II y IV con las jurisdicciones.
- **Control Cruzado**: cruce de los Anexos I a V y conteo de organigramas.
- **Verificación de organigramas**: organigramas en PowerPoint contra la BIME (solo administrador).
- **Normoteca**: biblioteca del Relevamiento Normativo (Excel): buscador de normas, ficha de cada una con sus derogaciones, historia por jurisdicción, tablero e informes por período en Word o PDF.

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
| `normoteca.html` | Sección Normoteca (Relevamiento Normativo) |

Las librerías (JSZip, ExcelJS, SheetJS) se cargan desde cdnjs, así que hace falta conexión a internet.

## Normoteca

El administrador carga el Excel del Relevamiento Normativo (hojas «Unificado» y «Detalle por norma») con el botón **Actualizar desde Excel**. Los analistas lo consultan. Los datos quedan guardados en el navegador de esa computadora: **el Excel y sus datos no se suben a este repositorio** (que es público) ni a ningún servidor.
