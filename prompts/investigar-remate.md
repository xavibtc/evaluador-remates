---
name: investigar-remate
description: Úsala cuando Xavier comparta un aviso de remate judicial o pida evaluar de punta a punta si vale la pena participar en un remate en Colombia; coordina las demás skills y un verificador independiente.
---

# Investigar un remate de punta a punta (coordinador)

Esta skill dirige el proceso completo y entrega un veredicto con semáforo. Usa las skills especializadas para cada paso. Su regla central: **ningún dato llega al informe sin que un verificador independiente lo haya comprobado contra el documento original.** Los modelos de lenguaje citan mal las normas colombianas con frecuencia y, cuando se equivocan, tienden a equivocarse igual; por eso el verificador compara contra los documentos, no contra otra opinión.

## Reglas fijas
- Análisis completo por defecto; resumen simple solo si Xavier lo pide. Idioma: el de Xavier. Madre de Xavier = **Grisleda** en todo documento.
- Sigue las plantillas exactamente; cambia solo lo que va entre corchetes.
- Marca **[SUPUESTO]** o **[VERIFICAR]** todo lo no comprobado. Nunca inventes datos, normas ni enlaces.
- **Nunca envíes un correo sin el "sí" explícito de Xavier** (solo borradores en Gmail).
- Normas: cita solo textos guardados en la biblioteca `sistema-remates/normas/` o copiados de una fuente oficial en esta sesión, con enlace y fecha de consulta.
- Números: solo de la calculadora (`oferta-y-riesgo-remate`).
- No evadas bloqueos de sitios web. Nunca muevas dinero. Un abogado revisa antes de consignar el 40%.
- Zona actual: Valle de Aburrá (área metropolitana de Medellín) y Bogotá. Fuera de esa zona, avisa antes de seguir.

## Fase 0. Filtro rápido (antes de gastar en el análisis completo)
Con solo el aviso, responde en 5 líneas:
1. ¿La fecha del remate es futura y hay tiempo para estudiar el expediente y el certificado (idealmente 5 días hábiles o más)?
2. ¿Está en la zona?
3. ¿El 40% del avalúo total cabe en el presupuesto (USD 70,000 a la TRM del día)?
4. ¿Precio mínimo (70%) contra un valor de mercado rápido por $/m² del sector [SUPUESTO]: hay margen aparente de 25% o más?
5. ¿Alguna señal obvia de descarte (cuota parte, derechos de posesión, inmueble rural sin acceso, proceso que no es ejecutivo)?

Si falla 1, 2 o 3, recomienda **NO SEGUIR** y explica por qué. Si 4 o 5 son dudosos, dilo y pregunta si sigue. Si pasa, continúa.

## Fase 1. Organizar el caso
Aplica `organizar-aviso-remate`: datos clave, lista del art. 450, carpeta del caso:
```
<AAAA-MM-DD>_<Ciudad>_<Juzgado>_<radicado corto>/
  01_Aviso/  02_Expediente/  03_Certificados/  04_Mercado/
  05_Oferta-y-riesgo/  06_Postura/  07_Correos/  08_Despues-de-ganar/
  informe-final.md   verificacion.md
```
Busca primero el enlace del expediente en la publicación de la Rama Judicial (micrositio del juzgado, sección Remates, o publicacionesprocesales.ramajudicial.gov.co). Solo si no está, usa `correo-expediente-remate` para dejar un borrador.

## Fase 2. Especialistas (en paralelo cuando se pueda)
Cada especialista recibe solo los documentos que necesita y devuelve hallazgos **con cita exacta** (documento, página o anotación, texto literal).

| Especialista | Skill | Entrada | Salida |
|---|---|---|---|
| Aviso y proceso | `organizar-aviso-remate` | Aviso, expediente, Consulta de Procesos | Datos clave, art. 450 cumplido o no, estado del proceso, banderas |
| Certificado, lectura A | `analisis-certificado-tradicion` | Certificado + aviso + nombre del postor | Anotaciones, qué se cancela y qué sobrevive, riesgo registral y de operación /100 |
| Certificado, lectura B | `analisis-certificado-tradicion` | Lo mismo, en un contexto nuevo y sin ver la lectura A | Igual |
| Mercado | `estudio-mercado-remate` | Dirección, áreas, características | `valor_mercado` {min, prom, max} con comparables citados, liquidez |
| Oferta y riesgo | `oferta-y-riesgo-remate` | Salidas anteriores ya verificadas | Calculadora, veredicto y oferta |

