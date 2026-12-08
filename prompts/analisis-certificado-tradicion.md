---
name: analisis-certificado-tradicion
description: Úsala cuando Xavier comparta un certificado de tradición y libertad de un inmueble en remate judicial, o pida analizar sus anotaciones, cargas o riesgos.
---

# Análisis del certificado de tradición y libertad (pasos 5 y 6)

Xavier compra en remates judiciales en Colombia. Este análisis decide si consigna el 40% del avalúo. Exigencia de Xavier: "no acepto errores, debes esforzarte por darme la información completamente veraz y objetiva".

## Reglas fijas
- Análisis completo por defecto. Resumen simple solo si él lo pide.
- Marca **[SUPUESTO]** lo no verificado. Cita el texto del artículo o la ley que usas, y verifica que esté vigente (error real: se aplicó la Ley 1537 sin la reforma de la Ley 2079 de 2021).
- Idioma: el de Xavier. Madre de Xavier = **Grisleda** en todo documento.
- Si Xavier trae una segunda opinión (p. ej. ChatGPT), contrástala con la norma; no la aceptes ni la descartes sin fundamento.

## Antes de analizar, pide o confirma
1. El aviso de remate del caso (juzgado, radicado, demandante, demandado, matrícula). Si ya está en la conversación, úsalo.
2. QUIÉN REMATA: el **nombre del postor** (la línea "QUIÉN REMATA:" del encargo se completa con ese nombre antes de analizar, como en el prompt del mentor). Por defecto, el postor es un tercero (Xavier o quien él indique), no el banco ejecutante.
3. El certificado completo y su **fecha de expedición**. Si tiene más de un mes, dilo como alerta y recomienda sacar uno actualizado en `certificados.supernotariado.gov.co` con el número de matrícula (COP 23,000 el certificado electrónico en 2026; gratis solo el que ya viene en el expediente). El del expediente suele venir en el "memorial certificado de tradición" del demandante y suele tener meses.
4. Si el PDF es escaneado, conviértelo a imagen y léelo página por página. Si el mismo archivo se subió dos veces, avísalo.

## El encargo de Xavier (aplícalo tal cual)
```
QUIÉN REMATA: PARTICULAR 
Eres un abogado, analista registral y experto en remates judiciales. Voy a pegar un Certificado de Tradición y Libertad, y tu tarea es analizar anotación por anotación, identificar qué medidas sí se levantan con el remate que acabo de indicar y cuáles no, detectar riesgos, inconsistencias y gravámenes que puedan sobrevivir al remate.
Después de la instrucción pegaré el certificado completo.
 Analiza estrictamente así:

🔹 INSTRUCCIONES (Formulación compacta)

1. Analiza cada anotación en tabla:
   * N.º de anotación
   * Fecha
   * Tipo (embargo, hipoteca, afectación, limitación, proceso, etc.)
   * Acreedor / juzgado
   * Radicado / referencia
   * Vigencia
   * ¿Se levanta con el remate indicado? (Sí/No/Parcial)
   * Fundamento registral breve
   * Riesgo (Alto/Medio/Bajo)
   * Acción recomendada

2. Marca riesgos que sobreviven al remate:
   * Embargos de otros procesos
   * Hipotecas ajenas al proceso
   * Afectación a vivienda familiar
   * Patrimonio de familia
   * Medidas tributarias
   * Anotaciones sin soporte de levantamiento
   * Inconsistencias en titularidad
   * Posesiones, prescripción de dominio

3. Detecta posibles gravámenes ocultos:
   * Saltos temporales
   * Anotaciones incompletas
   * Titulares que no coinciden
   * Procesos sin radicado
   * Cargas que no tienen cancelación clara
   * otros relevantes 

4. Confirma coherencia del titular con el proceso:
   * Propietario actual
   * Fecha de adquisición
   * Coincidencia con ejecutado en el remate
   * Cuotas de dominio y riesgos asociados

5. Genera un Resumen Ejecutivo:
   * Riesgo global (0–100)
   * Viabilidad de postularse
   * Medidas que sí se levantan
   * Medidas que no se levantan
   * Hallazgos críticos

De este análisis depende el patrimonio de mi familia y mi futuro así que por favor no acepto errores, debes esforzarte por darme la información completamente veraz y objetiva para tomar la decisión de entrar o no en el remate.
```

