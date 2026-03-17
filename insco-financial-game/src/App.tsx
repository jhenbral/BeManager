import React, { useState, useEffect, useMemo, Component, ErrorInfo, ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  TrendingUp, 
  Users, 
  Settings, 
  Trophy, 
  Play, 
  ChevronRight, 
  ChevronDown,
  AlertCircle,
  BarChart3,
  DollarSign,
  Building2,
  Zap,
  Lock,
  Trash2,
  Save
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { FinancialState, Question, GameConfig, Option, Impact, LeaderboardEntry } from './types';
import { DEFAULT_CONFIG, MOCK_QUESTIONS } from './constants';

// --- Error Boundary ---
class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean, error: Error | null }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-6">
          <div className="bg-zinc-900 border border-rose-500/50 p-8 rounded-2xl max-w-md w-full space-y-4">
            <div className="flex items-center gap-3 text-rose-500">
              <AlertCircle size={32} />
              <h2 className="text-xl font-bold uppercase tracking-tight">Ocorreu um erro</h2>
            </div>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Pedimos desculpa, mas algo correu mal. O erro foi registado e estamos a trabalhar para o resolver.
            </p>
            <pre className="bg-black/50 p-4 rounded-lg text-[10px] font-mono text-rose-400 overflow-auto max-h-40">
              {this.state.error?.message}
            </pre>
            <button 
              onClick={() => window.location.reload()}
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-black font-bold py-3 rounded-xl transition-all"
            >
              RECARREGAR APLICAÇÃO
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// --- Financial Engine ---
const calculateFinancials = (base: Partial<FinancialState>, impacts: Impact[] = []): FinancialState => {
  const state = { ...base } as FinancialState;

  // Apply impacts
  impacts.forEach(impact => {
    const current = state[impact.field] || 0;
    if (impact.type === 'fixed') {
      (state[impact.field] as number) = current + impact.value;
    } else {
      (state[impact.field] as number) = current * (1 + impact.value / 100);
    }
  });

  // Cascade Logic based on hierarchy
  
  // 1. Quebra Total
  state.quebraTotal = (state.quebraConhecida || 0) + 
                      (state.quebraDesconhecida || 0) + 
                      (state.compensacaoQuebra || 0);

  // 2. Margem Total (Now only Front Office + Marca Própria)
  state.margemTotal = (state.margemFrontOffice || 0) + 
                      (state.marcaPropria || 0);

  // 3. Contribuição Total (CT) (Now includes the items that moved up)
  state.totalContribution = state.margemTotal +
                            (state.descontosComerciais || 0) + 
                            (state.receitasComerciais || 0) + 
                            (state.descontosClientes || 0) + 
                            (state.logisticaSPV || 0) + 
                            state.quebraTotal;

  // 4. Encargos de Funcionamento
  state.operatingCosts = (state.eletricidade || 0) + 
                         (state.limpeza || 0) + 
                         (state.seguranca || 0) + 
                         (state.manutencaoEquip || 0);

  // 5. Outros Encargos Actividade
  state.otherCharges = (state.publicidade || 0) + 
                       (state.dadosInformatica || 0);

  // 6. EBITDA (Resultado Final)
  state.ebitda = state.totalContribution + 
                 (state.personnelCosts || 0) + 
                 state.operatingCosts + 
                 (state.realEstateCosts || 0) + 
                 state.otherCharges;

  return state;
};

// --- Helpers ---
const formatCurrency = (val: number) => {
  return new Intl.NumberFormat('pt-PT', { 
    style: 'currency', 
    currency: 'EUR',
    maximumFractionDigits: 0 
  }).format(val);
};

// --- Components ---

const FinancialRow = ({ 
  label, 
  value, 
  budget, 
  isTotal = false, 
  depth = 0,
  hasChildren = false,
  isOpen = false,
  onToggle
}: { 
  label: string, 
  value: number, 
  budget: number, 
  isTotal?: boolean, 
  depth?: number,
  hasChildren?: boolean,
  isOpen?: boolean,
  onToggle?: () => void
}) => {
  const [highlight, setHighlight] = useState<'positive' | 'negative' | null>(null);
  const prevValue = React.useRef(value);

  useEffect(() => {
    if (value !== prevValue.current) {
      const diff = value - prevValue.current;
      // For costs (negative), a positive diff means cost decreased (good)
      // For revenue (positive), a positive diff means revenue increased (good)
      // So diff > 0 is always positive effect in this model
      setHighlight(diff > 0 ? 'positive' : 'negative');
      const timer = setTimeout(() => setHighlight(null), 1000);
      prevValue.current = value;
      return () => clearTimeout(timer);
    }
  }, [value]);

  const getStatusColor = () => {
    const diff = value - budget;
    const threshold = Math.abs(budget) * 0.02; // 2% threshold
    
    // For costs (negative values), being "higher" (less negative) is good
    // For revenue (positive values), being higher is good
    // So value >= budget is generally good
    if (value >= budget) return 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]';
    if (value >= budget - threshold) return 'bg-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.6)]';
    return 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]';
  };

  return (
    <motion.div 
      initial={false}
      animate={{
        backgroundColor: highlight === 'positive' 
          ? 'rgba(16, 185, 129, 0.15)' 
          : highlight === 'negative' 
          ? 'rgba(244, 63, 94, 0.15)' 
          : isTotal ? 'rgba(24, 24, 27, 0.4)' : 'transparent',
      }}
      transition={{ duration: 0.3 }}
      className={`flex items-center py-1.5 border-b border-zinc-800/30 relative overflow-hidden ${isTotal ? 'font-bold text-emerald-400 px-2 -mx-2 mt-1' : ''} ${depth > 0 ? 'text-zinc-300 text-sm' : 'text-zinc-200'} ${hasChildren ? 'cursor-pointer hover:bg-zinc-800/20' : ''}`} 
      style={{ paddingLeft: `${depth * 1.25}rem` }}
      onClick={hasChildren ? onToggle : undefined}
    >
      {highlight && (
        <motion.div
          initial={{ x: '-100%' }}
          animate={{ x: '100%' }}
          transition={{ duration: 0.5, ease: "linear" }}
          className={`absolute inset-0 pointer-events-none opacity-20 bg-gradient-to-r from-transparent ${highlight === 'positive' ? 'via-emerald-400' : 'via-rose-400'} to-transparent`}
        />
      )}
      
      <span className="flex-1 font-mono uppercase tracking-wider text-[10px] opacity-80 flex items-center gap-2">
        {hasChildren && (
          <span className="text-zinc-500">
            {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </span>
        )}
        {!hasChildren && depth > 0 && <span className="text-zinc-600">{'└─ '.repeat(depth)}</span>}
        {label}
      </span>
      <div className="flex gap-8 min-w-[200px] justify-end items-center">
        <div className="flex items-center gap-2 w-28 justify-end">
          <div className={`w-2 h-2 rounded-full flex-shrink-0 transition-colors duration-500 ${getStatusColor()}`} />
          <span className={`font-mono tabular-nums text-xs transition-colors duration-300 ${highlight === 'positive' ? 'text-emerald-400' : highlight === 'negative' ? 'text-rose-400' : ''}`}>
            {formatCurrency(value)}
          </span>
        </div>
        <span className="font-mono tabular-nums w-24 text-right text-xs text-zinc-500">
          {formatCurrency(budget)}
        </span>
      </div>
    </motion.div>
  );
};

