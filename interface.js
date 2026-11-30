(() => {
  'use strict';

  const motor = window.CotaClara;
  const el = id => document.getElementById(id);
  const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const inteiro = new Intl.NumberFormat('pt-BR');
  const brl = centavos => 'R$ ' + decimal.format(centavos / 100);
  const usd = centavos => 'US$ ' + decimal.format(centavos / 100);
  const percentual = valor => decimal.format(valor) + '%';
  const unidades = n => inteiro.format(n) + (n === 1 ? ' cota' : ' cotas');
  const saldoNaCotacaoBase = r => Math.round(r.residualDolaresCentavos * r.cotacaoCentavos / 100);
  const parametros = new URLSearchParams(location.search);
  let cenario = motor.cenarios.some(s => s.id === parametros.get('cenario')) ? parametros.get('cenario') : 'A';
  const valorLink = Number(parametros.get('centavos'));
  let valor = Number.isSafeInteger(valorLink) && valorLink > 0 && valorLink <= motor.maxAporteCentavos ? valorLink : 1020000;
  let resultado;
  let valorProximaCota;

  function lerReais(texto) {
    const limpo = texto.trim().replace(/^R\$\s*/, '');
    if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(limpo)) return NaN;
    const [reais, centavos = ''] = limpo.replace(/\./g, '').split(',');
    return Number(reais) * 100 + Number(centavos.padEnd(2, '0'));
  }

  function mostrarEtapas(linhas) {
    el('etapas').replaceChildren(...linhas.map(([titulo, explicacao, montante], indice) => {
      const item = document.createElement('li');
      const numero = document.createElement('span');
      numero.className = 'passo';
      numero.textContent = String(indice + 1).padStart(2, '0');
      numero.setAttribute('aria-hidden', 'true');
      const texto = document.createElement('div');
      const nome = document.createElement('h3');
      nome.textContent = titulo;
      const nota = document.createElement('p');
      nota.textContent = explicacao;
      texto.append(nome, nota);
      const quantia = document.createElement('span');
      quantia.className = 'montante';
      quantia.textContent = montante;
      item.append(numero, texto, quantia);
      return item;
    }));
  }

  function atualizarRecibo() {
    const r = resultado;
    const ok = r.status === 'ok';
    el('cenario-atual').textContent = 'Cenário ' + cenario;
    el('cotas').textContent = inteiro.format(r.cotas);
    el('unidade-cotas').textContent = r.cotas === 1 ? 'cota' : 'cotas';
    el('resumo').textContent = ok
      ? 'Na compra, ' + brl(r.cambioEfetivoCentavos) + ' compram US$ 1. Cada US$ 10 disponíveis após a tarifa compram uma cota.'
      : 'O aporte fica inteiro em reais. Para comprar a primeira cota, os dólares precisam cobrir a tarifa e os US$ 10 da cota.';
    el('custo').textContent = brl(r.custoTotalReaisCentavos) + ' · ' + percentual(r.custoPercentual);
    el('sobra').textContent = ok ? usd(r.residualDolaresCentavos) : brl(r.devolvidoReaisCentavos);
    el('sobra-equivalente').textContent = ok ? 'Equivale a ' + brl(saldoNaCotacaoBase(r)) + ' na cotação-base.' : '';
    el('fala').textContent = ok
      ? 'Você partiu de ' + brl(valor) + '. Vamos conferir o câmbio, as taxas e o que sobrou.'
      : 'Neste cenário, o aporte é pequeno para cobrir a tarifa e comprar a primeira cota.';
    const linhas = [['Aporte inicial', 'Este é o valor fictício que entra na conta.', brl(valor)]];
    if (ok) {
      linhas.push(
        ['Imposto simulado', 'Separamos 1% do aporte (' + brl(r.iofCentavos) + '). Este é o saldo que seguirá para o câmbio.', brl(r.saldoReaisCentavos)],
        ['De reais para dólares', 'US$ 1 vale ' + brl(r.cotacaoCentavos) + ' na cotação-base. Na compra, custa ' + brl(r.cambioEfetivoCentavos) + ' com o acréscimo de 2%. Para descobrir quantos dólares entram, dividimos ' + brl(r.saldoReaisCentavos) + ' por ' + decimal.format(r.cambioEfetivoCentavos / 100) + '.', usd(r.dolaresCentavos)],
        ['Tarifa da operação', 'Descontamos ' + usd(r.taxaDolaresCentavos) + ' uma vez. Este é o saldo disponível para comprar cotas.', usd(r.liquidoDolaresCentavos)],
        ['Compra de cotas inteiras', 'Dividimos por US$ 10,00. Depois da compra, ' + usd(r.residualDolaresCentavos) + ' fica em dólares na conta fictícia.', unidades(r.cotas)]
      );
    } else {
      linhas.push(['Aporte preservado', 'A simulação encerra sem comprar cotas ou cobrar taxas. O aporte inteiro permanece disponível.', brl(r.devolvidoReaisCentavos)]);
    }
    mostrarEtapas(linhas);
    const cotasEmReais = r.cotas * 10 * r.cotacaoCentavos;
    const sobraEmReais = ok ? saldoNaCotacaoBase(r) : valor;
    el('equacao').textContent = ok
      ? 'O saldo ficou em dólares. Para ler o mesmo saldo em reais, multiplicamos ' + usd(r.residualDolaresCentavos) + ' pela cotação-base de ' + brl(r.cotacaoCentavos) + ' por dólar. Isso equivale a ' + brl(sobraEmReais) + '. A conta fecha em ' + brl(valor) + ' = ' + brl(cotasEmReais) + ' em cotas + ' + brl(sobraEmReais) + ' de saldo + ' + brl(r.custoTotalReaisCentavos) + ' de custos.'
      : 'Saldo disponível de ' + brl(valor) + '. Custos de R$ 0,00.';
    [['barra-cotas', cotasEmReais], ['barra-sobra', sobraEmReais], ['barra-custos', r.custoTotalReaisCentavos]].forEach(([id, parcela]) => {
      el(id).style.width = (100 * parcela / valor) + '%';
    });
    el('composicao').textContent = 'Custos em reais, usando o câmbio-base como referência: imposto de ' +
      brl(r.iofCentavos) + ', acréscimo cambial e arredondamento de ' + brl(r.spreadReaisCentavos) + ' e tarifa equivalente a ' +
      brl(r.taxaReaisCentavos) + '. Juntos, representam ' + percentual(r.custoPercentual) + ' do aporte.';
    valorProximaCota = motor.proximoAporte(valor, cenario);
    el('proxima-teste').hidden = valorProximaCota === null;
    el('proxima-explicacao').textContent = valorProximaCota === null
      ? 'A próxima cota ultrapassa o limite deste simulador.'
      : 'Neste cenário, faltam ' + brl(valorProximaCota - valor) + ' no aporte para chegar a ' + unidades(r.cotas + 1) +
        '. O menor aporte que atinge essa quantidade é ' + brl(valorProximaCota) + '. Com um centavo a menos, a compra continua em ' + unidades(r.cotas) + '.';
    atualizarAlerta();
  }

  function atualizarAlerta() {
    const campo = el('limite');
    if (campo.validity.badInput || (campo.value && !campo.validity.valid)) {
      el('alerta').textContent = 'Informe um percentual de 0 a 100, com até uma casa decimal.';
      return;
    }
    if (!campo.value) {
      el('alerta').textContent = '';
      return;
    }
    const ultrapassou = resultado.custoPercentual > campo.valueAsNumber;
    el('alerta').textContent = (ultrapassou ? 'Acima do limite. ' : 'Dentro do limite. ') + 'O custo é ' +
      percentual(resultado.custoPercentual) + ' e o limite escolhido é ' + percentual(campo.valueAsNumber) + '.';
  }

  function montarCenarios() {
    const simulacoes = motor.cenarios.map(s => ({ ...s, resultado: motor.aporte(valor, s.id) }));
    const maximo = Math.max(1, ...simulacoes.map(s => s.resultado.cotas));
    el('lista-cenarios').replaceChildren(...simulacoes.map(s => {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'cenario';
      botao.dataset.cenario = s.id;
      botao.setAttribute('aria-pressed', String(s.id === cenario));
      const nome = document.createElement('b');
      nome.textContent = 'Cenário ' + s.id;
      const cambio = document.createElement('small');
      cambio.textContent = 'Dólar-base a ' + brl(s.cotacaoCentavos);
      const total = document.createElement('strong');
      total.textContent = unidades(s.resultado.cotas);
      const trilho = document.createElement('span');
      trilho.className = 'trilho';
      trilho.setAttribute('aria-hidden', 'true');
      const barra = document.createElement('i');
      barra.style.width = (100 * s.resultado.cotas / maximo) + '%';
      trilho.append(barra);
      botao.append(nome, cambio, total, trilho);
      return botao;
    }));
    const diferenca = simulacoes[0].resultado.cotas - simulacoes[1].resultado.cotas;
    el('diferenca').textContent = diferenca
      ? 'De A para B, o dólar-base sobe R$ 0,50. Com o mesmo aporte, você compra ' + unidades(diferenca) + ' a menos.'
      : 'Com esse aporte, os cenários A e B resultam na mesma quantidade de cotas inteiras.';
  }

  function mostrarResgate() {
    const entrada = el('num-resgate').value.trim();
    const n = Number(entrada);
    if (!/^\d+$/.test(entrada) || !Number.isSafeInteger(n) || n < 1 || n > motor.maxCotas) {
      el('resgate-saida').textContent = 'Informe de 1 a 100 milhões de cotas inteiras para calcular um resgate.';
      return;
    }
    const r = motor.resgate(n, cenario);
    el('resgate-saida').textContent = r.status === 'insuficiente'
      ? 'A tarifa consumiria todo o resgate. Você mantém ' + unidades(n) + ' e paga R$ 0,00.'
      : 'No cenário ' + cenario + ', ' + unidades(n) + ' valem ' + usd(r.brutoDolaresCentavos) + '. Após a tarifa de ' +
        usd(r.taxaDolaresCentavos) + ', restam ' + usd(r.liquidoDolaresCentavos) + '. Na volta, cada US$ 1 vendido rende ' +
        brl(r.cambioEfetivoCentavos) + ' (2% abaixo da base). Multiplicamos os dólares por essa cotação e chegamos a ' + brl(r.brutoReaisCentavos) +
        '. Descontando ' + brl(r.iofCentavos) + ' de imposto simulado, você recebe ' + brl(r.liquidoReaisCentavos) + '.';
  }
  function simularMes() {
    const renda = lerReais(el('renda').value);
    const contas = lerReais(el('necessarios').value);
    const farmacia = el('farmacia').checked ? 15000 : 0;
    const reservar = el('reserva').checked;
    const taxa = el('taxa-reserva').valueAsNumber;
    el('opcao-percentual').hidden = !reservar;
    el('taxa-reserva').disabled = !reservar;
    const erro = el('erro-necessarios');
    const leituras = [['renda', renda], ['necessarios', contas]];
    let invalido = '';
    let mensagem = '';
    for (const [id, quantia] of leituras) {
      const valido = Number.isSafeInteger(quantia) && quantia >= 0 && quantia <= motor.maxAporteCentavos;
      el(id).setAttribute('aria-invalid', String(!valido));
      if (!valido && !invalido) {
        invalido = id;
        mensagem = 'Em “' + (id === 'renda' ? 'Dinheiro para o mês' : 'Contas previstas') + '”, digite de R$ 0,00 a R$ 1 bilhão. Use vírgula para os centavos.';
      }
    }
    const taxaInvalida = reservar && (!Number.isInteger(taxa) || taxa < 1 || taxa > 100);
    el('taxa-reserva').setAttribute('aria-invalid', String(taxaInvalida));
    if (!invalido && taxaInvalida) {
      invalido = 'taxa-reserva';
      mensagem = 'Informe uma porcentagem inteira de 1 a 100 para guardar.';
    }
    erro.textContent = mensagem;
    erro.hidden = !invalido;
    el('resumo-rotina').replaceChildren();
    el('usar-mes').disabled = true;
    if (invalido) {
      el('saldo-mes').textContent = '—';
      el('vida-resposta').textContent = 'Revise o campo indicado para calcular o saldo.';
      return 0;
    }

    const saldoDepoisDasContas = renda - contas - farmacia;
    const saldoPositivo = Math.max(0, saldoDepoisDasContas);
    const guardado = reservar ? Math.round(saldoPositivo * taxa / 100) : 0;
    const aporte = saldoPositivo - guardado;
    el('saldo-mes').textContent = brl(aporte);

    function linha(rotulo, conteudo) {
      const item = document.createElement('div');
      const titulo = document.createElement('dt');
      titulo.textContent = rotulo;
      const montante = document.createElement('dd');
      montante.textContent = conteudo;
      item.append(titulo, montante);
      el('resumo-rotina').append(item);
    }
    if (farmacia) linha('Despesa de farmácia', brl(farmacia));
    if (reservar) linha('Guardado em reais', brl(guardado));
    if (aporte === 0) {
      el('vida-resposta').textContent = saldoDepoisDasContas < 0
        ? 'Faltam ' + brl(-saldoDepoisDasContas) + ' para cobrir as despesas deste mês. Não há saldo para converter.'
        : guardado ? 'Você guardou todo o saldo em reais. Nenhum valor será convertido.'
        : 'As despesas ocupam todo o dinheiro do mês. Nenhum valor será convertido.';
    } else {
      const simulacao = motor.aporte(aporte, cenario);
      el('vida-resposta').textContent = simulacao.status === 'ok'
        ? 'No cenário ' + cenario + ', esse saldo compra ' + unidades(simulacao.cotas) + '.'
        : 'Ainda não cabe uma cota no cenário ' + cenario + '. O saldo fica em reais, sem cobrança.';
      linha('Custo total', brl(simulacao.custoTotalReaisCentavos));
      linha('Saldo após a compra', simulacao.status === 'ok' ? usd(simulacao.residualDolaresCentavos) : brl(aporte));
      el('usar-mes').disabled = false;
    }
    if (farmacia) {
      const saldoSemFarmacia = Math.max(0, renda - contas);
      const aporteSemFarmacia = saldoSemFarmacia - (reservar ? Math.round(saldoSemFarmacia * taxa / 100) : 0);
      if (aporteSemFarmacia > 0) {
        linha('Sem a ida à farmácia', brl(aporteSemFarmacia) + ' · ' + unidades(motor.aporte(aporteSemFarmacia, cenario).cotas));
      }
    }
    return aporte;
  }

  function abrirCompacto() {
    const r = resultado;
    const pronto = r.status === 'ok';
    el('compacto-entrada').textContent = 'Cenário ' + cenario + ' · Aporte de ' + brl(valor);
    const linhas = pronto ? [
      ['Imposto simulado (1%)', brl(r.iofCentavos)],
      ['Para comprar US$ 1', brl(r.cambioEfetivoCentavos)],
      ['Após trocar reais por dólares', usd(r.dolaresCentavos)],
      ['Tarifa fixa', usd(r.taxaDolaresCentavos)],
      ['Cotas a US$ 10', unidades(r.cotas)],
      ['Saldo disponível', usd(r.residualDolaresCentavos)],
      ['Custo total', brl(r.custoTotalReaisCentavos)]
    ] : [['Cotas compradas', '0'], ['Custos', brl(0)], ['Saldo disponível', brl(valor)]];
    el('compacto-linhas').replaceChildren(...linhas.flatMap(([rotulo, conteudo]) => {
      const termo = document.createElement('dt');
      termo.textContent = rotulo;
      const definicao = document.createElement('dd');
      definicao.textContent = conteudo;
      return [termo, definicao];
    }));
    el('compacto-fala').textContent = pronto
      ? 'O saldo fica em dólares. Para saber quanto ele representa em reais, multiplique ' + usd(r.residualDolaresCentavos) + ' por ' + decimal.format(r.cotacaoCentavos / 100) + '. São ' + brl(saldoNaCotacaoBase(r)) + ' na cotação-base. — Lina'
      : 'O aporte não cobre a tarifa e a primeira cota. Seu dinheiro continua em reais. — Lina';
    el('compacto').showModal();
  }

  function atualizar(anunciar) {
    resultado = motor.aporte(valor, cenario);
    el('valor').value = decimal.format(valor / 100);
    el('erro-valor').hidden = true;
    el('valor').removeAttribute('aria-invalid');
    el('aviso-copia').textContent = '';
    atualizarRecibo();
    montarCenarios();
    mostrarResgate();
    simularMes();
    if (anunciar) el('anuncio').textContent = 'Recibo atualizado. Cenário ' + cenario + ', ' + brl(valor) + ', ' + unidades(resultado.cotas) + '.';
  }

  el('entrada').addEventListener('submit', evento => {
    evento.preventDefault();
    const novo = lerReais(el('valor').value);
    if (!Number.isSafeInteger(novo) || novo < 1 || novo > motor.maxAporteCentavos) {
      const erro = el('erro-valor');
      erro.textContent = 'Digite de R$ 0,01 a R$ 1 bilhão. Use vírgula para centavos. O recibo ainda mostra ' + brl(valor) + '.';
      erro.hidden = false;
      el('valor').setAttribute('aria-invalid', 'true');
      el('valor').focus();
      el('anuncio').textContent = erro.textContent;
      return;
    }
    valor = novo;
    atualizar(true);
  });
  document.querySelector('.atalhos').addEventListener('click', evento => {
    const botao = evento.target.closest('[data-valor]');
    if (botao) { valor = Number(botao.dataset.valor); atualizar(true); }
  });
  el('lista-cenarios').addEventListener('click', evento => {
    const botao = evento.target.closest('[data-cenario]');
    if (!botao) return;
    cenario = botao.dataset.cenario;
    atualizar(true);
    el('lista-cenarios').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  });
  el('form-resgate').addEventListener('submit', evento => { evento.preventDefault(); mostrarResgate(); });
  el('plano-mes').addEventListener('input', simularMes);
  el('plano-mes').addEventListener('submit', evento => {
    evento.preventDefault();
    const saldo = simularMes();
    if (saldo <= 0) return;
    valor = saldo;
    atualizar(true);
    el('titulo-recibo').focus();
    el('recibo').scrollIntoView({ block: 'start' });
  });
  el('limite').addEventListener('input', atualizarAlerta);
  el('proxima-teste').addEventListener('click', () => {
    if (valorProximaCota === null) return;
    valor = valorProximaCota;
    atualizar(true);
    el('valor').focus();
  });
  el('imprimir').addEventListener('click', () => window.print());
  el('ver-compacto').addEventListener('click', abrirCompacto);
  el('fechar-compacto').addEventListener('click', () => el('compacto').close());
  el('copiar').addEventListener('click', async () => {
    const linhas = Array.from(el('etapas').querySelectorAll('li')).map(li =>
      li.querySelector('h3').textContent + ' — ' + li.querySelector('.montante').textContent + '. ' + li.querySelector('p').textContent);
    let texto = ['Cota Clara • Recibo fictício • Cenário ' + cenario, ...linhas, el('equacao').textContent].join('\n');
    if (location.protocol === 'https:' || location.protocol === 'http:') {
      const url = new URL(location.href);
      url.search = new URLSearchParams({ centavos: String(valor), cenario, recibo: '1' }).toString();
      url.hash = 'recibo';
      texto += '\n' + url.href;
    }
    try {
      await navigator.clipboard.writeText(texto);
      el('aviso-copia').textContent = 'Recibo copiado. Ele está pronto para colar em uma mensagem.';
    } catch {
      const caixa = document.createElement('textarea');
      caixa.readOnly = true;
      caixa.value = texto;
      caixa.setAttribute('aria-label', 'Texto do recibo para copiar');
      el('aviso-copia').textContent = 'Selecione e copie o recibo abaixo.';
      el('aviso-copia').append(document.createElement('br'), caixa);
      caixa.focus();
      caixa.select();
    }
  });
  atualizar(false);
  if (parametros.get('recibo') === '1') abrirCompacto();
})();
