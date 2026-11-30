'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Carrega da mesma forma que o <script> da demonstração, inclusive ao abrir via file://.
const navegador = vm.createContext({});
const fonte = fs.readFileSync(path.join(__dirname, 'calculo.js'), 'utf8');
vm.runInContext(fonte, navegador);
const { aporte, resgate, maxAporteCentavos, maxCotas } = navegador.CotaClara;

test('exemplos oficiais A e B e comparação C, todos com R$ 10.200', () => {
  for (const [id, cambio, dolarBruto, dolarLiquido, cotas, custoTotal] of [
    ['A', 510, 198000, 197000, 197, 35000],
    ['B', 561, 180000, 179000, 179, 35500],
    ['C', 459, 220000, 219000, 219, 34500]
  ]) {
    const r = aporte(1020000, id);
    assert.equal(r.status, 'ok');
    assert.equal(r.iofCentavos, 10200);
    assert.equal(r.saldoReaisCentavos, 1009800);
    assert.equal(r.cambioEfetivoCentavos, cambio);
    assert.equal(r.dolaresCentavos, dolarBruto);
    assert.equal(r.taxaDolaresCentavos, 1000);
    assert.equal(r.liquidoDolaresCentavos, dolarLiquido);
    assert.equal(r.cotas, cotas);
    assert.equal(r.residualDolaresCentavos, 0);
    assert.equal(r.spreadReaisCentavos, 19800);
    assert.equal(r.custoTotalReaisCentavos, custoTotal);
    assert.equal(r.custoPercentual, 100 * custoTotal / r.aporteCentavos);
  }
});

test('meio centavo de IOF arredonda para cima, e só cotas inteiras são compradas', () => {
  const r = aporte(100050, 'A');
  assert.equal(r.iofCentavos, 1001);
  assert.equal(r.saldoReaisCentavos, 99049);
  assert.equal(r.dolaresCentavos, 19421);
  assert.equal(r.cotas, 18);
  assert.equal(r.residualDolaresCentavos, 421);
});

test('limiar do cenário A considera o arredondamento do câmbio ao centavo de dólar', () => {
  for (const v of [1, 5000, 5152, 10300]) {
    const r = aporte(v, 'A');
    assert.equal(r.status, 'sem-cota');
    assert.equal(r.devolvidoReaisCentavos, v);
    assert.equal(r.saldoReaisCentavos, v);
    for (const campo of ['iofCentavos', 'spreadReaisCentavos', 'taxaReaisCentavos', 'dolaresCentavos',
      'taxaDolaresCentavos', 'cotas', 'residualDolaresCentavos', 'custoTotalReaisCentavos', 'custoPercentual']) {
      assert.equal(r[campo], 0, campo);
    }
  }
  const primeiro = aporte(10301, 'A');
  assert.equal(primeiro.status, 'ok');
  assert.equal(primeiro.cotas, 1);
  assert.equal(primeiro.residualDolaresCentavos, 0);
});

test('resgate de 197 cotas no cenário A explicita câmbio de venda, taxa e IOF', () => {
  const r = resgate(197, 'A');
  assert.equal(r.brutoDolaresCentavos, 197000);
  assert.equal(r.taxaDolaresCentavos, 1000);
  assert.equal(r.liquidoDolaresCentavos, 196000);
  assert.equal(r.cambioEfetivoCentavos, 490);
  assert.equal(r.brutoReaisCentavos, 960400);
  assert.equal(r.iofCentavos, 9604);
  assert.equal(r.liquidoReaisCentavos, 950796);
  assert.equal(r.custoTotalReaisCentavos, 34204);
});

test('resgate sem líquido preserva as cotas e não movimenta nem cobra', () => {
  const r = resgate(1, 'B');
  assert.equal(r.status, 'insuficiente');
  assert.equal(r.cotasMantidas, 1);
  assert.equal(r.taxaDolaresCentavos, 0);
  assert.equal(r.custoTotalReaisCentavos, 0);
  assert.equal(r.liquidoReaisCentavos, 0);
  assert.equal(resgate(2, 'B').status, 'ok');
});

test('aportes e resgates reconciliam exatamente para todos os cenários', () => {
  for (const id of ['A', 'B', 'C']) {
    for (const valor of [12501, 50050, 100001, 900999, 1000001, maxAporteCentavos]) {
      const r = aporte(valor, id);
      assert.equal(r.cotas * 1000 + r.residualDolaresCentavos, r.liquidoDolaresCentavos);
      assert.equal(r.saldoReaisCentavos + r.iofCentavos, valor);
      assert.ok(r.residualDolaresCentavos >= 0 && r.residualDolaresCentavos < 1000);
      const equivalenteLiquidoReais = Math.round(r.liquidoDolaresCentavos * r.cotacaoCentavos / 100);
      assert.equal(r.custoTotalReaisCentavos + equivalenteLiquidoReais, valor);
      assert.equal(r.custoTotalReaisCentavos, r.iofCentavos + r.spreadReaisCentavos + r.taxaReaisCentavos);
    }
    for (const qtd of [2, 3, 18, 197, 500, maxCotas]) {
      const r = resgate(qtd, id);
      assert.equal(r.status, 'ok');
      assert.equal(r.liquidoReaisCentavos + r.iofCentavos, r.brutoReaisCentavos);
      assert.equal(r.liquidoReaisCentavos + r.custoTotalReaisCentavos, qtd * 10 * r.cotacaoCentavos);
      assert.equal(r.custoTotalReaisCentavos, r.iofCentavos + r.spreadReaisCentavos + r.taxaReaisCentavos);
    }
  }
});

test('rejeita quantidades inválidas e identificadores de cenário desconhecidos', () => {
  for (const v of [0, -1, 1.5, NaN, Infinity, null, undefined, '100', Number.MAX_SAFE_INTEGER]) {
    assert.throws(() => aporte(v, 'A'), /aporte/);
    assert.throws(() => resgate(v, 'A'), /cotas/);
  }
  assert.throws(() => aporte(maxAporteCentavos + 1, 'A'), /aporte/);
  assert.throws(() => resgate(maxCotas + 1, 'A'), /cotas/);
  for (const id of ['Z', 'constructor', null, undefined]) {
    assert.throws(() => aporte(1020000, id), /cenário/);
    assert.throws(() => resgate(5, id), /cenário/);
  }
});
