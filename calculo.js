/* Motor didático do desafio 2. Valores monetários estão em centavos da moeda indicada. */
(function (ambiente) {
  'use strict';

  const taxaFixaDolaresCentavos = 1_000;
  const precoCotaDolaresCentavos = 1_000;
  const maxAporteCentavos = 100_000_000_000;
  const maxCotas = 100_000_000;

  const cenarios = Object.freeze([
    Object.freeze({ id: 'A', cotacaoCentavos: 500 }),
    Object.freeze({ id: 'B', cotacaoCentavos: 550 }),
    Object.freeze({ id: 'C', cotacaoCentavos: 450 })
  ]);

  // Todas as quantidades são não negativas. O cálculo inteiro preserva o meio centavo.
  function arredondarProporcao(valor, multiplicador, divisor) {
    const numerador = BigInt(valor) * BigInt(multiplicador);
    const denominador = BigInt(divisor);
    return Number((2n * numerador + denominador) / (2n * denominador));
  }

  function obterCotacao(id) {
    const cenario = cenarios.find(item => item.id === id);
    if (!cenario) throw new RangeError('Escolha o cenário A, B ou C.');
    return cenario.cotacaoCentavos;
  }

  function validarInteiroPositivo(valor, limite, mensagem) {
    if (!Number.isSafeInteger(valor) || valor <= 0 || valor > limite) {
      throw new RangeError(mensagem);
    }
  }

  function emReais(centavosDeDolar, cotacaoCentavos) {
    return arredondarProporcao(centavosDeDolar, cotacaoCentavos, 100);
  }

  /**
   * Simula um aporte em centavos de real. O IOF didático de 1% é descontado no início.
   * O câmbio de compra contém spread de 2%, e o custo fixo de US$ 10 incide após o câmbio.
   * Quando nem uma cota cabe, mantém todo o valor em reais, sem câmbio ou cobranças.
   * @param {number} aporteCentavos Valor inteiro em centavos, de 1 até maxAporteCentavos.
   * @param {'A'|'B'|'C'} id Identificador da tabela fictícia.
   */
  function aporte(aporteCentavos, id) {
    validarInteiroPositivo(aporteCentavos, maxAporteCentavos, 'Informe um aporte positivo de até R$ 1 bilhão, em centavos inteiros.');
    const cotacaoCentavos = obterCotacao(id);
    const cambioEfetivoCentavos = arredondarProporcao(cotacaoCentavos, 102, 100);
    const iofCentavos = arredondarProporcao(aporteCentavos, 1, 100);
    const saldoReaisCentavos = aporteCentavos - iofCentavos;
    const dolaresCentavos = arredondarProporcao(saldoReaisCentavos, 100, cambioEfetivoCentavos);

    if (dolaresCentavos < taxaFixaDolaresCentavos + precoCotaDolaresCentavos) {
      return {
        status: 'sem-cota', aporteCentavos, cotacaoCentavos, cambioEfetivoCentavos,
        devolvidoReaisCentavos: aporteCentavos, saldoReaisCentavos: aporteCentavos,
        dolaresCentavos: 0, taxaDolaresCentavos: 0, liquidoDolaresCentavos: 0,
        cotas: 0, residualDolaresCentavos: 0, iofCentavos: 0, spreadReaisCentavos: 0,
        taxaReaisCentavos: 0, custoTotalReaisCentavos: 0, custoPercentual: 0
      };
    }

    const liquidoDolaresCentavos = dolaresCentavos - taxaFixaDolaresCentavos;
    const cotas = Math.floor(liquidoDolaresCentavos / precoCotaDolaresCentavos);
    const residualDolaresCentavos = liquidoDolaresCentavos % precoCotaDolaresCentavos;
    const spreadReaisCentavos = saldoReaisCentavos - emReais(dolaresCentavos, cotacaoCentavos);
    const taxaReaisCentavos = emReais(taxaFixaDolaresCentavos, cotacaoCentavos);
    const custoTotalReaisCentavos = iofCentavos + spreadReaisCentavos + taxaReaisCentavos;

    return {
      status: 'ok', aporteCentavos, cotacaoCentavos, cambioEfetivoCentavos,
      devolvidoReaisCentavos: 0, saldoReaisCentavos, dolaresCentavos,
      taxaDolaresCentavos: taxaFixaDolaresCentavos, liquidoDolaresCentavos, cotas,
      residualDolaresCentavos, iofCentavos, spreadReaisCentavos, taxaReaisCentavos,
      custoTotalReaisCentavos, custoPercentual: 100 * custoTotalReaisCentavos / aporteCentavos
    };
  }

  /**
   * Simula a venda de cotas inteiras pelo mesmo preço fictício de US$ 10 por cota.
   * Desconta a taxa fixa em dólar, converte com deságio de 2% e retém 1% do bruto em reais.
   * Sem saldo líquido após a taxa, mantém todas as cotas e não cobra nada.
   * @param {number} cotas Quantidade inteira de cotas, de 1 até maxCotas.
   * @param {'A'|'B'|'C'} id Identificador da tabela fictícia.
   */
  function resgate(cotas, id) {
    validarInteiroPositivo(cotas, maxCotas, 'Informe de 1 a 100 milhões de cotas inteiras.');
    const cotacaoCentavos = obterCotacao(id);
    const cambioEfetivoCentavos = arredondarProporcao(cotacaoCentavos, 98, 100);
    const brutoDolaresCentavos = cotas * precoCotaDolaresCentavos;

    if (brutoDolaresCentavos <= taxaFixaDolaresCentavos) {
      return {
        status: 'insuficiente', cotas, cotasMantidas: cotas, cotacaoCentavos,
        cambioEfetivoCentavos, brutoDolaresCentavos, taxaDolaresCentavos: 0,
        liquidoDolaresCentavos: 0, brutoReaisCentavos: 0, iofCentavos: 0,
        liquidoReaisCentavos: 0, spreadReaisCentavos: 0, taxaReaisCentavos: 0,
        custoTotalReaisCentavos: 0, custoPercentual: 0
      };
    }

    const liquidoDolaresCentavos = brutoDolaresCentavos - taxaFixaDolaresCentavos;
    const brutoReaisCentavos = emReais(liquidoDolaresCentavos, cambioEfetivoCentavos);
    const iofCentavos = arredondarProporcao(brutoReaisCentavos, 1, 100);
    const liquidoReaisCentavos = brutoReaisCentavos - iofCentavos;
    const spreadReaisCentavos = emReais(liquidoDolaresCentavos, cotacaoCentavos) - brutoReaisCentavos;
    const taxaReaisCentavos = emReais(taxaFixaDolaresCentavos, cotacaoCentavos);
    const custoTotalReaisCentavos = iofCentavos + spreadReaisCentavos + taxaReaisCentavos;
    const brutoAoCambioBase = emReais(brutoDolaresCentavos, cotacaoCentavos);

    return {
      status: 'ok', cotas, cotasMantidas: 0, cotacaoCentavos, cambioEfetivoCentavos,
      brutoDolaresCentavos, taxaDolaresCentavos: taxaFixaDolaresCentavos, liquidoDolaresCentavos,
      brutoReaisCentavos, iofCentavos, liquidoReaisCentavos, spreadReaisCentavos, taxaReaisCentavos,
      custoTotalReaisCentavos, custoPercentual: 100 * custoTotalReaisCentavos / brutoAoCambioBase
    };
  }

  // Procura o primeiro centavo que compra mais cotas, usando a mesma conta do recibo.
  function proximoAporte(aporteAtualCentavos, id) {
    const atual = aporte(aporteAtualCentavos, id);
    if (aporte(maxAporteCentavos, id).cotas <= atual.cotas) return null;
    let minimo = aporteAtualCentavos + 1;
    let maximo = maxAporteCentavos;
    while (minimo < maximo) {
      const meio = minimo + Math.floor((maximo - minimo) / 2);
      if (aporte(meio, id).cotas > atual.cotas) maximo = meio;
      else minimo = meio + 1;
    }
    return minimo;
  }

  const api = Object.freeze({ cenarios, aporte, resgate, proximoAporte, maxAporteCentavos, maxCotas, taxaFixaDolaresCentavos, precoCotaDolaresCentavos });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else ambiente.CotaClara = api;
})(globalThis);
