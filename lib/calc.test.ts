import { test } from "node:test";
import fs from "node:fs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { baseYDeposito, puntajeMatriz, pctOferta, mesesVenta, ofertaSugeridaMentor, simuladorCompetencia,
  evaluarOferta, veredictoRiesgo, analizar, DEFAULTS } from "./calc.ts";

const MENTOR = { ...DEFAULTS, honorarios: 0.1, comision_venta: 0, impuesto_ganancia: 0 };

test("mínimo del mentor", () => assert.equal(baseYDeposito([{ avaluo: 125_128_500 }]).total.minimo_70, 87_589_950));
test("inversión y ganancia del mentor", () => {
  const e = evaluarOferta(105_000_000, { min: 175e6 * 0.88, ideal: 175e6, max: 175e6 * 1.05 }, 0, MENTOR);
  assert.equal(e.inversion_antes_venta, 123_900_000);
  assert.equal(e.escenarios.min.utilidad_neta, 30_100_000);
  assert.equal(e.escenarios.ideal.utilidad_neta, 51_100_000);
  assert.equal(e.escenarios.max.utilidad_neta, 59_850_000);
});
test("matriz", () => {
  const p = puntajeMatriz("habitado_demandado", "bueno", "rapido");
  assert.equal(p, 2.2); assert.equal(pctOferta(p), 0.66);
  assert.equal(ofertaSugeridaMentor(87_589_950, 175e6, p), 115_500_000);
  assert.equal(mesesVenta("habitado_demandado", "bueno", "rapido"), 7);
});
test("competencia", () => {
  const s = simuladorCompetencia(87_589_950, 175e6);
  assert.equal(s.n_posturas, 15); assert.equal(s.techo, 122_500_000);
  assert.deepEqual(s.posturas.slice(0, 3), [87_589_950, 90_084_000, 92_577_000]);
});
test("descartes", () => {
  assert.equal(veredictoRiesgo(["titular_no_coincide"], 10, 10).veredicto, "NO PARTICIPAR");
  assert.equal(veredictoRiesgo([], 70, 20).veredicto, "NO PARTICIPAR");
  assert.ok(veredictoRiesgo([], 20, 20).veredicto.startsWith("APTO"));
});
const BELLO = { inmuebles: [{ nombre: "Apto", avaluo: 212_651_600 }, { nombre: "Parq", avaluo: 24_288_000 }],
  valor_mercado: { min: 207_900_000, prom: 253_500_000, max: 277_600_000 },
  matriz: { ocupacion: "habitado_demandado", estado: "bueno", mercado: "medio" } as const,
  parametros: { presupuesto_cop: 220_000_000, admin_mensual: 238_000 }, riesgo_registral: 25, riesgo_operacion: 40,
  oferta: 205_000_000 };
test("Bello J4", () => {
  const out = analizar(BELLO);
  assert.equal(out.base_y_deposito.total.minimo_70, 165_857_720);
  assert.equal(out.base_y_deposito.total.deposito_40, 94_775_840);
  assert.equal(out.meses_venta, 10);
  assert.ok(out.ofertas.maxima_por_margen);
});
test("idéntico a la calculadora en Python", () => {
  const py = process.env.REMATE_CALC_PY;
  if (!py) return;
  
  fs.writeFileSync("/tmp/bello.json", JSON.stringify(BELLO));
  const expected = JSON.parse(execFileSync("python3", [py, "/tmp/bello.json"]).toString());
  const got = analizar(BELLO);
  assert.deepEqual(JSON.parse(JSON.stringify(got.ofertas)), expected.ofertas);
  assert.deepEqual(got.competencia_mentor, expected.competencia_mentor);
  assert.deepEqual(got.riesgo, expected.riesgo);
  assert.deepEqual(got.base_y_deposito, expected.base_y_deposito);
});
