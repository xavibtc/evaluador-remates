# Evaluador de remates judiciales

Web privada para evaluar rápido si un remate judicial en Colombia vale la pena. Usa la API de Claude (Opus 5.5) con tu clave y la misma calculadora del sistema de skills (`lib/calc.ts`, idéntica a `remate_calc.py`; los tests lo comprueban).

## Qué hace
0. **Subes el aviso, el certificado o el expediente completo** (varios PDF, escaneados o no). Cada PDF se divide en bloques de 40 páginas y un indexador dice qué documento hay en qué páginas, y qué falta (publicación, certificado de menos de un mes, avalúo, informe del secuestre).
1. **Filtro rápido** (≈ USD 0.50–1.50): lee el aviso, revisa el art. 450, busca la publicación en la Rama Judicial y estima el margen. Dice "NO SEGUIR" si la fecha pasó, está fuera de zona o el 40% no cabe en el presupuesto.
2. **Análisis completo** (≈ USD 4–10): dos lecturas independientes del certificado, estudio de mercado con comparables citados, calculadora en código y un **verificador independiente** que comprueba cada dato contra los documentos. Sale un informe con semáforo (🔴 NO PARTICIPAR / 🟡 SOLO SI… / 🟢 APTO, sujeto al abogado) y el costo real del caso.

Nada se envía ni se paga desde aquí. Los costos son estimados; la web muestra el real de cada caso.

## Ponerla en línea (una vez, ~10 minutos)
1. **Clave de API:** entra a [console.anthropic.com](https://console.anthropic.com) con tu cuenta → *API Keys* → *Create key*. Cópiala (empieza por `sk-ant-`). Revisa en *Billing* que tengas crédito.
2. **Vercel:** entra a [vercel.com](https://vercel.com) con tu GitHub → *Add New… → Project* → importa `evaluador-remates`.
3. Antes de *Deploy*, en *Environment Variables* agrega:
   - `ANTHROPIC_API_KEY` = tu clave
   - `APP_PASSWORD` = una contraseña larga para ti y tu papá
4. **Almacenamiento:** en el proyecto, *Storage → Create Database → Blob* (si pregunta, acceso **Private**) y conéctalo al proyecto. Vercel agrega `BLOB_READ_WRITE_TOKEN` solo. Los archivos se borran del almacenamiento apenas se pasan a Claude; en Claude se borran solos a los 14 días.
5. *Deploy*. Vercel te da un enlace `https://evaluador-remates-xxxx.vercel.app`. Compártelo con tu papá junto con la contraseña.
6. Recomendado: en la consola de Anthropic pon un límite de gasto mensual (*Limits*).

## Límites conocidos
- Archivos de hasta 450 MB cada uno. Expedientes de cientos de páginas cuestan más (cada bloque de 40 páginas se lee al indexar y otra vez si un especialista lo necesita).
- Cada paso tiene 5 minutos como máximo.
- El caso queda guardado en el navegador donde lo hiciste (no en el servidor): descarga el informe al terminar.
- No consulta todavía la Consulta de Procesos (pendiente: Apify).

## Desarrollo
```
npm install
npm test          # calculadora
cp .env.example .env.local   # y llena las dos variables
npm run dev
```
