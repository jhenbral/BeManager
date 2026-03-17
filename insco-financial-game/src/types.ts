export interface FinancialState {
  // Contribuição Total (CT) components
  margemFrontOffice: number;
  marcaPropria: number;
  descontosComerciais: number;
  receitasComerciais: number;
  descontosClientes: number;
  logisticaSPV: number;
  quebraConhecida: number;
  quebraDesconhecida: number;
  compensacaoQuebra: number;
  
  // Calculated intermediates
  quebraTotal: number;
  margemTotal: number;
  totalContribution: number;

  // Encargos
  personnelCosts: number;
  
  // Encargos de Funcionamento components
  eletricidade: number;
  limpeza: number;
  seguranca: number;
  manutencaoEquip: number;
  operatingCosts: number; // Total Funcionamento

  realEstateCosts: number; // Imobiliário (Rendas/IMI)

  // Outros Encargos components
  publicidade: number;
  dadosInformatica: number;
  otherCharges: number; // Total Outros

  // Final Result
  ebitda: number;
}

export interface Impact {
  field: keyof FinancialState;
  value: number;
  type: 'fixed' | 'percentage';
  probability?: number; // 0 to 1
}

export interface Option {
  text: string;
  preText?: string;
  riskLevel?: 1 | 2 | 3 | 4;
  eventGroups: {
    outcomes: {
      probability: number;
      impacts: Impact[];
      description: string;
      narrative?: string;
    }[];
  }[];
}

export interface Question {
  id: string;
  title?: string;
  text: string;
  category: string;
  options: Option[];
  breakingNews?: string;
}

export interface GameConfig {
  startingValues: Partial<FinancialState>;
  budgetValues: Partial<FinancialState>;
  questionsPerRound: number;
}

export interface LeaderboardEntry {
  timestamp: string;
  playerName: string;
  score: number;
  details: FinancialState;
}
