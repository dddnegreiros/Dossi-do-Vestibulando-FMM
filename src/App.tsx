/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  User, 
  CheckCircle2, 
  Save, 
  ChevronRight, 
  ChevronLeft, 
  Smartphone, 
  Instagram as InstagramIcon, 
  Linkedin,
  RefreshCcw,
  AlertCircle,
  Loader2,
  Settings,
  PlusCircle,
  X,
  LogOut,
  Lock,
  Mail,
  Eye,
  EyeOff
} from 'lucide-react';
import { useState, ReactNode, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { auth } from './lib/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  onAuthStateChanged, 
  signOut,
  User as FirebaseUser
} from 'firebase/auth';

import { OrientaLogo, FMMFoundationLogo } from './components/Logos';

// --- Types ---

interface StudentData {
  ra: string;
  nome: string;
  serie: '1ª' | '2ª' | '3ª';
  turma: string;
  ingresso: string;
  email: string;
}

interface FormState {
  whatsapp: string;
  instagram: string;
  linkedin: string;
  [key: string]: any;
}

// --- Constants ---

// --- Form State ---

const LogoContainer = ({ className = "h-10 w-auto" }: { className?: string }) => {
  const [error, setError] = useState(false);
  // Usingthumbnail view which is more reliable for embedding than uc viewer
  const logoUrl = "https://drive.google.com/thumbnail?id=1tdlTb1rbAvKPjGSZed9LjfEJ5b6trN_-&sz=w1000";

  if (error) {
    return <OrientaLogo className={className} />;
  }

  return (
    <img 
      src={logoUrl} 
      alt="Orienta Logo" 
      className={className} 
      referrerPolicy="no-referrer"
      onError={() => {
        console.warn("Logo failed to load from Drive, falling back to SVG");
        setError(true);
      }}
    />
  );
};

// --- Main App Component ---

