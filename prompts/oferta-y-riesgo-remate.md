---
name: oferta-y-riesgo-remate
description: Úsala cuando Xavier pida calcular la oferta, la rentabilidad, el ROI, el riesgo o si vale la pena participar en un remate judicial en Colombia.
---

# Oferta, rentabilidad y riesgo de un remate (pasos 8 y 9)

Esta skill da el veredicto final: **APTO PARA OFERTAR**, **PARTICIPAR SOLO SI SE RESUELVEN LAS CONDICIONES**, **NO PARTICIPAR** o **FALTAN DATOS**. Todos los números salen de la calculadora en código de abajo, nunca de cálculo mental.

## Reglas fijas
- Análisis completo por defecto. Idioma: el de Xavier. Madre de Xavier = **Grisleda** en todo documento.
- **Ningún número del informe se escribe a mano.** Copia la salida de la calculadora. Si un dato de entrada no está verificado, márcalo **[SUPUESTO]** en el informe.
- El riesgo jurídico manda: con un motivo de descarte el veredicto es NO PARTICIPAR aunque la ganancia sea alta. Dilo claro, sin suavizarlo.
- Todo veredicto positivo queda **sujeto a revisión de un abogado antes de consignar el 40%**.
- Nunca muevas dinero ni hagas consignaciones.

## Paso 1. Guarda la calculadora
Si no existe `remate_calc.py` en la carpeta de trabajo, créalo con el código exacto del final de esta skill (sección "Código de la calculadora"). Copia `sistema-remates/calculadora/remate_calc.py` si está disponible en lugar de reescribirlo.

## Paso 2. Arma el caso en JSON
Guárdalo como `05_Oferta-y-riesgo/caso.json` dentro de la carpeta del caso.

```json
{
  "inmuebles": [{"nombre": "Apartamento", "avaluo": 212651600}, {"nombre": "Parqueadero", "avaluo": 24288000}],
  "valor_mercado": {"min": 207900000, "prom": 253500000, "max": 277600000},
  "matriz": {"ocupacion": "habitado_demandado", "estado": "bueno", "mercado": "medio"},
  "parametros": {"presupuesto_cop": 220000000, "admin_mensual": 238000, "predial_anual": 0,
                 "servicios_mensual": 0, "remodelacion": 0, "margen_minimo": 0.15},
  "riesgo_registral": 25,
  "riesgo_operacion": 40,
  "banderas": [],
  "oferta": 180000000
}
```

De dónde sale cada campo:
| Campo | Fuente |
|---|---|
| `inmuebles[].avaluo` | Aviso de remate o auto que aprueba el avalúo (cita la página). Un renglón por matrícula. |
| `valor_mercado` | Salida de `estudio-mercado-remate` (ya homologado; no vuelvas a descontar negociación). Si solo hay un valor comercial, usa `{"comercial": X}` y la calculadora aplica los factores del mentor 0.88 / 1.00 / 1.05. |
| `matriz.ocupacion` | `desocupado`, `inquilinos` o `habitado_demandado` (informe del secuestre o diligencia). Si no se sabe, usa `habitado_demandado` y márcalo [SUPUESTO]. |
| `matriz.estado` | `bueno`, `regular` o `malo` (fotos o avalúo del expediente). |
| `matriz.mercado` | `rapido`, `medio` o `lento` (liquidez del estudio de mercado). |
| `presupuesto_cop` | USD 70,000 × la tasa del día (busca la TRM y cítala). |
| `admin_mensual`, `predial_anual`, `servicios_mensual` | Expediente, certificado de deuda de la administración o estimado [SUPUESTO]. Las deudas anteriores a la entrega pueden cobrarse al comprador si no se pagan con el producto del remate (art. 455 num. 7): súmalas en `remodelacion` si existen. |
| `riesgo_registral`, `riesgo_operacion` | Puntajes /100 de `analisis-certificado-tradicion`. Usa el **mayor** de las dos lecturas independientes. |
| `banderas` | Lista de motivos de descarte detectados (tabla abajo) y otras alertas en texto libre. |
| `oferta` | Opcional: la oferta que Xavier tiene en mente. |