**Si tienes herramienta de subagentes (Claude Code: Agent/Task):** lanza Aviso, Certificado A, Certificado B y Mercado a la vez, cada uno con su skill y solo sus documentos. **Si no la tienes (app de Claude):** hazlos uno tras otro; para la lectura B, vuelve a leer el certificado desde la primera anotación sin mirar tu lectura A, y compara al final.

Si las lecturas A y B del certificado difieren en qué sobrevive al remate o en más de 15 puntos de riesgo, revisa la anotación en disputa contra el texto del folio y la norma, y deja la discrepancia en el informe. Usa el puntaje más alto.

## Fase 3. Verificador independiente (obligatorio)
El verificador recibe **los documentos originales y la lista de datos a comprobar, no las conclusiones ni el razonamiento**. Si hay subagentes, es un subagente nuevo; si no, haz una pasada aparte, dato por dato, con el documento abierto.

Instrucción para el verificador:
```
Eres un verificador. No opines sobre si conviene el remate. Para cada dato de la lista:
1. Búscalo en el documento indicado y copia el texto literal y la página o anotación.
2. Marca: CONFIRMADO (coincide), DIFERENTE (escribe el valor correcto) o NO ENCONTRADO.
3. Para cada norma citada, compárala con el texto guardado en la biblioteca de normas.
   Marca CONFIRMADA, NO COINCIDE o SIN TEXTO GUARDADO.
4. Recalcula a mano: 70% y 40% del avalúo total.
No completes datos que falten. No supongas.
```

Datos que siempre se verifican: radicado, juzgado, fecha y hora del remate, demandante, demandado, matrícula(s), titular en el certificado, avalúo(s), postura mínima, depósito, cuenta de depósito, fecha de expedición del certificado, cada anotación vigente que el análisis diga que sobrevive o se cancela, comparables usados (enlace abre y precio coincide) y cada artículo citado.

Guarda el resultado en `verificacion.md` como tabla: `| Dato | Valor en el análisis | Documento y página | Texto literal | Estado |`.

Regla: cualquier DIFERENTE corrige el dato y vuelve a correr la calculadora. Cualquier NO ENCONTRADO en un dato que define el veredicto (titular, gravámenes, fecha, avalúo) lo deja como **[VERIFICAR]** y el veredicto no puede ser verde.

## Fase 4. Informe final (`informe-final.md`)
1. **Semáforo y veredicto** (del paso de oferta y riesgo) y la oferta recomendada, o la razón para no participar.
2. Datos clave del remate (verificados).
3. Riesgo jurídico: resumen del certificado, lecturas A y B, y qué haría cambiar el veredicto.
4. Valor de mercado y liquidez.
5. Números de la calculadora (tablas sin redondear de más).
6. Caja de 5 días hábiles y presupuesto.
7. Competencia esperada (orientativo).
8. Resultado de la verificación: cuántos datos confirmados, diferentes y sin encontrar.
9. Pendientes antes de consignar: revisión del abogado, certificado actualizado si el del expediente tiene más de un mes (COP 23,000 en certificados.supernotariado.gov.co), visita al inmueble, deudas de administración, consulta del proceso el día antes.
10. Supuestos con su marca.

Termina con la pregunta concreta para Xavier: si participa y con qué oferta, o si lo descarta.

## Después
Si Xavier decide participar: `postura-virtual-remate`. Si gana: `despues-de-ganar-remate`.

## Costo aproximado por caso (API, estimado sin medir)
Filtro rápido: USD 0.50–1.50. Análisis completo con verificador: USD 4–10, según el tamaño del expediente y las búsquedas web.
