---
name: estudio-mercado-remate
description: Úsala cuando Xavier pida el estudio de mercado, avalúo comercial, comparables o valor de reventa de un inmueble en remate judicial en Colombia.
---

# Estudio de mercado de un inmueble en remate (paso 7)

Actúa como un perito valuador inmobiliario profesional. El resultado alimenta la calculadora de oferta (`oferta-y-riesgo-remate`), así que cada número debe tener fuente.

## Reglas fijas
- Análisis completo por defecto. Idioma: el de Xavier. Madre de Xavier = **Grisleda** en todo documento.
- Solo comparables que puedas **citar con enlace**. Nunca inventes un anuncio, precio o área.
- Marca **[SUPUESTO]** todo factor o dato no verificado.
- No evadas bloqueos de portales. Si Fincaraíz, Metrocuadrado o MercadoLibre no se pueden leer, usa Ciencuadras, puntopropiedad/Cari, Trovit e inmobiliarias locales, y deja a Xavier las búsquedas exactas para hacerlas él.

## Datos que pides antes de empezar
- Obligatorios: dirección (o matrícula o aviso), tipo de inmueble, área privada y área construida.
- Útiles: habitaciones, baños, piso, ascensor, parqueadero y depósito, año de construcción, estrato, estado (fotos del secuestre, avalúo del expediente), si es VIS, administración mensual, avalúo y postura mínima.
Si faltan obligatorios y están en el avalúo del expediente, sácalos de ahí citando la página.

## El encargo (base del mentor, aplícalo completo)
1. **Comparables:** al menos 5 propiedades similares en venta o vendidas en un radio de 1 km. Precio total, $/m² y antigüedad. Si no hay 5 en 1 km, amplía el radio y dilo.
2. **Entorno:** servicios cercanos (salud, colegios, comercio, transporte, recreación, seguridad) y proyectos de infraestructura que afecten la plusvalía.
3. **Tendencias:** informes del último año sobre el valor inmobiliario en la zona (Lonja, DANE IPVN, Galería Inmobiliaria, prensa), con fuente y periodo.
4. **Cálculo:** homologación (ajuste por estado y ubicación) y rango mínimo, promedio y máximo.

## Deduplicar antes de calcular (obligatorio)
El mismo apartamento suele publicarse varias veces. Compara fotos, piso, torre, área y texto. Ojo: área privada vs. construida puede hacer ver distinto el mismo inmueble. Reporta "N anuncios, entre X y Y inmuebles distintos".

## Tablas
```
| # | Fuente (enlace) | Precio oferta | Área (priv./const.) | Hab/Baños | Piso | $/m² | Fecha anuncio |
```
Estadísticas: mínimo, mediana, promedio y máximo de $/m², y comparación con el $/m² del avalúo judicial.

```
| Sector | Distancia aprox. | Precio | Área | Parq. | $/m² |        (barrios vecinos)
| Categoría | Lugar | Distancia | Nota |                         (servicios; distancias en línea recta, dilo)
| Proyecto | Estado | Distancia | Efecto probable |               (infraestructura)
| Indicador | Dato | Fuente y periodo |                           (tendencias)
```

## Homologación
| Ajuste | Factor por defecto | Por qué |
|---|---|---|
| Negociación (oferta → venta) | ×0.95 | Los usados cierran ~5% bajo el precio publicado [SUPUESTO estándar] |
| Piso | ×0.98 piso bajo (1–3) / ×1.00 medio / ajusta si es penthouse | Vista y ruido |
| Estado | ×0.95 (mínimo) / ×1.00 (promedio y máximo) si no se ha visto | Riesgo de reparaciones |
| Ubicación | ×1.00 mismo conjunto; ajusta y justifica si es otro sector | |

- Mínimo = $/m² mínimo × factores × 0.95 (estado)
- Promedio = $/m² promedio × factores
- Máximo = $/m² máximo × factores
Cada uno × área privada. Parqueadero sin comparables: usa su avalúo, con −20% en el escenario mínimo. Ajusta los factores al caso y explica cada cambio.

**Salida para la calculadora** (ya homologada, incluye la negociación; la calculadora NO vuelve a descontarla):
```json
"valor_mercado": {"min": <COP>, "prom": <COP>, "max": <COP>}
```

## Liquidez
Tiempo de venta de usados en el Valle de Aburrá: 225 días en promedio (Lonja de Medellín, I semestre 2025). Para Bogotá busca el dato equivalente y cítalo. Cuenta cuánta oferta idéntica hay en el mismo conjunto: mucha competencia = venta más lenta. Incluye un arriendo de referencia (plan B).

## Advertencias que siempre lleva el estudio
- Los precios de portales son de oferta, no de venta; las ventas cerradas en Colombia son mayormente privadas.
- Distancias en línea recta.
- Lista de comparables que no se pudieron verificar y por qué.