Parámetros por defecto que puedes sobrescribir: impuesto de remate 5% (Ley 1743/2014 art. 12), registro y notaría 3% (incluye la protocolización del art. 455 num. 3; Xavier confirma ~1.5–2% de registro, el resto queda de colchón), honorarios 0% (el 10% del mentor no aplica), comisión de venta 3% [SUPUESTO], impuesto sobre la ganancia 15% [SUPUESTO: confirmar con contador], margen mínimo 15% de ROI neto [SUPUESTO: lo define Xavier].

## Paso 3. Motivos de descarte (cualquiera da NO PARTICIPAR)
| Bandera | Cuándo |
|---|---|
| `fecha_vencida` | La fecha del remate pasó y no hay fecha nueva confirmada. |
| `titular_no_coincide` | El titular del certificado no es el demandado. |
| `gravamen_sobrevive` | Hipoteca o embargo de otro acreedor o proceso que no se cancela con este remate. |
| `acreedor_no_citado` | Acreedor hipotecario del folio que no consta citado (arts. 448 y 462 CGP). |
| `proceso_no_verificable` | No se pudo verificar en Consulta de Procesos que el remate sigue en pie (suspensión, nulidad, pago, acuerdo). |
| `deposito_excede_presupuesto` | La calculadora la añade sola si el 40% no cabe. |

Riesgo /100 (el mayor de registral y operación): ≥60 NO PARTICIPAR; 35–59 PARTICIPAR SOLO SI se resuelven las condiciones (lístalas); <35 APTO (sujeto al abogado).

## Paso 4. Corre y verifica
```
python3 remate_calc.py 05_Oferta-y-riesgo/caso.json > 05_Oferta-y-riesgo/resultado.json
```
Antes de escribir el informe, comprueba a mano dos cifras: postura mínima = 70% del avalúo total y depósito = 40% del avalúo total. Si no cuadran, detente y revisa el JSON.

## Paso 5. Informe (en este orden)
1. **Semáforo y veredicto** en la primera línea: 🔴 NO PARTICIPAR / 🟡 PARTICIPAR SOLO SI… / 🟢 APTO PARA OFERTAR (sujeto a revisión del abogado) / ⚪ FALTAN DATOS. Nivel de riesgo (bajo, medio, alto) y sus puntajes. Si es NO PARTICIPAR, la razón en una frase.
2. **Base y depósito:** tabla por inmueble con avalúo, mínimo 70% y depósito 40%, más el total.
3. **Ofertas evaluadas:** tabla con mínima legal, sugerida del mentor, máxima por margen y la propuesta (si la hay). Para cada una: inversión antes de venta, utilidad neta y ROI neto en los tres escenarios (mínimo, ideal, máximo), y ROI mensual del ideal.
4. **Caja en 5 días hábiles:** precio + 5% de impuesto, que deben estar en Colombia dentro de los 5 días siguientes a ganar (art. 453 CGP). Si no se paga a tiempo, se imprueba el remate y se pierde la mitad del depósito. Di si cabe en el presupuesto.
5. **Competencia (orientativo):** el simulador del mentor con número de posturas y techo estimado. Dilo así: "escenario según la experiencia del mentor, no predice cuántos llegarán". Si el techo supera la oferta máxima por margen, dilo: probablemente se pierde la subasta sin salirse del margen, y eso es preferible a pagar de más.
6. **Condiciones para participar** (si el veredicto es amarillo) y **qué haría cambiar el veredicto**.
7. **Supuestos** usados, con su marca.

## Paso 6. Recomendación de oferta
Recomienda una oferta concreta solo si el veredicto no es NO PARTICIPAR ni FALTAN DATOS. Debe ser ≤ la máxima por margen y caber en la caja de 5 días. Si la máxima por margen queda por debajo de la postura mínima, el remate no es rentable con estos datos: dilo.

## Código de la calculadora
Guárdalo como `remate_calc.py` (Python 3.10+, sin dependencias).