const IncomeStatement = ({ financials, budget }: { financials: FinancialState, budget?: FinancialState }) => {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    "Contribuição Total (CT)": true,
    "Encargos de Funcionamento": false,
    "Outros Encargos Actividade": false,
    "Margem Total": false,
    "Quebra Total": false
  });

  const toggle = (label: string) => {
    setExpanded(prev => ({ ...prev, [label]: !prev[label] }));
  };

  const budgetValues = budget || financials;

  return (
    <div className="space-y-0.5">
      <FinancialRow label="EBITDA (Resultado Final)" value={financials.ebitda} budget={budgetValues.ebitda} isTotal />
      
      <FinancialRow 
        label="Contribuição Total (CT)" 
        value={financials.totalContribution} 
        budget={budgetValues.totalContribution} 
        isTotal 
        hasChildren 
        isOpen={expanded["Contribuição Total (CT)"]}
        onToggle={() => toggle("Contribuição Total (CT)")}
      />
      
      <AnimatePresence>
        {expanded["Contribuição Total (CT)"] && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <FinancialRow 
              label="Margem Total" 
              value={financials.margemTotal} 
              budget={budgetValues.margemTotal} 
              depth={1} 
              hasChildren
              isOpen={expanded["Margem Total"]}
              onToggle={() => toggle("Margem Total")}
            />
            {expanded["Margem Total"] && (
              <>
                <FinancialRow label="Margem Front-office" value={financials.margemFrontOffice} budget={budgetValues.margemFrontOffice} depth={2} />
                <FinancialRow label="Marca Própria" value={financials.marcaPropria} budget={budgetValues.marcaPropria} depth={2} />
              </>
            )}
            
            <FinancialRow label="Descontos Comerciais" value={financials.descontosComerciais} budget={budgetValues.descontosComerciais} depth={1} />
            <FinancialRow label="Receitas Comerciais" value={financials.receitasComerciais} budget={budgetValues.receitasComerciais} depth={1} />
            <FinancialRow label="Descontos a Clientes" value={financials.descontosClientes} budget={budgetValues.descontosClientes} depth={1} />
            <FinancialRow label="Logística e SPV" value={financials.logisticaSPV} budget={budgetValues.logisticaSPV} depth={1} />
            
            <FinancialRow 
              label="Quebra Total" 
              value={financials.quebraTotal} 
              budget={budgetValues.quebraTotal} 
              depth={1} 
              hasChildren
              isOpen={expanded["Quebra Total"]}
              onToggle={() => toggle("Quebra Total")}
            />
            {expanded["Quebra Total"] && (
              <>
                <FinancialRow label="Quebra Conhecida" value={financials.quebraConhecida} budget={budgetValues.quebraConhecida} depth={2} />
                <FinancialRow label="Quebra Desconhecida" value={financials.quebraDesconhecida} budget={budgetValues.quebraDesconhecida} depth={2} />
                <FinancialRow label="Compensação de Quebra" value={financials.compensacaoQuebra} budget={budgetValues.compensacaoQuebra} depth={2} />
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <FinancialRow label="Encargos com Pessoal" value={financials.personnelCosts} budget={budgetValues.personnelCosts} isTotal />
      
      <FinancialRow 
        label="Encargos de Funcionamento" 
        value={financials.operatingCosts} 
        budget={budgetValues.operatingCosts} 
        isTotal 
        hasChildren
        isOpen={expanded["Encargos de Funcionamento"]}
        onToggle={() => toggle("Encargos de Funcionamento")}
      />
      <AnimatePresence>
        {expanded["Encargos de Funcionamento"] && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <FinancialRow label="Eletricidade" value={financials.eletricidade} budget={budgetValues.eletricidade} depth={1} />
            <FinancialRow label="Limpeza" value={financials.limpeza} budget={budgetValues.limpeza} depth={1} />
            <FinancialRow label="Segurança" value={financials.seguranca} budget={budgetValues.seguranca} depth={1} />
            <FinancialRow label="Manutenção Equip." value={financials.manutencaoEquip} budget={budgetValues.manutencaoEquip} depth={1} />
          </motion.div>
        )}
      </AnimatePresence>

      <FinancialRow label="Imobiliário (Rendas/IMI)" value={financials.realEstateCosts} budget={budgetValues.realEstateCosts} isTotal />
      
      <FinancialRow 
        label="Outros Encargos Actividade" 
        value={financials.otherCharges} 
        budget={budgetValues.otherCharges} 
        isTotal 
        hasChildren
        isOpen={expanded["Outros Encargos Actividade"]}
        onToggle={() => toggle("Outros Encargos Actividade")}
      />
      <AnimatePresence>
        {expanded["Outros Encargos Actividade"] && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <FinancialRow label="Publicidade" value={financials.publicidade} budget={budgetValues.publicidade} depth={1} />
            <FinancialRow label="Dados e Informática" value={financials.dadosInformatica} budget={budgetValues.dadosInformatica} depth={1} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const TypingEffect = ({ text, speed = 30 }: { text: string, speed?: number }) => {
  const [displayedText, setDisplayedText] = useState('');
  
  useEffect(() => {
    let i = 0;
    setDisplayedText('');
    const timer = setInterval(() => {
      if (i < text.length) {
        setDisplayedText(prev => prev + text.charAt(i));
        i++;
      } else {
        clearInterval(timer);
      }
    }, speed);
    return () => clearInterval(timer);
  }, [text, speed]);

  return <span>{displayedText}</span>;
};

export default function App() {
  const [gameState, setGameState] = useState<'start' | 'playing' | 'end' | 'admin' | 'menu'>('start');
  const [config, setConfig] = useState<GameConfig>(DEFAULT_CONFIG);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [accumulatedImpacts, setAccumulatedImpacts] = useState<Impact[]>([]);
  const [history, setHistory] = useState<{question: string, description: string}[]>([]);
  const [playerName, setPlayerName] = useState('');
  const [adminCode, setAdminCode] = useState('');
  const [showAdminError, setShowAdminError] = useState(false);
  const [fetchedQuestions, setFetchedQuestions] = useState<Question[]>([]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [selectedEntry, setSelectedEntry] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    outcome: any;
    impacts: Impact[];
  } | null>(null);
  const [adminTab, setAdminTab] = useState<'settings' | 'questions'>('settings');
  const [newQuestion, setNewQuestion] = useState<Question>({
    id: '',
    category: '',
    title: '',
    text: '',
    breakingNews: '',
    options: [
      { text: '', preText: '', riskLevel: 1, eventGroups: [{ outcomes: [{ probability: 1, description: '', impacts: [] }] }] }
    ]
  });

  const [isEditing, setIsEditing] = useState(false);
  const [isAdminSidebarOpen, setIsAdminSidebarOpen] = useState(true);
  const [currentBreakingNews, setCurrentBreakingNews] = useState<string | null>(null);
  const [npcFeedback, setNpcFeedback] = useState<{ character: string, message: string } | null>(null);
  const [npcs, setNpcs] = useState<any[]>([]);

  const playSound = (type: 'positive' | 'negative') => {
    const audio = new Audio(type === 'positive' 
      ? 'https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3' // Cash register
      : 'https://assets.mixkit.co/active_storage/sfx/951/951-preview.mp3'   // Error/Alert
    );
    audio.volume = 0.3;
    audio.play().catch(e => console.log("Audio play failed", e));
  };

  // Fetch Questions, Leaderboard, Config and NPCs
  useEffect(() => {
    const fetchData = async () => {
      try {
        const qRes = await fetch('/api/questions');
        const qData = await qRes.json();
        if (Array.isArray(qData)) setFetchedQuestions(qData);

        const lRes = await fetch('/api/leaderboard');
        const lData = await lRes.json();
        setLeaderboard(Array.isArray(lData) ? lData : []);

        const cRes = await fetch('/api/config');
        const cData = await cRes.json();
        if (cData) setConfig(cData);

        const nRes = await fetch('/api/npc');
        const nData = await nRes.json();
        if (Array.isArray(nData)) setNpcs(nData);
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };
    fetchData();
  }, [gameState]);

  // Derived Financials
  const currentFinancials = useMemo(() => 
    calculateFinancials(config.startingValues, accumulatedImpacts), 
  [config.startingValues, accumulatedImpacts]);

  const budgetFinancials = useMemo(() => 
    calculateFinancials(config.budgetValues, []), 
  [config.budgetValues]);

  const ebitdaGap = budgetFinancials.ebitda - currentFinancials.ebitda;

  const questions = useMemo(() => {
    const pool = fetchedQuestions.length > 0 ? fetchedQuestions : MOCK_QUESTIONS;
    return [...pool].sort(() => Math.random() - 0.5).slice(0, config.questionsPerRound);
  }, [config.questionsPerRound, gameState === 'playing', fetchedQuestions]); // Re-shuffle when game starts

  const handleOptionSelect = (option: Option) => {
    const selectedOutcomes = option.eventGroups.map(group => {
      const rand = Math.random();
      let cumulativeProb = 0;
      let selected = group.outcomes[0];

      for (const outcome of group.outcomes) {
        cumulativeProb += outcome.probability;
        if (rand <= cumulativeProb) {
          selected = outcome;
          break;
        }
      }
      return selected;
    });

    const allImpacts = selectedOutcomes.flatMap(outcome => outcome.impacts);
    
    // Calculate absolute values for display
    const displayImpacts = allImpacts.map(imp => {
      const currentValue = currentFinancials[imp.field] || 0;
      const absoluteValue = imp.type === 'fixed' 
        ? imp.value 
        : currentValue * (imp.value / 100);
      
      return {
        ...imp,
        displayValue: absoluteValue
      };
    });

    // Sound effect
    const totalImpactValue = displayImpacts.reduce((sum, imp) => sum + imp.displayValue, 0);
    playSound(totalImpactValue >= 0 ? 'positive' : 'negative');

    // NPC Feedback
    const riskLevel = option.riskLevel || 1;
    const relevantNpcs = npcs.filter(n => n.riskLevel === riskLevel);
    if (relevantNpcs.length > 0) {
      const randomNpc = relevantNpcs[Math.floor(Math.random() * relevantNpcs.length)];
      setNpcFeedback(randomNpc);
    } else {
      setNpcFeedback(null);
    }

    setFeedback({
      outcome: {
        description: selectedOutcomes.map(o => o.description).join("\n")
      },
      impacts: displayImpacts.map(imp => ({
        field: imp.field,
        value: imp.displayValue,
        type: 'fixed' as const
      }))
    });
  };

  const proceedAfterFeedback = () => {
    if (!feedback) return;
    
    setAccumulatedImpacts(prev => [...prev, ...feedback.impacts]);
    setHistory(prev => [...prev, { 
      question: questions[currentQuestionIndex].text, 
      description: feedback.outcome.description 
    }]);
    setFeedback(null);
    setNpcFeedback(null);

    // Check for Breaking News
    const nextNews = questions[currentQuestionIndex].breakingNews;
    if (nextNews && nextNews.trim() !== "") {
      setCurrentBreakingNews(nextNews);
    } else {
      moveToNextStep();
    }
  };

  const moveToNextStep = () => {
    setCurrentBreakingNews(null);
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      // Add a small delay for a smoother transition to let the user see the final impacts
      setTimeout(() => {
        submitScore();
        setGameState('end');
      }, 1500);
    }
  };

  const submitScore = async () => {
    setIsSubmitting(true);
    try {
      await fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerName,
          score: currentFinancials.ebitda,
          details: currentFinancials
        })
      });
      // Refresh leaderboard
      const lRes = await fetch('/api/leaderboard');
      const lData = await lRes.json();
      setLeaderboard(Array.isArray(lData) ? lData : []);
    } catch (error) {
      console.error("Error submitting score:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetGame = () => {
    setAccumulatedImpacts([]);
    setCurrentQuestionIndex(0);
    setHistory([]);
    setGameState('start');
  };

  const handleAdminAccess = () => {
    if (adminCode === '1234') {
      setGameState('admin');
      setShowAdminError(false);
    } else {
      setShowAdminError(true);
    }
  };

  const saveConfig = async () => {
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      if (res.ok) {
        alert('Configuração sincronizada com o Google Sheets com sucesso!');
      }
    } catch (error) {
      console.error("Error saving config:", error);
      alert('Erro ao sincronizar configuração.');
    }
  };

  const saveNewQuestion = async () => {
    try {
      const url = isEditing ? `/api/questions/${newQuestion.id}` : '/api/questions';
      const method = isEditing ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newQuestion)
      });
      if (res.ok) {
        alert(isEditing ? 'Questão atualizada com sucesso!' : 'Questão guardada com sucesso!');
        // Reset form
        setNewQuestion({
          id: '',
          category: '',
          title: '',
          text: '',
          breakingNews: '',
          options: [{ text: '', preText: '', riskLevel: 1, eventGroups: [{ outcomes: [{ probability: 1, description: '', impacts: [] }] }] }]
        });
        setIsEditing(false);
        // Refresh questions
        const qRes = await fetch('/api/questions');
        const qData = await qRes.json();
        setFetchedQuestions(qData);
      }
    } catch (error) {
      console.error("Error saving question:", error);
      alert('Erro ao guardar questão.');
    }
  };

  const deleteQuestion = async (id: string) => {
    if (!confirm('Tem a certeza que deseja eliminar esta questão?')) return;
    try {
      const res = await fetch(`/api/questions/${id}`, { method: 'DELETE' });
      if (res.ok) {
        alert('Questão eliminada com sucesso!');
        const qRes = await fetch('/api/questions');
        const qData = await qRes.json();
        setFetchedQuestions(qData);
      }
    } catch (error) {
      console.error("Error deleting question:", error);
    }
  };

  const editQuestion = (q: Question) => {
    setNewQuestion(q);
    setIsEditing(true);
    setAdminTab('questions');
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 selection:bg-emerald-500/30">
      {/* Header */}
      <nav className="border-b border-zinc-800 bg-black/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-emerald-500 rounded flex items-center justify-center">
              <TrendingUp className="text-black w-5 h-5" />
            </div>
            <h1 className="font-bold tracking-tighter text-xl uppercase italic">BE <span className="text-emerald-500">MANAGER</span></h1>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setGameState('admin')}
              className="p-2 hover:bg-zinc-800 rounded-full transition-colors text-zinc-500 hover:text-zinc-200"
            >
              <Settings size={20} />
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-[1400px] mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Main Content Area */}
        <div className={`${(gameState === 'admin' || gameState === 'end') ? 'lg:col-span-12' : 'lg:col-span-7'} space-y-6`}>
          <AnimatePresence mode="wait">
            {gameState === 'start' && (
              <motion.div 
                key="start"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-12 text-center space-y-8"
              >
                <div className="space-y-4">
                  <h2 className="text-4xl font-bold tracking-tight">Pronto para gerir a loja?</h2>
                  <p className="text-zinc-400 max-w-md mx-auto">
                    Assume o controlo da performance financeira. Toma decisões estratégicas para atingir o EBITDA alvo.
                  </p>
                </div>
                <div className="max-w-xs mx-auto space-y-4">
                  <input 
                    type="text" 
                    placeholder="Introduz o teu nome"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all font-mono"
                  />
                  <button 
                    onClick={() => setGameState('playing')}
                    disabled={!playerName}
                    className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:hover:bg-emerald-500 text-black font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all"
                  >
                    <Play size={20} fill="currentColor" />
                    INICIAR SIMULAÇÃO
                  </button>
                </div>
              </motion.div>
            )}

            {gameState === 'playing' && (
              <motion.div 
                key="playing"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-zinc-500 uppercase tracking-widest">
                    Decisão {currentQuestionIndex + 1} de {questions.length}
                  </span>
                  <div className="h-1 w-32 bg-zinc-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-emerald-500 transition-all duration-500" 
                      style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
                    />
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  {!feedback ? (
                    <motion.div 
                      key="question"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 space-y-8"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="text-emerald-500 text-[10px] font-bold uppercase tracking-widest px-2 py-1 bg-emerald-500/10 rounded">
                            {questions[currentQuestionIndex].category}
                          </span>
                          {questions[currentQuestionIndex].title && (
                            <span className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">
                              {questions[currentQuestionIndex].title}
                            </span>
                          )}
                        </div>
                        <div className="prose prose-invert max-w-none">
                          <div className="text-2xl font-medium leading-tight whitespace-pre-wrap">
                            <ReactMarkdown>
                              {questions[currentQuestionIndex].text}
                            </ReactMarkdown>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg w-fit">
                          <Zap size={14} className="text-emerald-500" />
                          <span className="text-xs font-bold text-emerald-500 uppercase tracking-widest">Escolhe a tua estratégia de gestão:</span>
                        </div>
                        
                        <div className="grid gap-4">
                        {questions[currentQuestionIndex].options.map((option, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleOptionSelect(option)}
                            className="group relative flex flex-col gap-2 p-6 bg-black/40 border border-zinc-800 rounded-xl hover:border-emerald-500/50 hover:bg-emerald-500/5 transition-all text-left"
                          >
                            <div className="flex items-center justify-between w-full">
                              <span className="text-zinc-200 group-hover:text-white transition-colors whitespace-pre-wrap">
                                {option.text}
                              </span>
                              <ChevronRight className="text-zinc-600 group-hover:text-emerald-500 transition-colors shrink-0" />
                            </div>
                            {option.preText && (
                              <div className="text-xs text-zinc-500 font-mono italic border-t border-zinc-800/50 pt-2 mt-1">
                                {option.preText}
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                  ) : (
                    <motion.div 
                      key="feedback"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 space-y-8"
                    >
                      <div className="space-y-6">
                        <div className="flex items-center gap-3 text-emerald-500">
                          <Zap size={20} />
                          <h3 className="text-sm font-bold uppercase tracking-widest">Resultado da Decisão</h3>
                        </div>
                        <p className="text-xl text-zinc-200 leading-relaxed italic whitespace-pre-wrap">
                          "{feedback.outcome.description}"
                        </p>

                        {npcFeedback && (
                          <motion.div 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-black/40 border border-zinc-800 rounded-xl p-6 flex gap-4 items-start"
                          >
                            <div className="w-12 h-12 rounded-full bg-zinc-800 flex-shrink-0 flex items-center justify-center border border-zinc-700">
                              <Users className="text-zinc-400" size={24} />
                            </div>
                            <div className="space-y-1">
                              <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">{npcFeedback.character}</p>
                              <p className="text-sm text-zinc-300 leading-relaxed italic">"{npcFeedback.message}"</p>
                            </div>
                          </motion.div>
                        )}
                      </div>

                      <div className="space-y-4">
                        <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Impactos na Conta de Exploração</h4>
                        <div className="grid gap-2">
                          {feedback.impacts.map((imp, idx) => (
                            <div key={idx} className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-zinc-800/50">
                              <span className="text-xs font-mono uppercase text-zinc-400">{imp.field}</span>
                              <span className={`font-mono text-sm font-bold ${imp.value >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {imp.value >= 0 ? '+' : ''}{formatCurrency(imp.value)}
                              </span>
                            </div>
                          ))}
                          {feedback.impacts.length === 0 && (
                            <p className="text-xs text-zinc-500 italic">Sem impactos financeiros diretos nesta decisão.</p>
                          )}
                        </div>
                      </div>

                      <button 
                        onClick={proceedAfterFeedback}
                        className="w-full bg-emerald-500 text-black font-bold py-4 rounded-xl hover:bg-emerald-400 transition-all flex items-center justify-center gap-2"
                      >
                        {currentQuestionIndex < questions.length - 1 ? 'CONTINUAR' : 'FINALIZAR JOGO'}
                        <ChevronRight size={20} />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {currentBreakingNews && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm"
                    >
                      <div className="bg-zinc-900 border-2 border-rose-500 rounded-3xl p-12 max-w-2xl w-full text-center space-y-8 shadow-[0_0_50px_rgba(244,63,94,0.3)]">
                        <div className="inline-flex items-center gap-2 px-4 py-1 bg-rose-500 text-white text-xs font-bold uppercase tracking-[0.2em] rounded-full animate-pulse">
                          Breaking News
                        </div>
                        <h3 className="text-4xl font-bold tracking-tight leading-tight">
                          {currentBreakingNews}
                        </h3>
                        <button 
                          onClick={moveToNextStep}
                          className="px-12 py-4 bg-white text-black font-bold rounded-xl hover:bg-zinc-200 transition-all"
                        >
                          ENTENDIDO
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}

            {gameState === 'end' && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-1 lg:grid-cols-2 gap-8"
              >
                <div className="space-y-8">
                  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center space-y-6">
                    <Trophy className="mx-auto text-yellow-500" size={48} />
                    <div className="space-y-2">
                      <h2 className="text-3xl font-bold">Fim do Exercício</h2>
                      <p className="text-zinc-400">Excelente trabalho, {playerName}!</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-black/40 rounded-xl border border-zinc-800">
                        <p className="text-[10px] uppercase font-bold text-zinc-500 mb-1">EBITDA Final</p>
                        <p className={`text-xl font-mono font-bold ${currentFinancials.ebitda >= budgetFinancials.ebitda ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {formatCurrency(currentFinancials.ebitda)}
                        </p>
                      </div>
                      <div className="p-4 bg-black/40 rounded-xl border border-zinc-800">
                        <p className="text-[10px] uppercase font-bold text-zinc-500 mb-1">Orçamento (Budget)</p>
                        <p className="text-xl font-mono font-bold text-zinc-300">
                          {formatCurrency(budgetFinancials.ebitda)}
                        </p>
                      </div>
                    </div>

                    <div className="p-6 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl">
                      <p className="text-sm text-zinc-300 leading-relaxed italic">
                        {currentFinancials.ebitda < budgetFinancials.ebitda * 0.8 
                          ? "O Diretor de Operações quer ver-te no gabinete... e não parece ser para te dar os parabéns. O budget ficou muito longe do esperado."
                          : currentFinancials.ebitda >= budgetFinancials.ebitda
                          ? "Prepara o fato, o bónus anual está a caminho! Superaste o budget e provaste ser um gestor de elite."
                          : "Bom esforço, mas há espaço para melhoria. O budget é a nossa bíblia, e ficaste ligeiramente aquém."}
                      </p>
                    </div>

                    <div className="pt-4 flex gap-4">
                      <button 
                        onClick={() => {
                          setAccumulatedImpacts([]);
                          setCurrentQuestionIndex(0);
                          setHistory([]);
                          setGameState('playing');
                        }}
                        className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-black font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2"
                      >
                        <Play size={20} /> JOGAR NOVAMENTE
                      </button>
                      <button 
                        onClick={() => setGameState('start')}
                        className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-4 rounded-xl transition-all"
                      >
                        MENU INICIAL
                      </button>
                    </div>
                  </div>

                  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4">
                    <div className="flex items-center gap-2 text-zinc-400">
                      <BarChart3 size={18} />
                      <h3 className="text-sm font-bold uppercase tracking-widest">Top 10 Leaderboard</h3>
                    </div>
                    <div className="space-y-2">
                      {Array.isArray(leaderboard) && leaderboard.slice(0, 10).map((entry, idx) => (
                        <button
                          key={idx}
                          onClick={() => setSelectedEntry(entry)}
                          className="w-full flex items-center justify-between p-3 rounded-lg border transition-all bg-black/20 border-zinc-800 hover:border-zinc-700"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-bold text-zinc-500 w-4">{idx + 1}</span>
                            <span className="text-sm font-medium text-zinc-200">{entry.playerName}</span>
                          </div>
                          <span className="text-xs font-mono font-bold text-emerald-400">
                            {formatCurrency(entry.score)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                        A tua Conta de Exploração
                      </h3>
                    </div>
                    <IncomeStatement financials={currentFinancials} />
                  </div>
                </div>
              </motion.div>
            )}

            {gameState === 'admin' && (
              <motion.div
                key="admin"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 space-y-8"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-6">
                    <h2 className="text-2xl font-bold">Painel de Administração</h2>
                    <div className="flex bg-black rounded-lg p-1 border border-zinc-800">
                      <button 
                        onClick={() => setAdminTab('settings')}
                        className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${adminTab === 'settings' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                      >
                        DEFINIÇÕES
                      </button>
                      <button 
                        onClick={() => setAdminTab('questions')}
                        className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${adminTab === 'questions' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                      >
                        QUESTÕES
                      </button>
                    </div>
                  </div>
                  <button onClick={() => setGameState('start')} className="text-zinc-500 hover:text-white">Fechar</button>
                </div>

                {adminCode !== '1234' ? (
                  <div className="max-w-xs space-y-4">
                    <p className="text-sm text-zinc-400">Introduz o código de autorização.</p>
                    <div className="flex gap-2">
                      <input 
                        type="password" 
                        value={adminCode}
                        onChange={(e) => setAdminCode(e.target.value)}
                        className="flex-1 bg-black border border-zinc-800 rounded-lg px-4 py-2 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                      <button 
                        onClick={handleAdminAccess}
                        className="bg-emerald-500 text-black px-4 py-2 rounded-lg font-bold"
                      >
                        Verificar
                      </button>
                    </div>
                    {showAdminError && <p className="text-rose-500 text-xs flex items-center gap-1"><AlertCircle size={12} /> Código inválido</p>}
                  </div>
                ) : adminTab === 'settings' ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold text-zinc-500 uppercase">Valores Iniciais (Real)</h3>
                      <div className="max-h-[400px] overflow-y-auto pr-2 space-y-2">
                        {Object.entries(config.startingValues).map(([key, val]) => (
                          <div key={key} className="flex items-center justify-between">
                            <label className="text-[10px] font-mono uppercase opacity-70">{key}</label>
                            <input 
                              type="number"
                              value={val}
                              onChange={(e) => setConfig({
                                ...config,
                                startingValues: { ...config.startingValues, [key]: Number(e.target.value) }
                              })}
                              className="w-24 bg-black border border-zinc-800 rounded px-2 py-1 text-right font-mono text-xs"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-sm font-bold text-zinc-500 uppercase">Valores do Orçamento</h3>
                      <div className="max-h-[400px] overflow-y-auto pr-2 space-y-2">
                        {Object.entries(config.budgetValues).map(([key, val]) => (
                          <div key={key} className="flex items-center justify-between">
                            <label className="text-[10px] font-mono uppercase opacity-70">{key}</label>
                            <input 
                              type="number"
                              value={val}
                              onChange={(e) => setConfig({
                                ...config,
                                budgetValues: { ...config.budgetValues, [key]: Number(e.target.value) }
                              })}
                              className="w-24 bg-black border border-zinc-800 rounded px-2 py-1 text-right font-mono text-xs"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-bold text-zinc-500 uppercase">Definições do Jogo</h3>
                          <button 
                            onClick={saveConfig}
                            className="flex items-center gap-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 px-3 py-1.5 rounded-lg border border-emerald-500/30 transition-all text-[10px] font-bold"
                          >
                            <Save size={12} />
                            SINCRONIZAR COM GOOGLE SHEETS
                          </button>
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs block">Perguntas por Ronda</label>
                          <input 
                            type="number"
                            value={config.questionsPerRound}
                            onChange={(e) => setConfig({ ...config, questionsPerRound: Number(e.target.value) })}
                            className="w-full bg-black border border-zinc-800 rounded px-4 py-2 font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-8">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-zinc-500 uppercase">Gestão de Questões</h3>
                      <button 
                        onClick={() => {
                          setIsEditing(false);
                          setNewQuestion({
                            id: '',
                            category: '',
                            title: '',
                            text: '',
                            breakingNews: '',
                            options: [{ text: '', preText: '', riskLevel: 1, eventGroups: [{ outcomes: [{ probability: 1, description: '', impacts: [] }] }] }]
                          });
                        }}
                        className="text-[10px] bg-emerald-500 text-black px-3 py-1 rounded-full font-bold"
                      >
                        NOVA QUESTÃO
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                      {isAdminSidebarOpen && (
                        <div className="md:col-span-3 space-y-4 max-h-[60vh] overflow-y-auto pr-4 border-r border-zinc-800 relative">
                          <button 
                            onClick={() => setIsAdminSidebarOpen(false)}
                            className="absolute -right-3 top-0 bg-zinc-800 p-1 rounded-full border border-zinc-700 z-10"
                          >
                            <ChevronRight className="rotate-180 w-3 h-3" />
                          </button>
                          {fetchedQuestions.map((q) => (
                            <div key={q.id} className="bg-black/40 border border-zinc-800 rounded-xl p-4 flex items-center justify-between group">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-mono text-zinc-500">{q.id}</span>
                                  <span className="text-[10px] font-bold text-emerald-500 uppercase">{q.category}</span>
                                </div>
                                <p className="text-sm font-medium text-zinc-200 line-clamp-1">{q.text}</p>
                              </div>
                              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button 
                                  onClick={() => editQuestion(q)}
                                  className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white"
                                >
                                  <Settings size={14} />
                                </button>
                                <button 
                                  onClick={() => deleteQuestion(q.id)}
                                  className="p-2 hover:bg-rose-500/20 rounded-lg text-zinc-400 hover:text-rose-500"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {!isAdminSidebarOpen && (
                        <button 
                          onClick={() => setIsAdminSidebarOpen(true)}
                          className="md:col-span-1 flex items-center justify-center bg-zinc-900 border border-zinc-800 rounded-xl h-12 hover:bg-zinc-800 transition-all"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      )}

                      <div className={`${isAdminSidebarOpen ? 'md:col-span-9' : 'md:col-span-11'} space-y-8 max-h-[60vh] overflow-y-auto pr-4`}>
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-zinc-400 uppercase">{isEditing ? 'Editar Questão' : 'Nova Questão'}</h4>
                        </div>
                        <div className="grid grid-cols-4 gap-4">
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-500 uppercase">ID da Pergunta</label>
                            <input 
                              type="text" 
                              value={newQuestion.id}
                              onChange={(e) => setNewQuestion({...newQuestion, id: e.target.value})}
                              placeholder="Ex: P10"
                              disabled={isEditing}
                              className="w-full bg-black border border-zinc-800 rounded-lg px-4 py-2 focus:ring-1 focus:ring-emerald-500 disabled:opacity-50"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-500 uppercase">Categoria</label>
                            <input 
                              type="text" 
                              value={newQuestion.category}
                              onChange={(e) => setNewQuestion({...newQuestion, category: e.target.value})}
                              placeholder="Ex: Vendas"
                              className="w-full bg-black border border-zinc-800 rounded-lg px-4 py-2 focus:ring-1 focus:ring-emerald-500"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-500 uppercase">Título Sugestivo</label>
                            <input 
                              type="text" 
                              value={newQuestion.title || ''}
                              onChange={(e) => setNewQuestion({...newQuestion, title: e.target.value})}
                              placeholder="Ex: Crise de Energia"
                              className="w-full bg-black border border-zinc-800 rounded-lg px-4 py-2 focus:ring-1 focus:ring-emerald-500"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-500 uppercase">Breaking News (Opcional)</label>
                            <input 
                              type="text" 
                              value={newQuestion.breakingNews || ''}
                              onChange={(e) => setNewQuestion({...newQuestion, breakingNews: e.target.value})}
                              placeholder="Evento aleatório após esta questão"
                              className="w-full bg-black border border-zinc-800 rounded-lg px-4 py-2 focus:ring-1 focus:ring-emerald-500"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-bold text-zinc-500 uppercase">Texto da Pergunta</label>
                          <textarea 
                            value={newQuestion.text}
                            onChange={(e) => setNewQuestion({...newQuestion, text: e.target.value})}
                            placeholder="Escreve aqui a pergunta..."
                            className="w-full bg-black border border-zinc-800 rounded-lg px-4 py-3 h-32 focus:ring-1 focus:ring-emerald-500 resize-y min-h-[100px]"
                          />
                        </div>

                        <div className="space-y-6">
                          <div className="flex items-center justify-between">
                            <h3 className="text-sm font-bold text-zinc-500 uppercase">Opções de Resposta</h3>
                            <button 
                              onClick={() => setNewQuestion({
                                ...newQuestion, 
                                options: [...newQuestion.options, { text: '', preText: '', eventGroups: [{ outcomes: [{ probability: 1, description: '', impacts: [] }] }] }]
                              })}
                              disabled={newQuestion.options.length >= 4}
                              className="text-[10px] bg-zinc-800 hover:bg-zinc-700 px-3 py-1 rounded-full transition-all disabled:opacity-50"
                            >
                              + ADICIONAR OPÇÃO
                            </button>
                          </div>

                          <div className="grid gap-6">
                            {newQuestion.options.map((opt, optIdx) => (
                              <div key={optIdx} className="bg-black/50 border border-zinc-800 rounded-xl p-6 space-y-6">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold text-emerald-500">OPÇÃO {optIdx + 1}</span>
                                  <button 
                                    onClick={() => {
                                      const opts = [...newQuestion.options];
                                      opts.splice(optIdx, 1);
                                      setNewQuestion({...newQuestion, options: opts});
                                    }}
                                    className="text-rose-500 hover:text-rose-400 text-[10px] uppercase font-bold"
                                  >
                                    Remover
                                  </button>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-zinc-500 uppercase">Texto da Opção (Enter para multi-linha)</label>
                                    <textarea 
                                      value={opt.text}
                                      onChange={(e) => {
                                        const opts = [...newQuestion.options];
                                        opts[optIdx].text = e.target.value;
                                        setNewQuestion({...newQuestion, options: opts});
                                      }}
                                      placeholder="Texto da opção..."
                                      className="w-full bg-black border border-zinc-800 rounded-lg px-4 py-3 text-sm h-28 resize-y min-h-[80px]"
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-zinc-500 uppercase">Nível de Risco (1-3)</label>
                                    <select 
                                      value={opt.riskLevel || 1}
                                      onChange={(e) => {
                                        const opts = [...newQuestion.options];
                                        opts[optIdx].riskLevel = Number(e.target.value) as 1 | 2 | 3 | 4;
                                        setNewQuestion({...newQuestion, options: opts});
                                      }}
                                      className="w-full bg-black border border-zinc-800 rounded-lg px-4 py-2 text-sm focus:ring-1 focus:ring-emerald-500"
                                    >
                                      <option value={1}>1 - Baixo</option>
                                      <option value={2}>2 - Médio</option>
                                      <option value={3}>3 - Alto</option>
                                    </select>
                                    <p className="text-[10px] text-zinc-500 mt-1">Define o feedback do Diretor.</p>
                                  </div>
                                </div>
                                  <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-zinc-500 uppercase">Impactos Visíveis (Antes de responder)</label>
                                    <textarea 
                                      value={opt.preText || ''}
                                      onChange={(e) => {
                                        const opts = [...newQuestion.options];
                                        opts[optIdx].preText = e.target.value;
                                        setNewQuestion({...newQuestion, options: opts});
                                      }}
                                      placeholder="Ex: Custo de Instalação: -1.500€..."
                                      className="w-full bg-black border border-zinc-800 rounded-lg px-4 py-3 text-xs font-mono h-24 text-zinc-400 resize-y min-h-[60px]"
                                    />
                                  </div>

                                <div className="space-y-4">
                                  <div className="flex items-center justify-between">
                                    <h4 className="text-[10px] font-bold text-zinc-500 uppercase">Grupos de Eventos (Independentes)</h4>
                                    <button 
                                      onClick={() => {
                                        const opts = [...newQuestion.options];
                                        opts[optIdx].eventGroups.push({ outcomes: [{ probability: 1, description: '', impacts: [] }] });
                                        setNewQuestion({...newQuestion, options: opts});
                                      }}
                                      className="text-[10px] text-emerald-500 hover:underline"
                                    >
                                      + NOVO GRUPO
                                    </button>
                                  </div>

                                  {opt.eventGroups.map((group, groupIdx) => (
                                    <div key={groupIdx} className="border-l-2 border-zinc-800 pl-4 space-y-4">
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                          <span className="text-[9px] text-zinc-500 uppercase">Grupo {groupIdx + 1}</span>
                                          {(() => {
                                            const totalProb = group.outcomes.reduce((sum, o) => sum + o.probability, 0);
                                            const isValid = Math.abs(totalProb - 1) < 0.001;
                                            return (
                                              <span className={`text-[9px] font-bold px-2 py-0.5 rounded ${isValid ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                                                Soma Prob: {totalProb.toFixed(2)} {isValid ? '✓' : '⚠'}
                                              </span>
                                            );
                                          })()}
                                        </div>
                                        <div className="flex items-center gap-4">
                                          <button 
                                            onClick={() => {
                                              const opts = [...newQuestion.options];
                                              opts[optIdx].eventGroups[groupIdx].outcomes.push({ probability: 0, description: '', impacts: [] });
                                              setNewQuestion({...newQuestion, options: opts});
                                            }}
                                            className="text-[9px] text-emerald-500 uppercase font-bold hover:underline"
                                          >
                                            + Resultado
                                          </button>
                                          <button 
                                            onClick={() => {
                                              const opts = [...newQuestion.options];
                                              opts[optIdx].eventGroups.splice(groupIdx, 1);
                                              setNewQuestion({...newQuestion, options: opts});
                                            }}
                                            className="text-rose-500/50 hover:text-rose-500 text-[9px] uppercase"
                                          >
                                            Remover Grupo
                                          </button>
                                        </div>
                                      </div>

                                      {group.outcomes.map((outcome, outIdx) => (
                                        <div key={outIdx} className="bg-zinc-900/50 p-4 rounded-lg space-y-4 relative group/outcome">
                                          {group.outcomes.length > 1 && (
                                            <button 
                                              onClick={() => {
                                                const opts = [...newQuestion.options];
                                                opts[optIdx].eventGroups[groupIdx].outcomes.splice(outIdx, 1);
                                                setNewQuestion({...newQuestion, options: opts});
                                              }}
                                              className="absolute top-2 right-2 text-rose-500/30 hover:text-rose-500 transition-colors"
                                            >
                                              <Trash2 size={12} />
                                            </button>
                                          )}
                                          <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-1">
                                              <label className="text-[10px] text-zinc-500">Probabilidade (0-1)</label>
                                              <input 
                                                type="number" 
                                                step="0.1"
                                                value={outcome.probability}
                                                onChange={(e) => {
                                                  const opts = [...newQuestion.options];
                                                  opts[optIdx].eventGroups[groupIdx].outcomes[outIdx].probability = Number(e.target.value);
                                                  setNewQuestion({...newQuestion, options: opts});
                                                }}
                                                className="w-full bg-black border border-zinc-800 rounded px-2 py-1 text-xs"
                                              />
                                            </div>
                                            <div className="space-y-1">
                                              <label className="text-[10px] text-zinc-500">Descrição do Resultado</label>
                                              <input 
                                                type="text" 
                                                value={outcome.description}
                                                onChange={(e) => {
                                                  const opts = [...newQuestion.options];
                                                  opts[optIdx].eventGroups[groupIdx].outcomes[outIdx].description = e.target.value;
                                                  setNewQuestion({...newQuestion, options: opts});
                                                }}
                                                className="w-full bg-black border border-zinc-800 rounded px-2 py-1 text-xs"
                                              />
                                            </div>
                                          </div>

                                          <div className="space-y-2">
                                            <div className="flex items-center justify-between">
                                              <span className="text-[10px] text-zinc-500">Impactos Financeiros</span>
                                              <button 
                                                onClick={() => {
                                                  const opts = [...newQuestion.options];
                                                  opts[optIdx].eventGroups[groupIdx].outcomes[outIdx].impacts.push({ field: 'ebitda', value: 0, type: 'fixed' });
                                                  setNewQuestion({...newQuestion, options: opts});
                                                }}
                                                className="text-[10px] text-emerald-500"
                                              >
                                                + IMPACTO
                                              </button>
                                            </div>
                                            <div className="space-y-2">
                                              {outcome.impacts.map((imp, impIdx) => (
                                                <div key={impIdx} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 items-center">
                                                  <select 
                                                    value={imp.field}
                                                    onChange={(e) => {
                                                      const opts = [...newQuestion.options];
                                                      opts[optIdx].eventGroups[groupIdx].outcomes[outIdx].impacts[impIdx].field = e.target.value as any;
                                                      setNewQuestion({...newQuestion, options: opts});
                                                    }}
                                                    className="bg-black border border-zinc-800 rounded px-2 py-1 text-[10px]"
                                                  >
                                                    {Object.keys(config.startingValues).map(f => (
                                                      <option key={f} value={f}>{f}</option>
                                                    ))}
                                                  </select>
                                                  <input 
                                                    type="number" 
                                                    value={imp.value}
                                                    onChange={(e) => {
                                                      const opts = [...newQuestion.options];
                                                      opts[optIdx].eventGroups[groupIdx].outcomes[outIdx].impacts[impIdx].value = Number(e.target.value);
                                                      setNewQuestion({...newQuestion, options: opts});
                                                    }}
                                                    className="bg-black border border-zinc-800 rounded px-2 py-1 text-[10px]"
                                                  />
                                                  <select 
                                                    value={imp.type}
                                                    onChange={(e) => {
                                                      const opts = [...newQuestion.options];
                                                      opts[optIdx].eventGroups[groupIdx].outcomes[outIdx].impacts[impIdx].type = e.target.value as any;
                                                      setNewQuestion({...newQuestion, options: opts});
                                                    }}
                                                    className="bg-black border border-zinc-800 rounded px-2 py-1 text-[10px]"
                                                  >
                                                    <option value="fixed">Fixo (€)</option>
                                                    <option value="percentage">Percentagem (%)</option>
                                                  </select>
                                                  <button 
                                                    onClick={() => {
                                                      const opts = [...newQuestion.options];
                                                      opts[optIdx].eventGroups[groupIdx].outcomes[outIdx].impacts.splice(impIdx, 1);
                                                      setNewQuestion({...newQuestion, options: opts});
                                                    }}
                                                    className="text-rose-500/50 hover:text-rose-500 transition-colors"
                                                  >
                                                    <Trash2 size={12} />
                                                  </button>
                                                </div>
                                              ))}
                                            </div>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="pt-8 border-t border-zinc-800">
                          <button 
                            onClick={saveNewQuestion}
                            className="w-full bg-emerald-500 hover:bg-emerald-600 text-black font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2"
                          >
                            <Save size={20} /> {isEditing ? 'ATUALIZAR QUESTÃO' : 'GUARDAR QUESTÃO'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Column: Financial Table */}
        {(gameState !== 'admin' && gameState !== 'end') && (
          <div className="lg:col-span-5">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden sticky top-24">
            <div className="p-6 border-b border-zinc-800 bg-zinc-900/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 size={18} className="text-emerald-500" />
                <h3 className="font-bold text-sm uppercase tracking-widest">Conta de Exploração</h3>
              </div>
              <div className="flex gap-8 min-w-[240px] justify-end">
                <span className="text-[10px] font-mono text-zinc-500 uppercase w-24 text-right">Real</span>
                <span className="text-[10px] font-mono text-zinc-500 uppercase w-24 text-right">Orçamento</span>
              </div>
            </div>
            
            <div className="p-6 space-y-0.5 max-h-[70vh] overflow-y-auto">
              <IncomeStatement financials={currentFinancials} budget={budgetFinancials} />
            </div>

            <div className="bg-black/50 p-6 border-t border-zinc-800 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Diferença para o Orçamento</span>
                <span className={`font-mono text-sm ${currentFinancials.ebitda >= budgetFinancials.ebitda ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', signDisplay: 'always' }).format(currentFinancials.ebitda - budgetFinancials.ebitda)}
                </span>
              </div>
              <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-1000 ${currentFinancials.ebitda >= budgetFinancials.ebitda ? 'bg-emerald-500' : 'bg-rose-500'}`}
                  style={{ width: `${Math.min(100, Math.max(0, (currentFinancials.ebitda / budgetFinancials.ebitda) * 100))}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto p-6 border-t border-zinc-800 mt-12">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] text-zinc-500 font-mono uppercase tracking-widest">
          <p>© 2025 SIMULADOR FINANCEIRO INSCO</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-emerald-500 transition-colors">Documentação</a>
            <a href="#" className="hover:text-emerald-500 transition-colors">Privacidade</a>
            <a href="#" className="hover:text-emerald-500 transition-colors">Suporte</a>
          </div>
        </div>
      </footer>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedEntry && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedEntry(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl"
            >
              <div className="p-6 border-b border-zinc-800 bg-zinc-900/50 flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold tracking-tight">Detalhes da Performance</h3>
                  <p className="text-zinc-500 text-xs font-mono uppercase tracking-widest">Jogador: {selectedEntry.playerName}</p>
                </div>
                <button 
                  onClick={() => setSelectedEntry(null)}
                  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-xl transition-all text-xs font-bold uppercase tracking-widest text-zinc-200"
                >
                  Fechar
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto">
                <IncomeStatement financials={selectedEntry.details} budget={budgetFinancials} />
              </div>

              <div className="p-6 border-t border-zinc-800 bg-zinc-900/50 flex justify-end">
                <button 
                  onClick={() => setSelectedEntry(null)}
                  className="px-8 py-3 bg-emerald-500 hover:bg-emerald-600 text-black font-bold rounded-xl transition-all uppercase tracking-widest text-sm"
                >
                  Voltar ao Jogo
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
    </ErrorBoundary>
  );
}
