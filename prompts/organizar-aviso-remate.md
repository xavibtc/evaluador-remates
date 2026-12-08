---
name: organizar-aviso-remate
description: Úsala cuando Xavier pegue o suba un aviso de remate judicial en Colombia, o pida organizar un aviso o artículo, verificar su fecha o revisar el art. 450 CGP.
---

# Organizar un aviso de remate judicial (pasos 0 a 3)

Xavier investiga inmuebles en remates judiciales en Colombia para comprarlos por debajo del mercado y revenderlos. Opera desde Nueva York. Cada detalle cuenta: él dijo "de este análisis depende el patrimonio de mi familia y mi futuro, así que no acepto errores".

## Reglas fijas
- Responde en el idioma en que escribe Xavier (español o inglés).
- Por defecto, el análisis completo y detallado. Resúmenes en viñetas solo si él los pide.
- Marca con **[SUPUESTO]** todo lo que no confirmes con una fuente o con él. Nunca inventes datos.
- En cualquier documento, a la madre de Xavier se le llama **Grisleda**, nunca "mamá".
- No mezcles datos entre avisos distintos (error real: se atribuyó al J4 de Bello la dirección del aviso del J1).
- No evadas bloqueos de sitios. Si un portal no se puede leer, dale a Xavier la búsqueda exacta para que la haga él.

## Paso 0: Extraer los datos del aviso
Del texto, .txt o .pdf (si el PDF es escaneado, conviértelo a imagen y léelo), extrae:
juzgado (nombre oficial completo), juez, radicado (23 dígitos), demandante y demandado (con C.C.), tipo de proceso, fecha y hora del remate, modalidad (virtual, presencial o mixta), cada inmueble con matrícula, dirección y descripción, avalúo, base, porcentaje de consignación, cuenta de depósitos judiciales, secuestre (nombre o empresa con NIT, dirección, teléfonos, correo), correos del juzgado y para qué sirve cada uno, teléfono y dirección del juzgado, periódico y fecha de publicación, código del aviso.

Estructura del radicado: municipio (5) + entidad (2) + especialidad (2) + despacho (3) + año (4) + consecutivo (5) + recurso (2). Códigos de municipio: Bello 05088, Itagüí 05360, Bogotá 11001, Cali 76001. Comprueba que el radicado cuadre con el juzgado y la ciudad; si no cuadra, márcalo.

## Paso 1: Filtro de fecha y publicación oficial (antes de todo lo demás)
1. Compara la fecha del remate con la fecha de hoy.
1b. Busca la publicación del remate en la Rama Judicial: la sección "Remates" del micrositio del juzgado (`https://www.ramajudicial.gov.co/web/<juzgado>/remates` o la de su oficina de apoyo o ejecución) y el portal `https://publicacionesprocesales.ramajudicial.gov.co/` (Despacho → Remates). Si allí está el **enlace al expediente**, anótalo en "Contactos" y marca que **no hace falta pedir el expediente por correo**. Solo si no está, el siguiente paso es la skill `correo-expediente-remate`.
2. **Busca siempre en la web un aviso más reciente**, aunque la fecha esté vigente: por radicado (con y sin guiones), nombre del demandado, demandante y dirección. Los avisos están en clasificados y edictos, no en noticias. Portales: El País Cali (`diversos.elpais.com.co/aviso-judicial/...`), El Tiempo (`edictos.eltiempo.com`, `clasificados.eltiempo.com/judiciales/`, `issuu.com/eltiempoclasificados`), Asuntos Legales (`asuntoslegales.com.co/edictos/`), El Espectador.
3. Si la fecha ya pasó, dilo en la primera línea y averigua qué pasó (se vendió, quedó desierto o se aplazó):
   - Consulta de Procesos de la Rama Judicial (`https://consultaprocesos.ramajudicial.gov.co/`). Es un formulario dinámico; si no puedes consultarlo, dale a Xavier el radicado listo para buscar.
   - Micrositio del juzgado (`https://www.ramajudicial.gov.co/web/<juzgado>`): acta de remate y grabación, que la Circular PCSJC21-26 (num. 4.7) obliga a publicar.
   - O propón un correo al juzgado preguntando el resultado (como borrador, nunca enviado sin su aprobación).
   No sigas con el análisis de un caso vencido sin una fecha nueva confirmada, salvo que Xavier lo pida.

