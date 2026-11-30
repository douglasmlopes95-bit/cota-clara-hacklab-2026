# Cota Clara

Simulador educativo para o desafio 2 do HackLab Glina 2026, **Quanto vira em dólar?** Uma pessoa que está fazendo seu primeiro aporte digita um valor fictício em reais e confere o caminho até as cotas. A demonstração abre no navegador, sem cadastro.

[Abrir a demonstração](https://douglasmlopes95-bit.github.io/cota-clara-hacklab-2026/) · [Assistir ao vídeo de 2 min 07 s ou ver os slides](https://douglasmlopes95-bit.github.io/cota-clara-hacklab-2026/pitch.html)

**Experimente com R$ 10.200.** O cenário A entrega 197 cotas. Ao trocar apenas o câmbio-base de R$ 5,00 para R$ 5,50, o cenário B entrega 179. O recibo mostra o que mudou e quanto cada etapa custou.

## O que experimentar

- [Leia um recibo de R$ 800 com a Lina](https://douglasmlopes95-bit.github.io/cota-clara-hacklab-2026/?centavos=80000&cenario=A#guia-lina). Clique em **Começar o guia**, escolha a cotação usada na compra e descubra por que US$ 5,29 e R$ 26,45 representam o mesmo saldo. A cada tentativa, a personagem explica a resposta com os valores do recibo atual.
- Compare os três cenários. A diferença entre eles é a cotação-base. O aporte, a tarifa e o preço por cota permanecem comparáveis.
- Abra o **Recibo de bolso** para conferir a operação em uma tela. **Copiar recibo** inclui o texto e, na versão web, um link que reproduz o mesmo valor e cenário.
- Descubra quanto falta para a próxima cota. No cenário A, R$ 10.251,48 ainda compram 197 cotas. Com R$ 10.251,49, a compra chega a 198. O botão permite conferir esse limite.
- Experimente R$ 500 no cenário A. A compra entrega oito cotas e deixa US$ 7,06 disponíveis. Custo total e saldo que sobra aparecem em linhas separadas.
- Abra o alerta de custo e defina um percentual. Na área **Conferência**, simule o resgate de uma quantidade de cotas para ver as taxas na saída.
- Na seção **E se o mês apertar?**, o exemplo começa com R$ 3.000 para o mês e R$ 2.500 em contas. No cenário A, o saldo de R$ 500 compra oito cotas. Marque a despesa de R$ 150 na farmácia e abra o recibo do saldo de R$ 350. Agora são cinco cotas, R$ 60,30 em custos e US$ 7,94 disponíveis em dólares. Você também pode mudar a renda e as contas ou separar uma reserva em reais. Se faltar dinheiro para as despesas, a tela mostra quanto falta.

## Como reproduzir

Abra `index.html` em um navegador atual com JavaScript habilitado. O simulador funciona localmente, inclusive sem internet. Nenhuma dependência precisa ser instalada. Para executar os testes, use Node.js 18 ou posterior e rode `npm test` nesta pasta. A apresentação pode ser aberta pelo arquivo `pitch.html`.

O arquivo `calculo.js` concentra as regras de aporte e resgate. A interface chama o mesmo motor para a comparação e para o recibo de bolso. A planilha de conferência calcula por fórmulas independentes a partir dos parâmetros.

- [Baixar a planilha calculável](apoio/conferencia.xlsx)
- [Abrir os três documentos fictícios e o checklist no navegador](https://douglasmlopes95-bit.github.io/cota-clara-hacklab-2026/apoio/documentos.html)
- [Usar o roteiro de teste com uma pessoa que nunca investiu](apoio/teste-com-pessoa.md)

## Como a conta fecha

| Etapa da compra | Regra fictícia |
| --- | --- |
| Aporte | Valor positivo entre R$ 0,01 e R$ 1 bilhão |
| Imposto | 1% sobre o aporte em reais, descontado antes do câmbio |
| Câmbio-base A / B / C | R$ 5,00 / R$ 5,50 / R$ 4,50 por dólar |
| Câmbio efetivo de compra | Câmbio-base × 1,02 |
| Conversão | Saldo após o imposto ÷ câmbio efetivo |
| Tarifa e cota | US$ 10 de tarifa por operação e US$ 10 por cota |
| Saldo | Compra-se a quantidade inteira possível. O restante permanece em dólares. Se não couber uma cota, o aporte inteiro permanece em reais e as cobranças são zeradas. |

O motor trabalha com centavos inteiros. Cada etapa monetária é arredondada ao centavo mais próximo. Exatamente meio centavo arredonda para cima. O custo total em reais reúne o imposto, o equivalente em reais da tarifa e o efeito do acréscimo cambial, incluindo arredondamento. Reavaliamos dólares e cotas pelo câmbio-base para comparar quantias na mesma moeda.

No caminho inverso, vendemos cotas inteiras ao preço didático de US$ 10. Descontamos a tarifa de US$ 10, aplicamos o câmbio de venda (câmbio-base × 0,98) e cobramos 1% do valor bruto em reais. Se a venda não deixar valor líquido, a pessoa mantém as cotas. O saldo residual em dólares da compra continua separado.

## Evidências e limitações

Os testes automatizados verificam os dois exemplos do enunciado, o terceiro cenário, arredondamento de meio centavo, limite para a primeira e a próxima cota, resgate e conciliação. A conferência no navegador reproduziu 197 cotas no cenário A, 179 no B e a preservação integral de um aporte fictício de R$ 0,01. O botão da próxima cota elevou o aporte a R$ 10.251,49 e o recibo passou a 198 cotas. Em uma janela de 375 × 667 pixels, o recibo de bolso do caso A coube sem rolagem interna.

O roteiro na pasta `apoio` permite observar se quem nunca investiu consegue distinguir os custos do saldo disponível. Oriente quem conduz o teste a registrar separadamente a primeira resposta e o que a pessoa conseguiu explicar depois de receber ajuda.

As taxas, os documentos e as operações são fictícios. Os três cenários são estáticos. O simulador não consulta cotações atuais, envia ordens, identifica pessoas nem armazena o recibo em servidor. Ao compartilhar o link, o valor fictício escolhido e o cenário ficam visíveis na URL.

## Fontes, créditos e uso de IA

Lina é a mascote da Glina. As ilustrações de “Olá”, “Explicando”, “Pensando”, “Comemorando”, “Alerta” e “Cofrinho” vieram da [galeria oficial do HackLab](https://www.hacklabglina.com/#lina), que disponibiliza as poses para uso nos projetos do evento. Os arquivos em `apoio/lina/` são cópias menores em WebP com as proporções, cores e transparência preservadas. As falas da Lina no Cota Clara foram escritas para este simulador.

O enunciado da Glina fornece os exemplos A e B e a personagem educativa Lina. O cenário C, as regras didáticas do resgate, o projeto visual e os materiais de demonstração foram preparados para esta implementação. O complemento de orçamento usa valores que a própria pessoa digita e não consulta contas bancárias. O Banco Central explica que mapear ganhos e despesas ajuda a identificar o que sobra para as prioridades e despesas previsíveis menos frequentes. [Enunciado do desafio 2](https://www.hacklabglina.com/#quanto-vira-em-dolar) · [Cidadania Financeira, Banco Central do Brasil](https://www.bcb.gov.br/meubc/faqs/s/educacao-financeira-sub) · [Edital HackLab Glina 2026](https://www.hacklabglina.com/assets/docs/Edital_Hacklab_Glina_2026.pdf)

O desenvolvimento recebeu assistência de IA (OpenAI Codex) na interpretação do enunciado, criação da interface, motor de cálculo, testes, planilha, exemplos fictícios, documentação e apresentação. Resultados técnicos podem ser reproduzidos. Evidências de participantes só devem ser incluídas após testes realizados com pessoas reais.

Código, textos e materiais próprios são disponibilizados para avaliação pública no hackathon, observadas as condições do edital. A implementação usa recursos nativos de HTML, CSS e JavaScript e fontes do sistema. Nomes e referências da organização pertencem a seus titulares.