export default function App() {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [student, setStudent] = useState<StudentData | null>(null);
  const [form, setForm] = useState<FormState>({
    whatsapp: '',
    instagram: '',
    linkedin: '',
  });
  const [currentStep, setCurrentStep] = useState(0);
  const [lastSync, setLastSync] = useState('--:--');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  const updateField = (name: string, value: any) => {
    // Preserva o nome exato passado (que virá do mapeamento de chaves da planilha)
    
    // Auto-converte o valor para MAIÚSCULO se for texto para manter padrão dos dados
    let finalValue = value;
    if (typeof value === 'string') {
      finalValue = value.toUpperCase();
    }
    
    setForm(prev => ({ ...prev, [name]: finalValue }));
  };

  // O e-mail do aluno logado
  const userEmail = currentUser?.email || ""; 
  
  // Lista de e-mails com permissão de administrador
  const ADMIN_EMAILS = [
    "david.douglas@fmm.org.br",
    "camila.azevedo@fmm.org.br"
  ];
  const isAdmin = userEmail ? ADMIN_EMAILS.includes(userEmail.toLowerCase()) : false;

  // Monitor auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Load existing data and profile from the Google Sheet when user logs in
  useEffect(() => {
    if (!userEmail) {
      setStudent(null);
      return;
    }

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      
      // Timer de segurança para não travar em tela branca
      const timeout = setTimeout(() => {
        if (isLoading) {
          setError("A conexão com a planilha está demorando muito. Verifique se a URL está correta nos Segredos.");
          setIsLoading(false);
        }
      }, 15000);

      try {
        const response = await fetch(`/api/load-dossie/${userEmail}`);
        clearTimeout(timeout);
        
        if (response.ok) {
          const rawData = await response.json();
          
          // Preserva as chaves vindo da planilha e também gera versões normalizadas
          const data: any = { ...rawData };
          Object.keys(rawData).forEach(key => {
            const normKey = key.toUpperCase().replace(/_/g, ' ');
            if (!data[normKey]) {
              data[normKey] = rawData[key];
            }
          });
          
          // Verifica se encontrou o email (o script retorna {} se não encontrar ou objeto com email)
          if (data && (data.EMAIL || data['E-MAIL'])) {
            const emailValue = data.EMAIL || data['E-MAIL'];
            
            // Busca as chaves normalizadas
            setStudent({
              ra: data.RA || '---',
              nome: data.NOME || data['NOME COMPLETO'] || 'Aluno',
              serie: (String(data['SÉRIE'] || data.SERIE || '').includes('1') ? '1ª' : String(data['SÉRIE'] || data.SERIE || '').includes('2') ? '2ª' : '3ª') as any,
              turma: data.TURMA || '---',
              ingresso: data.INGRESSO || data['TIPO DE INGRESSO'] || '---',
              email: emailValue
            });
            
            setForm(data);
            setLastSync('Sincronizado');
          } else {
             setError(`O e-mail "${userEmail}" não foi localizado na COLUNA A da planilha. Verifique se ele está cadastrado corretamente na base de dados.`);
          }
        } else {
          setError("Não foi possível acessar a planilha. Verifique a configuração da variável VITE_GOOGLE_SHEETS_URL.");
        }
      } catch (err) {
        clearTimeout(timeout);
        setError("Erro de rede ao tentar acessar o banco de dados.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [userEmail]);

  // Steps based on Serie (Calculated only after student data is loaded)
  const allSteps = [
    { id: 'contato', label: 'Contato', description: 'Dados de Contato e Redes Sociais' },
    { id: 'psc1', label: 'PSC 1', description: 'PSC 1ª Etapa', serie: ['1ª', '2ª', '3ª'] },
    { id: 'sis1', label: 'SIS 1', description: 'SIS 1ª Etapa', serie: ['1ª', '2ª', '3ª'] },
    { id: 'psc2', label: 'PSC 2', description: 'PSC 2ª Etapa', serie: ['2ª', '3ª'] },
    { id: 'sis2', label: 'SIS 2', description: 'SIS 2ª Etapa', serie: ['2ª', '3ª'] },
    { id: 'psc3', label: 'PSC 3', description: 'PSC 3ª Etapa', serie: ['3ª'] },
    { id: 'sis3', label: 'SIS 3', description: 'SIS 3ª Etapa', serie: ['3ª'] },
    { id: 'psi_ufam', label: 'PSI UFAM', description: 'PSI - UFAM', serie: ['3ª'] },
    { id: 'uea_macro', label: 'UEA Macro', description: 'UEA Macro', serie: ['3ª'] },
    { id: 'sisu', label: 'SiSu', description: 'Sisu - Sistema de Seleção Unificada', serie: ['3ª'] },
    { id: 'enem', label: 'ENEM', description: 'ENEM', serie: ['3ª'] },
    { id: 'prouni', label: 'PROUNI', description: 'PROUNI', serie: ['3ª'] },
  ];

  const visibleSteps = student ? allSteps.filter(step => !step.serie || step.serie.includes(student.serie)) : [];

  const currentStepData = visibleSteps[currentStep];

  const handleSave = async (customData?: any) => {
    // Se customData for um evento (ex: disparado por onClick), ignoramos
    const isEvent = customData && (customData.nativeEvent || customData.target);
    const actualCustomData = isEvent ? null : customData;

    // Se for admin cadastrando novo aluno, usa customData. Senão usa o perfil do aluno logado.
    const baseData = actualCustomData || student;
    if (!baseData) return;
    
    setIsSaving(true);
    try {
      // Prepara o payload mantendo as chaves originais (exatas para a planilha)
      const rawData = actualCustomData || form;
      const payload: any = {};
      
      Object.keys(rawData).forEach(key => {
        let value = rawData[key];
        
        // Auto-converte valores de texto para MAIÚSCULO
        if (typeof value === 'string') {
          value = value.toUpperCase().trim();
        }
        
        payload[key] = value;
      });

      // Garantir chaves essenciais para o script localizar o aluno
      payload.UPDATEDAT = new Date().toISOString();
      const emailValue = actualCustomData?.EMAIL || actualCustomData?.email || student?.email;
      
      if (emailValue) {
        const cleanEmail = emailValue.toString().toLowerCase().trim();
        // O script espera 'email' ou 'EMAIL'
        payload.EMAIL = cleanEmail;
        payload.email = cleanEmail;
      }

      const response = await fetch('/api/save-dossie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      let result;
      const responseText = await response.text();
      try {
        result = JSON.parse(responseText);
      } catch (e) {
        throw new Error(`Resposta inválida do servidor: ${responseText.substring(0, 100)}`);
      }
      
      if (!response.ok || result.status === 'error' || result.error) {
        const msg = result.message || result.error || 'Falha ao salvar na planilha';
        const details = result.details ? `\nDetalhes: ${result.details}` : '';
        throw new Error(`${msg}${details}`);
      }

      setLastSync(new Date().toLocaleTimeString());
      alert('Sincronizado com sucesso!');
    } catch (error: any) {
      console.error('Erro ao salvar:', error);
      alert(`Erro ao salvar: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Erro ao sair:', error);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 size={40} className="text-fmm-blue animate-spin" />
      </div>
    );
  }

  if (!currentUser) {
    return <LoginScreen />;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center space-y-6">
          <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle size={40} />
          </div>
          <h2 className="text-2xl font-display font-bold text-slate-800">Atenção Necessária</h2>
          <p className="text-slate-500">{error}</p>
          <div className="p-4 bg-slate-100 rounded-xl text-left border border-slate-200">
            <p className="text-xs font-bold text-slate-400 uppercase mb-2">Instruções para o Admin:</p>
            <ol className="text-xs text-slate-600 list-decimal ml-4 space-y-1">
              <li>Configure a variável <b>VITE_GOOGLE_SHEETS_URL</b> no menu Settings (Segredos).</li>
              <li>Certifique-se de que o e-mail <b>{userEmail}</b> está na primeira coluna da planilha.</li>
              <li>Verifique se o Apps Script foi publicado como "WebApp" e acessível por "Qualquer Pessoa".</li>
            </ol>
          </div>
          <button onClick={() => window.location.reload()} className="btn-primary w-full text-sm">Tentar Novamente</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col pb-32">
      <AnimatePresence>
        {(isLoading || !student) && (
          <motion.div 
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-white flex flex-col items-center justify-center gap-4"
          >
            <Loader2 size={40} className="text-fmm-blue animate-spin" />
            <p className="font-display font-bold text-slate-800">Recuperando seu histórico...</p>
            <p className="text-xs text-slate-400">Sincronizando com a base da Secretaria</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 px-4 py-3 sm:px-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <LogoContainer className="h-10 w-auto" />
              <div className="hidden sm:block border-l border-slate-200 pl-4">
                <h1 className="font-display font-bold text-lg text-fmm-blue tracking-tight leading-none">
                  Dossiê do Vestibulando
                </h1>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-4">
            {isAdmin && (
              <button 
                onClick={() => setShowAdminPanel(true)}
                className="p-2.5 text-slate-500 hover:text-fmm-blue hover:bg-fmm-blue/5 rounded-xl transition-all flex items-center gap-2 border border-slate-100"
              >
                <Settings size={18} />
                <span className="hidden md:block text-[10px] font-bold uppercase tracking-widest">Painel Admin</span>
              </button>
            )}
            
            <button 
              onClick={handleLogout}
              className="p-2.5 text-slate-500 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all flex items-center gap-2 border border-slate-100"
              title="Sair do Sistema"
            >
              <LogOut size={18} />
              <span className="hidden md:block text-[10px] font-bold uppercase tracking-widest">Sair</span>
            </button>

            <div className="flex items-center gap-3 pl-2 sm:pl-4 border-l border-slate-100">
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-xs font-bold text-slate-900 leading-none">{student?.nome?.split(' ')[0]}</span>
                <span className="text-[9px] font-medium text-slate-400 mt-1">{student?.email}</span>
              </div>
              <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center border border-slate-200 shadow-inner">
                <User className="text-fmm-blue w-5 h-5" />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Admin Panel Overlay */}
      <AnimatePresence>
        {showAdminPanel && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAdminPanel(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-fmm-blue text-white">
                <div className="flex items-center gap-3">
                  <PlusCircle size={24} />
                  <h2 className="font-display font-bold text-xl">Cadastrar Novo Aluno</h2>
                </div>
                <button onClick={() => setShowAdminPanel(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                  <X size={24} />
                </button>
              </div>
              
              <div className="p-8">
                <AdminStudentForm onComplete={() => setShowAdminPanel(false)} handleSave={handleSave} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {student && (
        <main className="flex-1 w-full max-w-5xl mx-auto p-4 sm:p-6 space-y-8 mt-4">
          
          {/* Identificação Card (Read Only) */}
          <section id="identificacao-aluno">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card rounded-2xl p-6 relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-48 h-48 bg-fmm-blue/5 rounded-full -mr-24 -mt-24 pointer-events-none" />
              
              <div className="flex items-center gap-2 mb-6">
                <div className="p-2 bg-fmm-blue/10 rounded-lg text-fmm-blue">
                  <AlertCircle size={18} />
                </div>
                <h2 className="text-sm font-bold text-slate-700 uppercase tracking-widest">
                  Informações Acadêmicas <span className="text-slate-400 font-normal ml-2">(Recuperado Automático via E-mail)</span>
                </h2>
              </div>
              
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 relative z-10">
                <DataField label="RA" value={student.ra} />
                <DataField label="Nome Completo" value={student.nome} className="col-span-2 lg:col-span-1" />
                <DataField label="Série Atual" value={student.serie} />
                <DataField label="Turma" value={student.turma} />
                <DataField label="Tipo de Ingresso" value={student.ingresso} />
              </div>
            </motion.div>
          </section>

          {/* Form Stepper / Navigation */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Etapas do OrientaFMM</h3>
            <nav className="flex items-center gap-2 overflow-x-auto pb-6 no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
              {visibleSteps.map((step, idx) => (
                <button
                  key={step.id}
                  id={`step-btn-${step.id}`}
                  onClick={() => setCurrentStep(idx)}
                  className={`flex-shrink-0 flex items-center gap-2 px-5 py-3 rounded-2xl transition-all text-sm font-semibold border ${
                    currentStep === idx 
                      ? 'bg-fmm-blue text-white border-fmm-blue shadow-lg shadow-fmm-blue/20 scale-105' 
                      : 'bg-white text-slate-500 border-slate-200 hover:border-fmm-blue/30 hover:bg-slate-50'
                  }`}
                >
                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs ${
                    currentStep === idx ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-400'
                  }`}>
                    {idx + 1}
                  </div>
                  {step.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Dynamic Content Area */}
          <section className="relative">
            <AnimatePresence mode="wait">
              {currentStepData && (
                <motion.div
                  key={currentStepData.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                >
                  <StepContent 
                    stepId={currentStepData.id} 
                    form={form} 
                    updateField={updateField} 
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* Bottom Page Navigation */}
          <div className="flex justify-between items-center py-8 border-t border-slate-200">
            <button 
              disabled={currentStep === 0}
              onClick={() => {
                setCurrentStep(prev => prev - 1);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-2 px-5 py-2.5 text-slate-600 font-semibold hover:text-fmm-blue disabled:opacity-20 disabled:grayscale transition-all rounded-xl hover:bg-fmm-blue/5"
            >
              <ChevronLeft size={20} /> Anterior
            </button>
            
            <div className="hidden lg:flex flex-col items-center">
              <div className="flex gap-1 mb-1">
                {visibleSteps.map((_, i) => (
                  <div key={i} className={`h-1.5 rounded-full transition-all ${i === currentStep ? 'w-6 bg-fmm-blue' : 'w-1.5 bg-slate-200'}`} />
                ))}
              </div>
              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-tighter">Etapa {currentStep + 1} de {visibleSteps.length}</span>
            </div>

            <button 
              disabled={currentStep === visibleSteps.length - 1}
              onClick={() => {
                setCurrentStep(prev => prev + 1);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-2 px-5 py-2.5 bg-white text-fmm-blue font-bold border border-fmm-blue/20 rounded-xl hover:bg-fmm-blue/5 disabled:opacity-20 transition-all shadow-sm active:scale-95"
            >
              Próxima <ChevronRight size={20} />
            </button>
          </div>
        </main>
      )}

      {/* Persistence Bar */}
      {student && (
        <footer className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-slate-200 px-6 py-5 z-40 shadow-[0_-10px_30px_rgba(0,0,0,0.03)]">
          <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-5">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full ${isSaving ? 'bg-fmm-blue/10 text-fmm-blue' : 'bg-slate-100 text-slate-400'}`}>
                <RefreshCcw size={18} className={isSaving ? "animate-spin" : ""} />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sincronização</span>
                <span className="text-sm font-medium text-slate-600">Última alteração: <b className="text-slate-900">{lastSync}</b></span>
              </div>
            </div>

            <button 
              id="save-changes-footer-btn"
              onClick={() => handleSave()}
              disabled={isSaving}
              className="group relative inline-flex items-center justify-center gap-2 px-10 py-4 bg-fmm-blue text-white rounded-2xl font-bold transition-all hover:bg-fmm-blue-dark active:scale-[0.98] disabled:opacity-70 disabled:cursor-wait overflow-hidden shadow-xl shadow-fmm-blue/20"
            >
              {isSaving ? (
                <span className="flex items-center gap-2">
                  <Loader2 size={20} className="animate-spin" />
                  Salvando...
                </span>
              ) : (
                <>
                  <Save size={20} />
                  Salvar Alterações
                </>
              )}
              <motion.div 
                className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" 
              />
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}

// --- Dynamic Step Rendering Logic ---

function StepContent({ stepId, form, updateField }: { stepId: string; form: FormState; updateField: (name: string, value: any) => void }) {
  
  if (stepId === 'contato') {
    return (
      <div className="space-y-6">
        <Section title="Informações de Contato" description="Como podemos falar com você fora da instituição?">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <InputField 
              icon={<Smartphone size={18} />}
              label="WhatsApp" 
              placeholder="(92) 9____-____" 
              value={form.WHATSAPP || form.whatsapp} 
              onChange={v => updateField('WHATSAPP', v)} 
            />
            <InputField 
              icon={<InstagramIcon size={18} />}
              label="Instagram" 
              placeholder="@seu_perfil" 
              value={form.INSTAGRAM || form.instagram} 
              onChange={v => updateField('INSTAGRAM', v)} 
            />
            <InputField 
              icon={<Linkedin size={18} />}
              label="LinkedIn" 
              placeholder="linkedin.com/in/seu-perfil" 
              value={form.LINKEDIN || form.linkedin} 
              onChange={v => updateField('LINKEDIN', v)} 
            />
          </div>
        </Section>
      </div>
    );
  }

  const getVal = (key: string) => {
    // Busca pela chave exata, ou pela versão em maiúsculas, ou substituindo underscores por espaços
    const val = form[key] || form[key.toUpperCase()] || form[key.toUpperCase().replace(/ /g, '_')] || '';
    return String(val).toUpperCase().trim();
  };

  // --- Logic for Exam Sections (PSC, SIS, Macro, etc) ---
  const n = stepId.slice(-1); // "1", "2" or "3"
  
  // Mapeamento EXATO baseado na lista enviada pelo usuário
  let statusKey = "";
  let motivoNaoInscricaoKey = "";
  let isencaoSolicitadaKey = "";
  let isencaoDeferidaKey = ""; // Adicionado
  let motivoIsencaoKey = "";
  let outroMotivoInscricaoKey = ""; // Adicionado
  let cotaKey = "";
  let comparecimentoKey = "";
  let motivoAusenciaKey = "";
  let acertosKey = "";
  let pontuacaoKey = "";
  let redacaoKey = "";
  let cursoKey = "";
  let curso2Key = ""; // Adicionado
  let univKey = ""; // Adicionado
  let quantAprovKey = ""; // Adicionado
  let quaisAprovKey = ""; // Adicionado
  let univEscolhidaKey = ""; // Adicionado
  let resultadoKey = "";
  let classificacaoKey = "";

  if (stepId === 'psc1') {
    statusKey = "PSC1 - Realizou inscrição?";
    motivoNaoInscricaoKey = "PSC1 - Motivo não inscrição";
    isencaoSolicitadaKey = "PSC1 - Solicitou isenção?";
    isencaoDeferidaKey = "PSC1 - Isenção deferida?";
    outroMotivoInscricaoKey = "PSC1 - Outro motivo";
    motivoIsencaoKey = "PSC1 - Motivo";
    cotaKey = "PSC1 - Cota";
    comparecimentoKey = "PSC1 - Comparecimento";
    motivoAusenciaKey = "PSC1 - Motivo Ausência";
    acertosKey = "PSC1 - Nº de Acertos";
    pontuacaoKey = "PSC1 - Pontuação";
  } else if (stepId === 'sis1') {
    statusKey = "SIS1 - Realizou inscrição?";
    motivoNaoInscricaoKey = "SIS1 - Motivo não inscrição";
    isencaoSolicitadaKey = "SIS1 - Solicitou isenção?";
    isencaoDeferidaKey = "SIS1 - Isenção deferida?";
    outroMotivoInscricaoKey = "SIS1 - Outro motivo";
    motivoIsencaoKey = "SIS1 - Motivo";
    cotaKey = "SIS1 - Cota";
    comparecimentoKey = "SIS1 - Comparecimento";
    motivoAusenciaKey = "SIS1 - Motivo Ausência";
    acertosKey = "SIS1 - Nº de Acertos";
    pontuacaoKey = "SIS1 - Pontuação";
  } else if (stepId === 'psc2') {
    statusKey = "PSC2 - Realizou inscrição?";
    motivoNaoInscricaoKey = "PSC2 - Motivo não inscrição";
    isencaoSolicitadaKey = "PSC2 - Solicitou isenção?";
    isencaoDeferidaKey = "PSC2 - Isenção deferida?";
    outroMotivoInscricaoKey = "PSC2 - Outro motivo";
    motivoIsencaoKey = "PSC2 - Motivo";
    cotaKey = "PSC2 - Cota";
    comparecimentoKey = "PSC2 - Comparecimento";
    motivoAusenciaKey = "PSC2 - Motivo Ausência";
    acertosKey = "PSC2 - Nº de Acertos";
    pontuacaoKey = "PSC2 - Pontuação";
  } else if (stepId === 'sis2') {
    statusKey = "SIS2 - Realizou inscrição?";
    motivoNaoInscricaoKey = "SIS2 - Motivo não inscrição";
    isencaoSolicitadaKey = "SIS2 - Solicitou isenção?";
    isencaoDeferidaKey = "SIS2 - Isenção deferida?";
    outroMotivoInscricaoKey = "SIS2 - Outro motivo";
    motivoIsencaoKey = "SIS2 - Motivo";
    cotaKey = "SIS2 - Cota";
    comparecimentoKey = "SIS2 - Comparecimento";
    motivoAusenciaKey = "SIS2 - Motivo Ausência";
    acertosKey = "SIS2 - Nº de Acertos";
    pontuacaoKey = "SIS2 - Pontuação";
  } else if (stepId === 'psc3') {
    statusKey = "PSC3 - Realizou inscrição?";
    motivoNaoInscricaoKey = "PSC3 - Motivo não inscrição";
    isencaoSolicitadaKey = "PSC3 - Solicitou isenção?";
    isencaoDeferidaKey = "PSC3 - Isenção deferida?";
    outroMotivoInscricaoKey = "PSC3 - Outro motivo";
    motivoIsencaoKey = "PSC3 - Motivo";
    cursoKey = "PSC3 - Curso";
    cotaKey = "PSC3 - Cota";
    comparecimentoKey = "PSC3 - Comparecimento";
    motivoAusenciaKey = "PSC3 - Motivo Ausência";
    acertosKey = "PSC3 - Nº de Acertos";
    pontuacaoKey = "PSC3 - Pontuação";
    redacaoKey = "PSC3 - Redação";
    resultadoKey = "PSC3 - Resultado";
    classificacaoKey = "PSC3 - Classificação";
  } else if (stepId === 'sis3') {
    statusKey = "SIS3 - Realizou inscrição?";
    motivoNaoInscricaoKey = "SIS3 - Motivo não inscrição";
    isencaoSolicitadaKey = "SIS3 - Solicitou isenção?";
    isencaoDeferidaKey = "SIS3 - Isenção deferida?";
    outroMotivoInscricaoKey = "SIS3 - Outro motivo";
    motivoIsencaoKey = "SIS3 - Motivo";
    cursoKey = "SIS3 - Curso";
    cotaKey = "SIS3 - Cota";
    comparecimentoKey = "SIS3 - Comparecimento";
    motivoAusenciaKey = "SIS3 - Motivo Ausência";
    acertosKey = "SIS3 - Nº de Acertos";
    pontuacaoKey = "SIS3 - Pontuação";
    redacaoKey = "SIS3 - Redação";
    resultadoKey = "SIS3 - Resultado";
    classificacaoKey = "SIS3 - Classificação";
  } else if (stepId === 'psi_ufam') {
    statusKey = "PSI - Realizou inscrição?";
    motivoNaoInscricaoKey = "PSI - Motivo não inscrição";
    isencaoSolicitadaKey = "PSI - Solicitou isenção?";
    isencaoDeferidaKey = "PSI - Isenção deferida?";
    outroMotivoInscricaoKey = "PSI - Outro motivo";
    motivoIsencaoKey = "PSI - Motivo";
    cursoKey = "PSI - Curso";
    cotaKey = "PSI - Cota";
    comparecimentoKey = "PSI - Comparecimento";
    motivoAusenciaKey = "PSI - Motivo Ausência";
    acertosKey = "PSI - Nº de Acertos";
    pontuacaoKey = "PSI - Pontuação";
    redacaoKey = "PSI - Redação";
    resultadoKey = "PSI - Resultado";
    classificacaoKey = "PSI - Classificação";
  } else if (stepId === 'uea_macro') {
    statusKey = "UEA - Realizou inscrição?";
    motivoNaoInscricaoKey = "UEA - Motivo não inscrição";
    isencaoSolicitadaKey = "UEA - Solicitou isenção?";
    isencaoDeferidaKey = "UEA - Isenção deferida?";
    outroMotivoInscricaoKey = "UEA - Outro motivo";
    motivoIsencaoKey = "UEA - Motivo";
    cursoKey = "UEA - Curso";
    cotaKey = "UEA - Cota";
    comparecimentoKey = "UEA - Comparecimento";
    motivoAusenciaKey = "UEA - Motivo Ausência";
    acertosKey = "UEA - Nº de Acertos";
    pontuacaoKey = "UEA - Pontuação";
    redacaoKey = "UEA - Redação";
    resultadoKey = "UEA - Resultado";
    classificacaoKey = "UEA - Classificação";
  } else if (stepId === 'sisu') {
    statusKey = "SiSu - Inscrição realizada?";
    motivoNaoInscricaoKey = "SiSu - Motivo não inscrição";
    cursoKey = "SiSu - 1ª Opção de Curso";
    curso2Key = "SiSu - 2ª opção de Curso";
    univKey = "SiSu - Universidades que aplicou";
    resultadoKey = "SiSu - Resultado";
    quantAprovKey = "SiSu - Aprovado em quantas universidades?";
    quaisAprovKey = "SiSu - Aprovado em quais universidades?";
    univEscolhidaKey = "SiSu - Qual a Universidade escolhida?";
    classificacaoKey = "SiSu - Classificação na universidade escolhida?";

    const isAprovado = getVal(resultadoKey).startsWith('APROVADO');

    return (
      <Section title="SiSu - Sistema de Seleção Unificada" description="Acompanhamento do Processo Seletivo Sisu.">
        <div className="space-y-8">
          <SelectionField 
            label="Inscrição realizada?" 
            name={statusKey}
            options={['sim', 'não']} 
            value={form[statusKey]} 
            onChange={(v: string) => updateField(statusKey, v)} 
          />

          {getVal(statusKey) === 'NÃO' && (
            <div className="space-y-4">
              <SelectionField 
                label="Motivo não inscrição" 
                name={motivoNaoInscricaoKey}
                options={['Não fez ENEM', 'Esquecimento', 'Não tem interesse', 'OUTRO']} 
                value={form[motivoNaoInscricaoKey]} 
                onChange={(v: string) => updateField(motivoNaoInscricaoKey, v)} 
              />
              {getVal(motivoNaoInscricaoKey) === 'OUTRO' && (
                <InputField 
                  label="Especifique o motivo" 
                  value={form['SiSu - Outro Motivo']} 
                  onChange={(v: string) => updateField('SiSu - Outro Motivo', v)} 
                />
              )}
            </div>
          )}

          {getVal(statusKey) === 'SIM' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <InputField label="1ª Opção de Curso" value={form[cursoKey]} onChange={(v: string) => updateField(cursoKey, v)} />
                <InputField label="2ª Opção de Curso" value={form[curso2Key]} onChange={(v: string) => updateField(curso2Key, v)} />
              </div>
              <InputField label="Universidades que aplicou" value={form[univKey]} onChange={(v: string) => updateField(univKey, v)} />
              
              <SelectionField 
                label="Resultado" 
                name={resultadoKey}
                options={['aprovado 1ª opção', 'aprovado 2ª opção', 'aprovado nas duas opções', 'não aprovado']} 
                value={form[resultadoKey]} 
                onChange={(v: string) => updateField(resultadoKey, v)} 
              />

              {isAprovado && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8 p-6 bg-fmm-blue/5 rounded-2xl border border-fmm-blue/10">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <SelectionField 
                      label="Aprovado em quantas universidades?" 
                      name={quantAprovKey}
                      options={['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']} 
                      value={form[quantAprovKey]} 
                      onChange={(v: string) => updateField(quantAprovKey, v)} 
                    />
                    <InputField 
                      label="Aprovado em quais universidades?" 
                      value={form[quaisAprovKey]} 
                      onChange={(v: string) => updateField(quaisAprovKey, v)} 
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <InputField label="Qual a Universidade escolhida?" value={form[univEscolhidaKey]} onChange={(v: string) => updateField(univEscolhidaKey, v)} />
                    <InputField label="Classificação na universidade escolhida?" type="number" value={form[classificacaoKey]} onChange={(v: string) => updateField(classificacaoKey, v)} />
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </div>
      </Section>
    );
  } else if (stepId === 'enem') {
    isencaoSolicitadaKey = "ENEM - Solicitou isenção?";
    isencaoDeferidaKey = "ENEM - Isenção deferida?";
    outroMotivoInscricaoKey = "ENEM - Outro motivo";
    motivoIsencaoKey = "ENEM - Motivo";
    statusKey = "ENEM - Inscrição realizada?";
    motivoNaoInscricaoKey = "ENEM - Motivo não inscrição";
    cursoKey = "ENEM - Curso";
    cotaKey = "ENEM - Cota";
    comparecimentoKey = "ENEM - Comparecimento";
    motivoAusenciaKey = "ENEM - Motivo Ausência";
    acertosKey = "ENEM - Nº de Acertos";
    pontuacaoKey = "ENEM - Pontuação";
    redacaoKey = "ENEM - Redação";
  } else if (stepId === 'prouni') {
    statusKey = "PROUNI: Inscrição realizada?";
    cursoKey = "Curso Escolhido";
    resultadoKey = "Resultado";
  }

  const isInscrito = getVal(statusKey) === 'SIM';
  const isPresente = getVal(comparecimentoKey) === 'PRESENTE' || getVal(comparecimentoKey) === 'SIM';

  // Specific Logic for ENEM and PROUNI
  if (stepId === 'enem') {
    return (
      <div className="space-y-6">
        <Section title="ENEM - Exame Nacional do Ensino Médio" description="Acompanhamento do maior portal de entrada universitária.">
          <div className="space-y-8">
            <SelectionField 
              label="Solicitou isenção?" 
              name={isencaoSolicitadaKey}
              options={['sim', 'não']} 
              value={form[isencaoSolicitadaKey]} 
              onChange={v => updateField(isencaoSolicitadaKey, v)} 
            />

            {getVal(isencaoSolicitadaKey) === 'SIM' && (
              <SelectionField 
                label="Isenção deferida?" 
                name={isencaoDeferidaKey}
                options={['sim', 'não']} 
                value={form[isencaoDeferidaKey]} 
                onChange={v => updateField(isencaoDeferidaKey, v)} 
              />
            )}
            
            <SelectionField 
              label="Inscrição realizada?" 
              name={statusKey}
              options={['sim', 'não']} 
              value={form[statusKey]} 
              onChange={v => updateField(statusKey, v)} 
            />

            {getVal(statusKey) === 'NÃO' && (
              <div className="space-y-4">
                <SelectionField 
                  label="Motivo não inscrição" 
                  name={motivoNaoInscricaoKey}
                  options={['CONDIÇÃO FINANCEIRA', 'MOTIVOS DE DOENÇA', 'ESQUECIMENTO', 'OUTRO']} 
                  value={form[motivoNaoInscricaoKey]} 
                  onChange={v => updateField(motivoNaoInscricaoKey, v)} 
                />
                {getVal(motivoNaoInscricaoKey) === 'OUTRO' && (
                  <InputField label="Especifique o motivo" value={form[outroMotivoInscricaoKey]} onChange={(v: string) => updateField(outroMotivoInscricaoKey, v)} />
                )}
              </div>
            )}

            {isInscrito && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8 p-6 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <InputField label="Curso Pretendido" value={form[cursoKey]} onChange={v => updateField(cursoKey, v)} />
                  <SelectionField 
                    label="Cota pretendida" 
                    name={cotaKey}
                    options={['AC', 'PP1', 'PP2', 'NDC1', 'NDC2', 'PCD']} 
                    value={form[cotaKey]} 
                    onChange={v => updateField(cotaKey, v)} 
                  />
                </div>
                <SelectionField 
                  label="Comparecimento" 
                  name={comparecimentoKey}
                  options={['presente', 'ausente']} 
                  value={form[comparecimentoKey]} 
                  onChange={v => updateField(comparecimentoKey, v)} 
                />
                
                {isPresente && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <InputField type="number" label="Nº de acertos" value={form[acertosKey]} onChange={v => updateField(acertosKey, v)} />
                    <InputField type="number" label="Pontuação" value={form[pontuacaoKey]} onChange={v => updateField(pontuacaoKey, v)} />
                    <InputField type="number" label="Nota Redação" value={form[redacaoKey]} onChange={v => updateField(redacaoKey, v)} />
                  </div>
                )}
              </motion.div>
            )}
          </div>
        </Section>
      </div>
    );
  }

  if (stepId === 'prouni') {
    return (
      <Section title="PROUNI - Programa Universidade para Todos" description="Acesso a bolsas em instituições privadas.">
        <div className="space-y-8">
          <SelectionField 
            label="Inscrição realizada?" 
            name={statusKey}
            options={['sim', 'não']} 
            value={form[statusKey]} 
            onChange={v => updateField(statusKey, v)} 
          />
          {getVal(statusKey) === 'NÃO' && (
            <InputField label="Motivo" value={form[motivoNaoInscricaoKey]} onChange={v => updateField(motivoNaoInscricaoKey, v)} />
          )}
          {isInscrito && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
              <InputField label="Curso" value={form[cursoKey]} onChange={v => updateField(cursoKey, v)} />
              <SelectionField 
                label="Resultado Final" 
                name={resultadoKey}
                options={['aprovado', 'lista de espera', 'reprovado']} 
                value={form[resultadoKey]} 
                onChange={v => updateField(resultadoKey, v)} 
              />
            </div>
          )}
        </div>
      </Section>
    )
  }

  const stepDisplayName = stepId.toUpperCase().replace(/(\d)$/, ' $1');

  // Final Step Logic for SIS/PSC (all stages)
  return (
    <div className="space-y-6">
      <Section title={`${stepDisplayName} - Detalhes do Processo`} description="Informe o progresso desta etapa seletiva.">
        <div className="space-y-8">
          <SelectionField 
            label="Solicitou isenção?" 
            name={isencaoSolicitadaKey}
            options={['sim', 'não']} 
            value={form[isencaoSolicitadaKey]} 
            onChange={v => updateField(isencaoSolicitadaKey, v)} 
          />

          {getVal(isencaoSolicitadaKey) === 'SIM' && (
            <SelectionField 
              label="Isenção deferida?" 
              name={isencaoDeferidaKey}
              options={['sim', 'não']} 
              value={form[isencaoDeferidaKey]} 
              onChange={v => updateField(isencaoDeferidaKey, v)} 
            />
          )}

          <SelectionField 
            label="Realizou Inscrição?" 
            name={statusKey}
            options={['sim', 'não']} 
            value={form[statusKey]} 
            onChange={v => updateField(statusKey, v)} 
          />

          <AnimatePresence>
            {getVal(statusKey) === 'NÃO' && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="overflow-hidden space-y-4">
                <SelectionField 
                  label="Motivo não inscrição" 
                  name={motivoNaoInscricaoKey}
                  options={['CONDIÇÃO FINANCEIRA', 'MOTIVOS DE DOENÇA', 'ESQUECIMENTO', 'OUTRO']} 
                  value={form[motivoNaoInscricaoKey]} 
                  onChange={v => updateField(motivoNaoInscricaoKey, v)} 
                />
                {getVal(motivoNaoInscricaoKey) === 'OUTRO' && (
                  <InputField label="Especifique o motivo" value={form[outroMotivoInscricaoKey]} onChange={(v: string) => updateField(outroMotivoInscricaoKey, v)} />
                )}
              </motion.div>
            )}

            {isInscrito && (
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }} 
                className="space-y-8 border-t border-slate-100 pt-8"
              >
                <SelectionField 
                  label="Cota Escolhida" 
                  name={cotaKey}
                  options={['AC', 'PP1', 'PP2', 'NDC1', 'NDC2', 'PCD']} 
                  value={form[cotaKey]} 
                  onChange={v => updateField(cotaKey, v)} 
                />

                <div className="h-px bg-slate-100" />
                
                <SelectionField 
                  label="Comparecimento na Prova" 
                  name={comparecimentoKey}
                  options={['presente', 'ausente']} 
                  value={form[comparecimentoKey]} 
                  onChange={v => updateField(comparecimentoKey, v)} 
                />

                {isInscrito && getVal(comparecimentoKey) === 'AUSENTE' && (
                   <InputField label="Motivo da Ausência" value={form[motivoAusenciaKey]} onChange={v => updateField(motivoAusenciaKey, v)} />
                )}

                {isPresente && (
                  <div className="space-y-8 animate-in fade-in duration-500">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <InputField type="number" label="Nº de Acertos" value={form[acertosKey]} onChange={v => updateField(acertosKey, v)} />
                      <InputField type="number" label="Pontuação Final" value={form[pontuacaoKey]} onChange={v => updateField(pontuacaoKey, v)} />
                      {(stepId.includes('3') || stepId === 'psi_ufam' || stepId === 'uea_macro') && (
                        <InputField type="number" label="Nota Redação" value={form[redacaoKey]} onChange={v => updateField(redacaoKey, v)} />
                      )}
                    </div>

                    {(stepId.includes('3') || stepId === 'psi_ufam' || stepId === 'uea_macro') && (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6 bg-fmm-blue/5 rounded-2xl border border-fmm-blue/10">
                        <InputField label="Curso Escolhido" value={form[cursoKey]} onChange={v => updateField(cursoKey, v)} />
                        <SelectionField 
                          label="Resultado" 
                          name={resultadoKey}
                          options={['aprovado', 'reprovado']} 
                          value={form[resultadoKey]} 
                          onChange={v => updateField(resultadoKey, v)} 
                        />
                        <InputField type="number" label="Sua Classificação" value={form[classificacaoKey]} onChange={v => updateField(classificacaoKey, v)} />
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Section>
    </div>
  );
}

// --- Admin Components ---

function AdminStudentForm({ onComplete, handleSave }: { onComplete: () => void; handleSave: (customData: any) => Promise<void> }) {
  const [newStudent, setNewStudent] = useState<any>({
    EMAIL: '',
    NOME: '',
    RA: '',
    SÉRIE: '1ª SÉRIE',
    TURMA: '',
    INGRESSO: new Date().getFullYear().toString()
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async () => {
    if (!newStudent.EMAIL || !newStudent.NOME) {
      alert("E-mail e Nome são obrigatórios.");
      return;
    }
    setIsSubmitting(true);
    try {
      // Usamos a função handleSave global enviando os dados do novo aluno
      await handleSave(newStudent);
      alert("Aluno cadastrado e enviado para a planilha!");
      onComplete();
    } catch (e) {
      alert("Erro ao cadastrar.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <InputField label="E-mail" value={newStudent.EMAIL} onChange={(v: string) => setNewStudent({...newStudent, EMAIL: v})} placeholder="exemplo@fmm.org.br" />
        <InputField label="RA (Registro Aluno)" value={newStudent.RA} onChange={(v: string) => setNewStudent({...newStudent, RA: v})} placeholder="000000" />
        <InputField label="Nome Completo" value={newStudent.NOME} onChange={(v: string) => setNewStudent({...newStudent, NOME: v})} placeholder="Nome do Aluno" />
        <InputField label="Turma" value={newStudent.TURMA} onChange={(v: string) => setNewStudent({...newStudent, TURMA: v})} placeholder="Ex: 1EMAA" />
        
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-500 uppercase">Série</label>
          <select 
            value={newStudent.SÉRIE} 
            onChange={e => setNewStudent({...newStudent, SÉRIE: e.target.value})}
            className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none"
          >
            <option>1ª SÉRIE</option>
            <option>2ª SÉRIE</option>
            <option>3ª SÉRIE</option>
          </select>
        </div>
        <InputField label="Tipo de Ingresso" value={newStudent.INGRESSO} onChange={(v: string) => setNewStudent({...newStudent, INGRESSO: v})} />
      </div>

      <button 
        onClick={() => submit()} 
        disabled={isSubmitting}
        className="btn-primary w-full py-4 text-lg mt-4 shadow-fmm-blue/10"
      >
        {isSubmitting ? <Loader2 className="animate-spin" /> : <PlusCircle size={20} />}
        Cadastrar Aluno na Planilha
      </button>
    </div>
  );
}

// --- Auth Components ---

function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      console.error('Auth error:', err);
      if (err.code === 'auth/user-not-found') {
        setError('E-mail não cadastrado. Deseja criar uma conta?');
      } else if (err.code === 'auth/wrong-password') {
        setError('Senha incorreta. Tente novamente.');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('E-mail já cadastrado. Tente entrar em vez de criar.');
      } else if (err.code === 'auth/invalid-credential') {
        setError('E-mail ou senha inválidos.');
      } else if (err.code === 'auth/operation-not-allowed') {
        setError('O login por E-mail/Senha não está ativado no Console do Firebase. Ative-o em Authentication > Sign-in method.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Muitas tentativas. Tente novamente mais tarde.');
      } else {
        setError(`Erro ao acessar: ${err.message || 'Verifique sua conexão'}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-fmm-blue/5 via-transparent to-transparent">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-[32px] p-8 shadow-2xl shadow-slate-200/50 border border-slate-100"
      >
        <div className="flex flex-col items-center mb-8">
          <LogoContainer className="h-20 w-auto mb-6 drop-shadow-sm" />
          <h2 className="text-2xl font-display font-bold text-slate-800 text-center">
            {isSignUp ? 'Criar sua Senha' : 'Dossiê do Vestibulando'}
          </h2>
          <p className="text-slate-500 text-sm mt-2 text-center max-w-[280px] font-medium leading-relaxed">
            {isSignUp 
              ? 'Defina seu acesso ao portal do aluno FMM' 
              : 'Mantenha seu histórico de processos seletivos sempre atualizado'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <InputField 
            label="E-mail" 
            placeholder="aluno@fmm.org.br" 
            value={email}
            onChange={setEmail}
            icon={<Mail size={18} />}
            type="email"
          />

          <div className="relative">
            <InputField 
              label="Senha" 
              placeholder="••••••••" 
              value={password}
              onChange={setPassword}
              icon={<Lock size={18} />}
              type={showPassword ? 'text' : 'password'}
            />
            <button 
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-[42px] text-slate-400 p-1 hover:text-fmm-blue transition-colors"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {error && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="p-4 bg-red-50 text-red-600 text-xs font-semibold rounded-xl flex items-center gap-2 border border-red-100"
            >
              <AlertCircle size={16} />
              {error}
            </motion.div>
          )}

          <button 
            type="submit" 
            disabled={isLoading}
            className="btn-primary w-full py-4 text-lg mt-4 shadow-xl shadow-fmm-blue/20 relative overflow-hidden group"
          >
            {isLoading ? (
              <Loader2 className="animate-spin" size={24} />
            ) : (
              isSignUp ? 'Cadastrar Minha Senha' : 'Entrar'
            )}
            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>

          {!isSignUp && (
            <div className="pt-6 flex flex-col items-center gap-4">
              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-[0.2em]">Portal Oficial</span>
              <div>
                <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Logotipo_da_Fundação_Matias_Machline.png/960px-Logotipo_da_Fundação_Matias_Machline.png" alt="Fundação Matias Machline" className="h-10 w-auto" />
              </div>
            </div>
          )}
        </form>

        <div className="mt-8 pt-6 border-t border-slate-100 text-center">
          <button 
            onClick={() => {
              setIsSignUp(!isSignUp);
              setError(null);
            }}
            className="text-sm font-bold text-fmm-blue hover:underline"
          >
            {isSignUp ? 'Já tem uma senha? Faça login' : 'Primeiro Acesso'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// --- High Level UI Patterns ---

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
      <div className="mb-8">
        <h3 className="text-xl font-display font-bold text-slate-800 flex items-center gap-3">
          <div className="w-2 h-8 bg-fmm-green rounded-full" />
          {title}
        </h3>
        <p className="text-sm text-slate-400 mt-2 ml-5">{description}</p>
      </div>
      {children}
    </div>
  );
}

function DataField({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{label}</label>
      <div className="px-4 py-3 bg-slate-100 border border-slate-200/50 rounded-xl text-sm text-slate-500 font-semibold truncate cursor-not-allowed select-none">
        {value}
      </div>
    </div>
  );
}

function InputField({ label, value, onChange, placeholder = "", type = "text", icon = null }: any) {
  return (
    <div className="space-y-2 group">
      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-1 group-focus-within:text-fmm-blue transition-colors">{label}</label>
      <div className="relative">
        {icon && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-fmm-blue transition-colors">
            {icon}
          </div>
        )}
        <input 
          type={type}
          placeholder={placeholder}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full ${icon ? 'pl-11' : 'pl-5'} pr-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-fmm-blue/50 focus:ring-[6px] focus:ring-fmm-blue/5 outline-none transition-all placeholder:text-slate-300 text-slate-700 font-medium uppercase`}
        />
      </div>
    </div>
  );
}

function SelectionField({ label, options, value, onChange, name }: any) {
  return (
    <div className="space-y-4">
      <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block ml-1">{label}</label>
      <div className="flex flex-wrap gap-3">
        {options.map((opt: string) => (
          <label 
            key={opt}
            className="flex-1 min-w-[130px] cursor-pointer relative group"
          >
            <input 
              type="radio" 
              name={name} 
              className="sr-only" 
              checked={String(value || '').toUpperCase().trim() === String(opt || '').toUpperCase().trim()}
              onChange={() => onChange(opt)}
            />
            <div className={`
              px-5 py-4 rounded-2xl border-2 text-center text-sm font-bold transition-all flex flex-col items-center justify-center gap-1
              ${String(value || '').toUpperCase().trim() === String(opt || '').toUpperCase().trim() 
                ? 'bg-fmm-blue border-fmm-blue text-white shadow-lg shadow-fmm-blue/20' 
                : 'bg-slate-50 border-slate-100 text-slate-600 hover:border-slate-200 hover:bg-white'
              }
            `}>
              {String(value || '').toUpperCase().trim() === String(opt || '').toUpperCase().trim() && (
               <motion.div layoutId={`check-${name}`} initial={false}>
                 <CheckCircle2 size={16} className="text-fmm-green mb-1" />
               </motion.div>
              )}
              <span className="uppercase">{opt}</span>
            </div>
          </label>
        ))}
      </div>
    </div>
  );
}