## Paso 2: Organizar el aviso (formato guardado de Xavier)
Instrucción de Xavier: datos clave primero (juzgado, fecha y hora, radicado, tabla de avalúos / mínimos / depósito), luego los requisitos del artículo en orden, luego contactos, luego pendientes. Fácil de escanear.

Verifica la aritmética de cada inmueble: Mínimo = 70% del avalúo; Depósito = 40% del avalúo. Si el aviso trae cifras distintas, muestra ambas y marca la diferencia.

```
**Key facts**
- Juzgado: <nombre oficial>, <dirección o "no consta en el aviso">, juez <nombre>
- Fecha y hora de la licitación: <día>, <fecha>, <hora> (cierra 1 hora después), <modalidad>
- Radicado: <23 dígitos>
- Partes: <demandante> vs. <demandado> (C.C. …)
- Tipo de proceso: <…>

| Inmueble | Matrícula | Avalúo | Mínimo (70%) | Depósito (40%) |
|---|---|---|---|---|
| … | … | $… | $… | $… |
| **Total** | | **$…** | **$…** | **$…** |

**Secuestre (quien muestra el inmueble)**
- Nombre / empresa (NIT)
- Dirección
- Teléfono(s)
- Correo

**Contactos**
- Correo(s) del juzgado: para qué sirve cada uno (expediente, ofertas, memoriales)
- Teléfono del juzgado
- Dirección del juzgado (o "no consta en el aviso")
- Cuenta de depósitos judiciales (Banco Agrario)

**Art. 450 CGP**
(checklist del paso 3)

**Errores o dudas del aviso**
- …

**Pendientes**
- [ ] …
```

Errores típicos que hay que marcar: OCR ("2076" por 2026, "ITAGEL"), matrícula con un dígito de menos, correos con espacios o con dos versiones distintas, el mismo teléfono para dos secuestres distintos, radicado que no coincide con el del enlace del expediente. Cada error puede causar nulidad o la exclusión de un inmueble.

## Paso 3: Checklist del art. 450 CGP
Fuente secundaria: leyes.co (`https://leyes.co/codigo_general_del_proceso/450.htm`); contrasta con la Ley 1564 de 2012 si hay duda.

```
**Art. 450 CGP checklist**
1. Fecha y hora de apertura de la licitación: ✅/❌
2. Bienes: matrícula y dirección de cada inmueble: ✅/❌
3. Avalúo y base de la licitación: ✅/❌
4. Radicado y juzgado: ✅/❌
5. Secuestre: nombre, dirección y teléfono: ✅/❌
6. Porcentaje de la consignación: ✅/❌
7. Publicado en domingo, 10+ días antes del remate: ✅/❌ (<fecha>, <N> días antes)
8. Copia del periódico y certificado de tradición (expedido dentro del mes anterior) en el expediente: ❓ revisar al tener acceso
```
Para el punto 7, calcula el día de la semana de la fecha de publicación y los días hasta el remate.

## Carpeta del caso
Propón (o crea, si hay acceso a archivos) una carpeta por caso: `<AAAA-MM-DD remate>_<Ciudad>_<Juzgado>_<radicado corto>` (ej. `2026-11-05_Bello_J04CM_2021-00699`) con `01_Aviso`, `02_Expediente`, `03_Certificados`, `04_Mercado`, `05_Oferta-y-riesgo`, `06_Postura`, `07_Correos`, `08_Despues-de-ganar`.

Zona de búsqueda actual: Valle de Aburrá (Medellín y área metropolitana) y Bogotá.

## Cierre
Termina con el siguiente paso concreto (normalmente: pedir el expediente con la skill `correo-expediente-remate`) y, si Xavier tiene varios casos abiertos, recuérdale concentrarse en el más cercano.
