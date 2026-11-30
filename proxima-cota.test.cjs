const { test } = require('node:test');
const assert = require('node:assert/strict');
const { aporte, proximoAporte, cenarios, maxAporteCentavos } = require('./calculo.js');

test('o acréscimo para a próxima cota é mínimo, inclusive na primeira compra', () => {
  for (const { id } of cenarios) {
    for (const valor of [1, 3100, 50000, 1020000, 2500000, 999999977]) {
      const antes = aporte(valor, id).cotas;
      const proximo = proximoAporte(valor, id);
      assert.ok(proximo > valor);
      assert.equal(aporte(proximo - 1, id).cotas, antes);
      assert.equal(aporte(proximo, id).cotas, antes + 1);
    }
    assert.equal(proximoAporte(maxAporteCentavos, id), null);
  }
});