```python
"""Calculadora de remates judiciales (Colombia).

Todos los números del análisis salen de aquí, no del modelo de lenguaje.
Basada en el simulador del mentor (Simulador_WillieCruz), con los ajustes
acordados con Xavier el 8-dic-2026:
  - sin honorarios del 10% (solo aplican cuando el mentor hace todo),
  - costos de tenencia (administración, predial, servicios) durante la venta,
  - impuesto sobre la ganancia,
  - precio de venta desde el valor homologado (sin contar doble la negociación),
  - riesgo jurídico como filtro que puede dar "NO PARTICIPAR".

Uso:  python3 remate_calc.py caso.json        (imprime el informe en JSON)
"""
from __future__ import annotations

import json
import math
import sys
from dataclasses import dataclass, field, asdict

# ---------------------------------------------------------------- parámetros

DEFAULTS = {
    "impuesto_remate": 0.05,        # Ley 1743/2014 art. 12 (verificado)
    "registro_notaria": 0.03,       # mentor; conservador (registro + beneficencia + protocolización)
    "honorarios": 0.0,              # mentor usa 10% solo cuando él hace todo
    "comision_venta": 0.03,         # [SUPUESTO] inmobiliaria ~3%; 0 si vende uno mismo
    "impuesto_ganancia": 0.15,      # [SUPUESTO] ganancia ocasional 15%; venta <2 años podría ser renta: confirmar con contador
    "remodelacion": 0,
    "admin_mensual": 0,
    "predial_anual": 0,
    "servicios_mensual": 0,
    "presupuesto_cop": None,        # p. ej. 70,000 USD × tasa
    "margen_minimo": 0.15,          # [SUPUESTO] ROI neto mínimo para recomendar oferta; Xavier lo define
}

OCUPACION = {"desocupado": 3, "inquilinos": 2, "habitado_demandado": 1}
ESTADO = {"bueno": 3, "regular": 2, "malo": 1}
MERCADO = {"rapido": 3, "medio": 2, "lento": 1}
PESOS = {"ocupacion": 0.40, "estado": 0.25, "mercado": 0.35}

# meses hasta la venta: [ocupacion][malo?][mercado]  (tabla del mentor)
MESES = {
    "desocupado": {False: {"rapido": 4, "medio": 6, "lento": 8}, True: {"rapido": 5, "medio": 8, "lento": 10}},
    "inquilinos": {False: {"rapido": 5, "medio": 8, "lento": 10}, True: {"rapido": 6, "medio": 9, "lento": 12}},
    "habitado_demandado": {False: {"rapido": 7, "medio": 10, "lento": 12}, True: {"rapido": 8, "medio": 11, "lento": 13}},
}

# Reglas de descarte: cualquiera de estas da NO PARTICIPAR sin importar el margen.
DESCARTES = {
    "fecha_vencida": "La fecha del remate ya pasó y no hay fecha nueva confirmada.",
    "titular_no_coincide": "El titular del certificado no es el demandado.",
    "gravamen_sobrevive": "Hay una hipoteca o embargo de otro acreedor/proceso que no se cancela con el remate.",
    "acreedor_no_citado": "Hay acreedor hipotecario que no consta citado (arts. 448 y 462 CGP).",
    "proceso_no_verificable": "No se pudo verificar el estado del proceso antes de consignar.",
    "deposito_excede_presupuesto": "El 40% (o el total) no cabe en el presupuesto.",
}


def r(x: float, step: int = 1) -> int:
    return int(round(x / step) * step)


# ---------------------------------------------------------------- núcleo

def base_y_deposito(inmuebles: list[dict]) -> dict:
    filas = []
    for i in inmuebles:
        a = float(i["avaluo"])
        filas.append({"nombre": i.get("nombre", ""), "avaluo": r(a),
                      "minimo_70": r(a * 0.70), "deposito_40": r(a * 0.40)})
    tot = {k: sum(f[k] for f in filas) for k in ("avaluo", "minimo_70", "deposito_40")}
    return {"inmuebles": filas, "total": tot}


def puntaje_matriz(ocupacion: str, estado: str, mercado: str) -> float:
    return round(OCUPACION[ocupacion] * PESOS["ocupacion"] + ESTADO[estado] * PESOS["estado"]
                 + MERCADO[mercado] * PESOS["mercado"], 4)


def pct_oferta(puntaje: float) -> float:
    if puntaje >= 2.5:
        return 0.70
    if puntaje >= 2.0:
        return 0.66
    if puntaje >= 1.5:
        return 0.63
    return 0.60


def meses_venta(ocupacion: str, estado: str, mercado: str) -> int:
    return MESES[ocupacion][estado == "malo"][mercado]


def oferta_sugerida_mentor(minimo: float, comercial: float, puntaje: float) -> int:
    return r(max(minimo, comercial * pct_oferta(puntaje)), 100_000)


def simulador_competencia(minimo: float, comercial: float) -> dict:
    """Réplica del 'simulador de posturas' del mentor. ORIENTATIVO, sin calibrar."""
    c9, c6 = minimo, comercial
    if c9 <= 0 or c6 <= 0:
        return {"n_posturas": 0, "techo": 0, "posturas": [], "nota": "sin datos"}
    if c9 < 50e6:
        n = 1
    elif c9 <= 100e6:
        n = 15
    elif c9 <= 150e6:
        n = 8
    elif c9 <= 200e6:
        n = 5
    elif c9 <= 300e6:
        n = 3
    else:
        n = 2
    if n == 1:
        techo = c9
    elif c9 <= 100e6:
        techo = max(c9, min(c6 * 0.70, c9 + max(0, c6 - c9) * 0.40))
    elif c9 <= 150e6:
        techo = c9 + max(0, c6 - c9) * 0.55
    elif c9 <= 200e6:
        techo = c9 + max(0, c6 - c9) * 0.40
    elif c9 <= 300e6:
        techo = max(c9, c6 * 0.55)
    else:
        techo = c9 + max(0, c6 - c9) * 0.10
    posturas = [r(c9)]
    if n > 1 and techo > c9:
        for k in range(1, 15):          # filas 28..41 de la hoja
            if n < k + 1:
                break
            v = r(c9 + (techo - c9) * k / (n - 1), 1000)
            if v <= posturas[-1]:
                break
            posturas.append(v)
    if c9 < 50e6:
        nota = "Menos de $50M: número de posturas sin calibrar."
    elif c9 > 300e6:
        nota = "Más de $300M: incremento sin calibrar."
    else:
        nota = "Escenario orientativo según la experiencia del mentor; no predice la asistencia real."
    return {"n_posturas": n, "techo": r(techo), "posturas": posturas, "nota": nota}


@dataclass
class Resultado:
    oferta: int
    impuesto_remate: int
    registro_notaria: int
    honorarios: int
    remodelacion: int
    tenencia: int
    inversion_antes_venta: int
    escenarios: dict = field(default_factory=dict)


def evaluar_oferta(oferta: float, ventas: dict, meses: int, p: dict) -> Resultado:
    imp = oferta * p["impuesto_remate"]
    reg = oferta * p["registro_notaria"]
    hon = oferta * p["honorarios"]
    ten = meses * (p["admin_mensual"] + p["servicios_mensual"]) + p["predial_anual"] * meses / 12
    base = oferta + imp + reg + hon + p["remodelacion"] + ten
    esc = {}
    for nombre, v in ventas.items():
        com = v * p["comision_venta"]
        costo = base + com
        utilidad_bruta = v - costo
        imp_g = max(0.0, utilidad_bruta) * p["impuesto_ganancia"]
        neta = utilidad_bruta - imp_g
        esc[nombre] = {"precio_venta": r(v), "comision": r(com), "impuesto_ganancia": r(imp_g),
                       "inversion_total": r(costo), "utilidad_neta": r(neta),
                       "roi_neto": round(neta / costo, 4) if costo else 0.0,
                       "roi_mensual": round(neta / costo / meses, 4) if costo and meses else 0.0}
    return Resultado(r(oferta), r(imp), r(reg), r(hon), r(p["remodelacion"]), r(ten), r(base), esc)


def oferta_maxima(ventas_ref: float, meses: int, p: dict, margen: float, minimo: float) -> int | None:
    """Mayor oferta (múltiplo de 100k) con ROI neto >= margen vendiendo a ventas_ref."""
    lo, hi = minimo, ventas_ref
    def ok(o):
        e = evaluar_oferta(o, {"ref": ventas_ref}, meses, p).escenarios["ref"]
        return e["roi_neto"] >= margen
    if not ok(lo):
        return None
    for _ in range(60):
        mid = (lo + hi) / 2
        if ok(mid):
            lo = mid
        else:
            hi = mid
    return int(math.floor(lo / 100_000) * 100_000)


def veredicto_riesgo(banderas: list[str], riesgo_registral: int | None, riesgo_operacion: int | None) -> dict:
    motivos = [DESCARTES[b] for b in banderas if b in DESCARTES]
    otros = [b for b in banderas if b not in DESCARTES]
    peor = max([x for x in (riesgo_registral, riesgo_operacion) if x is not None], default=None)
    if motivos:
        v = "NO PARTICIPAR"
    elif peor is None:
        v = "FALTAN DATOS"
    elif peor >= 60:
        v = "NO PARTICIPAR"
        motivos.append(f"Riesgo {peor}/100: alto.")
    elif peor >= 35:
        v = "PARTICIPAR SOLO SI SE RESUELVEN LAS CONDICIONES"
    else:
        v = "APTO PARA OFERTAR (sujeto a revisión del abogado)"
    nivel = None if peor is None else ("alto" if peor >= 60 else "medio" if peor >= 35 else "bajo")
    return {"veredicto": v, "nivel_riesgo": nivel, "riesgo_registral": riesgo_registral,
            "riesgo_operacion": riesgo_operacion, "motivos_descarte": motivos, "otras_alertas": otros}


def analizar(caso: dict) -> dict:
    p = {**DEFAULTS, **caso.get("parametros", {})}
    bd = base_y_deposito(caso["inmuebles"])
    minimo = bd["total"]["minimo_70"]
    deposito = bd["total"]["deposito_40"]

    v = caso["valor_mercado"]                    # {"min":..,"prom":..,"max":..} homologado, o {"comercial":..}
    if "prom" in v:
        ventas = {"minima": v["min"], "ideal": v["prom"], "maxima": v["max"]}
        comercial = v["prom"]
        fuente_venta = "valor homologado (ya incluye descuento de negociación)"
    else:
        comercial = v["comercial"]
        ventas = {"minima": comercial * 0.88, "ideal": comercial, "maxima": comercial * 1.05}
        fuente_venta = "valor comercial × 0.88 / 1.00 / 1.05 (factores del mentor)"

    m = caso.get("matriz", {})
    ocup, est, merc = m.get("ocupacion"), m.get("estado"), m.get("mercado")
    if ocup and est and merc:
        punt = puntaje_matriz(ocup, est, merc)
        meses = caso.get("meses_venta") or meses_venta(ocup, est, merc)
        sug = oferta_sugerida_mentor(minimo, comercial, punt)
    else:
        punt, sug = None, None
        meses = caso.get("meses_venta") or 10

    banderas = list(caso.get("banderas", []))
    pres = p["presupuesto_cop"]
    caja = None
    if pres:
        caja = {"presupuesto": r(pres), "deposito_40": deposito,
                "cabe_deposito": deposito <= pres}
        if deposito > pres and "deposito_excede_presupuesto" not in banderas:
            banderas.append("deposito_excede_presupuesto")

    omax = oferta_maxima(ventas["ideal"], meses, p, p["margen_minimo"], minimo)
    ofertas = {"minima_legal": minimo}
    if sug:
        ofertas["sugerida_mentor"] = sug
    if omax:
        ofertas["maxima_por_margen"] = omax
    if caso.get("oferta"):
        ofertas["propuesta"] = int(caso["oferta"])

    evals = {k: asdict(evaluar_oferta(o, ventas, meses, p)) for k, o in ofertas.items()}
    if pres:
        for k, e in evals.items():
            # dinero en Colombia dentro de 5 días tras ganar: precio + impuesto 5% (art. 453)
            e["caja_5_dias"] = r(e["oferta"] + e["impuesto_remate"])
            e["cabe_en_presupuesto"] = e["caja_5_dias"] + e["registro_notaria"] <= pres

    return {
        "base_y_deposito": bd,
        "fuente_precio_venta": fuente_venta,
        "parametros": p,
        "matriz": {"ocupacion": ocup, "estado": est, "mercado": merc, "puntaje": punt,
                   "pct_valor_comercial": pct_oferta(punt) if punt else None},
        "meses_venta": meses,
        "ofertas": evals,
        "oferta_maxima_nota": (None if omax else
                               "Ni a la postura mínima se alcanza el margen mínimo: NO es rentable con estos datos."),
        "competencia_mentor": simulador_competencia(minimo, comercial),
        "caja": caja,
        "riesgo": veredicto_riesgo(banderas, caso.get("riesgo_registral"), caso.get("riesgo_operacion")),
    }


if __name__ == "__main__":
    with open(sys.argv[1], encoding="utf-8") as fh:
        print(json.dumps(analizar(json.load(fh)), ensure_ascii=False, indent=2))
```