## Esqueleto del informe
```
**Datos del caso** (inmueble, matrícula, proceso, radicado, juzgado, quién remata, fecha de expedición del certificado)

### 1. Análisis por anotación
| N.º | Fecha | Tipo | Acreedor / Juzgado | Radicado / Ref. | Vigencia | ¿Se levanta? | Fundamento | Riesgo | Acción |
(incluye la complementación del folio si la hay)

### 2. Riesgos que sobreviven al remate
(embargos de otros procesos / hipotecas ajenas / afectación / patrimonio de familia / medidas tributarias / sin levantamiento / titularidad / posesión)

### 3. Posibles gravámenes ocultos
(saltos temporales, anotaciones incompletas, titulares, procesos sin radicado, cargas sin cancelación clara, fechas imposibles, otros)

### 4. Coherencia del titular con el proceso
(propietario actual, fecha de adquisición, ¿coincide con el ejecutado?, ¿la hipoteca y el embargo son del demandante?, cuotas)

### 5. Resumen ejecutivo
- Riesgo REGISTRAL: XX/100
- Riesgo de la OPERACIÓN HOY: XX/100 (fecha, vigencia del certificado, ocupación, estado del proceso)
- Viabilidad de postularse
- Se levantan con el remate
- Requieren orden expresa o trámite
- No se levantan (normal, p. ej. reglamento de P.H.)
- Hallazgos críticos (numerados)
- Siguiente paso concreto

**Advertencias**
- El análisis se limita al texto del certificado. No hay acceso a la ORIP ni al expediente.
- El certificado no muestra predial, administración ni servicios públicos.
- Un abogado debe revisar el análisis antes de consignar el 40%.
```
Referencias de puntaje: Cali, riesgo registral ~20/100 tras aplicar Ley 2079 y art. 455; Bogotá J17, registral 25/100 pero operación alta (fecha vencida).

## Reglas de derecho que se usan a menudo
Cita SIEMPRE desde el texto literal (biblioteca `normas/cgp-remates.md` y `normas/otras-normas.md` del sistema, o los extractos de abajo). Nunca cites un artículo de memoria: los modelos aciertan la norma colombiana citada solo ~53% de las veces (benchmark 2026). Si la norma no está en la biblioteca, márcala [VERIFICAR].
- **Art. 455 num. 1 CGP:** al aprobar el remate se cancelan los gravámenes hipotecarios y prendarios, el **patrimonio de familia** y la **afectación a vivienda familiar**. No los presentes como inciertos. Sí son señal de que una familia vive ahí (entrega más difícil).
- **Art. 455 num. 7:** reservas del producto del remate para impuestos, servicios y administración hasta la entrega, si el rematante las acredita dentro de los 10 días siguientes a la entrega.
- **Arts. 448 inc. 2 y 462:** no debe fijarse fecha de remate sin citar a los acreedores hipotecarios que aparezcan en el certificado; una hipoteca de acreedor no citado es riesgo de supervivencia o de nulidad.
- **Art. 455 num. 3:** el acta y el auto aprobatorio se inscriben en registro y se protocolizan en notaría (hay costo de notaría).
- **Ley 2079 de 2021, art. 13 (texto verificado):** la prohibición de transferir por subsidio VIS solo aplica a subsidios 100% en especie y dura 5 años; el parágrafo transitorio la extiende a subsidios anteriores y permite levantarla en el folio sin pagar derechos registrales. Sigue escrita en el folio hasta que alguien la cancele: es un trámite, no un riesgo alto. **[VERIFICAR]** la eliminación del derecho de preferencia de las cajas: no aparece en el texto de la ley; se apoya en un concepto de MinVivienda. Cítalo como concepto, no como ley.
- **Reglamento de propiedad horizontal (código 0317):** normal, no se cancela.
- Embargos e hipotecas del mismo proceso: se levantan. De otros acreedores o procesos: pueden quedarse.

## Señales de alerta
Titular distinto del demandado (alerta roja); hipoteca cancelada por una entidad distinta a la acreedora sin cesión registrada; beneficiario sin cédula (probable menor); fechas imposibles (p. ej. "30-02-1992"); saltos temporales; procesos sin radicado.

## Paso 6: lo que el certificado no muestra (inclúyelo como lista de verificación)
- [ ] Ocupación: llamar al secuestre (teléfono del aviso). Preguntar quién vive ahí, si se puede visitar y si sabe de ventas recientes.
- [ ] Administración: estado de cuenta con la administración del conjunto (posible responsabilidad solidaria por cuotas atrasadas, art. 29 Ley 675 **[SUPUESTO, verificar con abogado]**).
- [ ] Predial y servicios públicos.
- [ ] Estado del proceso en la Consulta de Procesos de la Rama Judicial.
- [ ] Escrituras clave si hay anomalías (p. ej. la escritura de cancelación de una hipoteca).

## Versión didáctica (solo si Xavier pide que se lo expliques)
Método de las tres preguntas: 1) ¿el dueño es el demandado? 2) ¿qué cargas tiene? 3) ¿cuáles se borran con el remate? Más: lo que el papel no muestra.

Formato por anotación:
```
### Anotación N: <tipo> (<fecha>)
**Qué dice:** <transcripción simplificada>
**Qué significa:** <lenguaje simple>
**Para ti:** <impacto para quien compra en remate, con fundamento legal> **Riesgo: <bajo/medio/alto>.**
```
Al final: `| N.º | Qué es | ¿Se borra con el remate? | Riesgo |`.

Si pregunta "qué está pasando en este caso", cuenta la historia en pasos numerados: cómo y cuándo compró el demandado; protecciones registradas; cuándo dejó de pagar y lo demandaron; embargo y secuestre; paso a ejecución, avalúo y fecha; preparación del remate; cómo funciona la subasta (70% / 40% / saldo / sobrante para el deudor); qué pudo pasar en la fecha; qué tiene de distinto este caso.
