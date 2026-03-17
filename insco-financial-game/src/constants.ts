import { Question, GameConfig } from './types';

export const DEFAULT_CONFIG: GameConfig = {
  startingValues: {
    margemFrontOffice: 350000,
    marcaPropria: 50000,
    descontosComerciais: 20000,
    receitasComerciais: 30000,
    descontosClientes: -15000,
    logisticaSPV: -10000,
    quebraConhecida: -5000,
    quebraDesconhecida: -3000,
    compensacaoQuebra: 2000,
    personnelCosts: -120000,
    eletricidade: -15000,
    limpeza: -8000,
    seguranca: -10000,
    manutencaoEquip: -5000,
    realEstateCosts: -45000,
    publicidade: -12000,
    dadosInformatica: -8000,
  },
  budgetValues: {
    margemFrontOffice: 370000,
    marcaPropria: 55000,
    descontosComerciais: 22000,
    receitasComerciais: 32000,
    descontosClientes: -14000,
    logisticaSPV: -9000,
    quebraConhecida: -4500,
    quebraDesconhecida: -2500,
    compensacaoQuebra: 2500,
    personnelCosts: -115000,
    eletricidade: -14000,
    limpeza: -7500,
    seguranca: -9500,
    manutencaoEquip: -4500,
    realEstateCosts: -45000,
    publicidade: -11000,
    dadosInformatica: -7500,
  },
  questionsPerRound: 10,
};

export const MOCK_QUESTIONS: Question[] = [
  {
    id: '1',
    category: 'Vendas',
    text: 'Um novo concorrente abriu por perto. Como respondemos?',
    options: [
      {
        text: 'Lançar uma campanha agressiva de descontos',
        eventGroups: [{
          outcomes: [
            {
              probability: 0.7,
              description: 'As vendas aumentaram mas a margem caiu.',
              impacts: [
                { field: 'margemFrontOffice', value: 20000, type: 'fixed' },
                { field: 'descontosClientes', value: -15000, type: 'fixed' }
              ]
            },
            {
              probability: 0.3,
              description: 'A campanha não atraiu novos clientes.',
              impacts: [
                { field: 'descontosClientes', value: -20000, type: 'fixed' }
              ]
            }
          ]
        }]
      },
      {
        text: 'Focar em serviço premium e fidelização',
        eventGroups: [{
          outcomes: [
            {
              probability: 1.0,
              description: 'Crescimento constante na retenção de clientes.',
              impacts: [
                { field: 'margemFrontOffice', value: 10000, type: 'fixed' },
                { field: 'personnelCosts', value: -5000, type: 'fixed' }
              ]
            }
          ]
        }]
      }
    ]
  },
  {
    id: '2',
    category: 'Operações',
    text: 'Os custos de energia estão a subir. Qual a estratégia?',
    options: [
      {
        text: 'Investir em iluminação LED e climatização eficiente',
        eventGroups: [{
          outcomes: [
            {
              probability: 0.9,
              description: 'Poupança significativa a longo prazo.',
              impacts: [
                { field: 'eletricidade', value: 5000, type: 'fixed' },
                { field: 'manutencaoEquip', value: -2000, type: 'fixed' }
              ]
            },
            {
              probability: 0.1,
              description: 'Problemas na instalação causaram paragens temporárias.',
              impacts: [
                { field: 'margemFrontOffice', value: -5000, type: 'fixed' }
              ]
            }
          ]
        }]
      },
      {
        text: 'Reduzir o horário de funcionamento da loja',
        eventGroups: [{
          outcomes: [
            {
              probability: 1.0,
              description: 'Custos mais baixos, mas também menos vendas.',
              impacts: [
                { field: 'eletricidade', value: 8000, type: 'fixed' },
                { field: 'margemFrontOffice', value: -15000, type: 'fixed' }
              ]
            }
          ]
        }]
      }
    ]
  },
  {
    id: '3',
    category: 'Pessoal',
    text: 'A rotatividade de funcionários está alta. Como melhorar a retenção?',
    options: [
      {
        text: 'Aumentar os salários base de forma generalizada',
        eventGroups: [{
          outcomes: [
            {
              probability: 1.0,
              description: 'Melhor moral, mas custos fixos mais elevados.',
              impacts: [
                { field: 'personnelCosts', value: -25000, type: 'fixed' },
                { field: 'margemFrontOffice', value: 5000, type: 'fixed' }
              ]
            }
          ]
        }]
      },
      {
        text: 'Implementar um sistema de bónus por desempenho',
        eventGroups: [{
          outcomes: [
            {
              probability: 0.6,
              description: 'A equipa de vendas está altamente motivada!',
              impacts: [
                { field: 'margemFrontOffice', value: 30000, type: 'fixed' },
                { field: 'personnelCosts', value: -10000, type: 'fixed' }
              ]
            },
            {
              probability: 0.4,
              description: 'A competição interna criou fricção.',
              impacts: [
                { field: 'personnelCosts', value: -5000, type: 'fixed' }
              ]
            }
          ]
        }]
      }
    ]
  },
  {
    id: '4',
    category: 'Marca Própria',
    text: 'Queremos expandir a nossa gama de Marca Própria. Qual o foco?',
    options: [
      {
        text: 'Produtos Premium (Gourmet)',
        eventGroups: [{
          outcomes: [
            {
              probability: 0.6,
              description: 'Sucesso: Margens elevadas e prestígio para a marca.',
              impacts: [{ field: 'marcaPropria', value: 15000, type: 'fixed' }]
            },
            {
              probability: 0.4,
              description: 'Falha: Preço demasiado alto para o nosso público.',
              impacts: [{ field: 'marcaPropria', value: -2000, type: 'fixed' }]
            }
          ]
        }]
      },
      {
        text: 'Produtos de Primeiro Preço (Económicos)',
        eventGroups: [{
          outcomes: [
            {
              probability: 1.0,
              description: 'Volume de vendas garantido, mas margem unitária baixa.',
              impacts: [{ field: 'marcaPropria', value: 8000, type: 'fixed' }]
            }
          ]
        }]
      },
      {
        text: 'Produtos Biológicos/Saudáveis',
        eventGroups: [{
          outcomes: [
            {
              probability: 0.7,
              description: 'Tendência de mercado capturada com sucesso.',
              impacts: [{ field: 'marcaPropria', value: 12000, type: 'fixed' }]
            },
            {
              probability: 0.3,
              description: 'Logística complexa reduziu os ganhos.',
              impacts: [
                { field: 'marcaPropria', value: 5000, type: 'fixed' },
                { field: 'logisticaSPV', value: -3000, type: 'fixed' }
              ]
            }
          ]
        }]
      },
      {
        text: 'Produtos de Higiene e Limpeza',
        eventGroups: [{
          outcomes: [
            {
              probability: 1.0,
              description: 'Estabilidade e recorrência de compra.',
              impacts: [{ field: 'marcaPropria', value: 6000, type: 'fixed' }]
            }
          ]
        }]
      }
    ]
  }
];
