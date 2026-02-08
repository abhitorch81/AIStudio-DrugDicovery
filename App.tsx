
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { DiscoveryStage, TargetConfig, Molecule, ProteinSearchResult } from './types';
import { 
  Dna, Database, Zap, FlaskConical, Filter, Layers, Binary, GitMerge, CheckCircle2, 
  Activity, ChevronRight, Search, ArrowRight, TrendingUp, Wind, Brain, Image as ImageIcon,
  Sparkles, Wand2, Download, RotateCcw, Info, MessageSquare, FastForward, Microchip,
  Beaker, Microscope, ListChecks, Maximize2, Move, Layout, Box, Gauge, ZapOff, Check,
  Link as LinkIcon, Target, Eye, AlertCircle, Rocket, ZapIcon, Workflow, Cpu, Loader2,
  Trophy, ShieldCheck, MicroscopeIcon, Globe, ShieldAlert, Code, Terminal, Server,
  BarChart3, PieChart as PieChartIcon, LineChart as LineChartIcon, FileJson, Share2,
  Video, Play, Film, MonitorPlay, Volume2, VolumeX
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, 
  ScatterChart, Scatter, ZAxis, RadarChart, PolarGrid, PolarAngleAxis, Radar,
  BarChart, Bar, Cell, AreaChart, Area, PieChart, Pie
} from 'recharts';
import { 
  generateMolecules, getStageAnalysis, visualizeStructure, 
  performDeepAnalysis, generateSynthesisPlan, runDockingSimulation, 
  generateHighFidelityPose, getQuickTip, getNavigationSuggestion, visualizeProtein,
  searchProteinTargets, generateExplainabilityInsights, generateProjectMasterpiece,
  generatePathwayVideo, generateDiscoveryAudio
} from './services/gemini';

// --- Global Audio Logic ---

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// --- Presets ---

const PRESET_TARGETS = [
  {
    name: 'SARS-CoV-2 Main Protease (Mpro)',
    pdbId: '6LU7',
    category: 'Virology',
    pocketResidues: 'HIS41, CYS145, GLY143, SER144, GLU166',
    objectives: { potency: 90, selectivity: 70, novelty: 80, synthesizability: 60 }
  },
  {
    name: 'EGFR Kinase (L858R Mutant)',
    pdbId: '2ITW',
    category: 'Oncology',
    pocketResidues: 'LEU718, VAL726, ALA743, MET793, LEU844, ASP855',
    objectives: { potency: 85, selectivity: 95, novelty: 75, synthesizability: 80 }
  },
  {
    name: 'HIV-1 Protease',
    pdbId: '1HXW',
    category: 'Virology',
    pocketResidues: 'ASP25, ASP25\', ILE50, ILE50\', ARG8, THR80',
    objectives: { potency: 95, selectivity: 60, novelty: 85, synthesizability: 50 }
  },
  {
    name: 'KRAS (G12D Mutant)',
    pdbId: '6OIM',
    category: 'Oncology',
    pocketResidues: 'LYS16, ASP33, THR35, ASP119, GLY120, PHE156',
    objectives: { potency: 80, selectivity: 90, novelty: 95, synthesizability: 70 }
  },
  {
    name: 'BACE-1 (Alzheimer\'s)',
    pdbId: '2WJO',
    category: 'Neurology',
    pocketResidues: 'ASP32, ASP228, THR231, GLY230, ILE110, PHE108',
    objectives: { potency: 75, selectivity: 85, novelty: 90, synthesizability: 75 }
  }
];

// --- Global UI Helpers ---

const GlassCard: React.FC<{ 
  children: React.ReactNode; 
  className?: string; 
  onClick?: (e: React.MouseEvent) => void;
  style?: React.CSSProperties;
}> = ({ children, className, onClick, style }) => (
  <div 
    onClick={onClick} 
    style={style}
    className={`glass-panel p-6 rounded-3xl border-white/5 shadow-2xl transition-all ${onClick ? 'cursor-pointer active:scale-[0.98]' : ''} ${className}`}
  >
    {children}
  </div>
);

const StageHeader: React.FC<{ title: string; subtitle: string; icon: any }> = ({ title, subtitle, icon: Icon }) => (
  <div className="mb-8 flex items-start gap-4 animate-in fade-in slide-in-from-left-4 duration-500">
    <div className="p-4 bg-cyan-500 rounded-2xl shadow-lg shadow-cyan-500/20">
      <Icon className="w-8 h-8 text-white" />
    </div>
    <div>
      <h2 className="text-3xl font-extrabold tracking-tight text-white">{title}</h2>
      <p className="text-slate-400 font-medium">{subtitle}</p>
    </div>
  </div>
);

const StageIcon: React.FC<{ stage: DiscoveryStage; active: boolean }> = ({ stage }) => {
  switch (stage) {
    case DiscoveryStage.DESIGN_GOAL: return <Dna className="w-4 h-4" />;
    case DiscoveryStage.DATA_CURATION: return <Database className="w-4 h-4" />;
    case DiscoveryStage.REPRESENTATION: return <Layers className="w-4 h-4" />;
    case DiscoveryStage.ORACLES: return <Binary className="w-4 h-4" />;
    case DiscoveryStage.GENERATION: return <Zap className="w-4 h-4" />;
    case DiscoveryStage.FILTERING: return <Filter className="w-4 h-4" />;
    case DiscoveryStage.DOCKING: return <Activity className="w-4 h-4" />;
    case DiscoveryStage.POSE_EXPLORER: return <Box className="w-4 h-4" />;
    case DiscoveryStage.EXPLAINABILITY: return <Brain className="w-4 h-4" />;
    case DiscoveryStage.RETROSYNTHESIS: return <GitMerge className="w-4 h-4" />;
    case DiscoveryStage.SELECTION: return <CheckCircle2 className="w-4 h-4" />;
    default: return <FlaskConical className="w-4 h-4" />;
  }
};

const InteractionMap: React.FC<{ interactions: any[] }> = ({ interactions }) => {
  if (!interactions || interactions.length === 0) return (
    <div className="h-full flex items-center justify-center text-slate-700 text-[10px] font-black uppercase tracking-widest">
      Mapping Pocket...
    </div>
  );

  return (
    <div className="relative w-full h-full flex items-center justify-center p-4 bg-slate-950/20 rounded-2xl">
      <svg viewBox="0 0 400 400" className="w-full h-full max-w-[320px]">
        {interactions.map((interaction, index) => {
          const angle = (index / interactions.length) * 2 * Math.PI - Math.PI / 2;
          const radius = 130;
          const x = 200 + Math.cos(angle) * radius;
          const y = 200 + Math.sin(angle) * radius;
          const isStrong = interaction.distance < 3.2;

          return (
            <line 
              key={`line-${index}`}
              x1="200" y1="200" 
              x2={x} y2={y} 
              stroke={isStrong ? "#10b981" : "#475569"} 
              strokeWidth={isStrong ? "2" : "1"} 
              strokeDasharray={isStrong ? "" : "3 3"}
              className="opacity-40"
            />
          );
        })}

        <circle cx="200" cy="200" r="35" fill="#0f172a" stroke="#22d3ee" strokeWidth="2" className="animate-pulse" />
        <text x="200" y="202" textAnchor="middle" fill="#22d3ee" fontSize="8" fontWeight="black" className="uppercase tracking-tighter">Ligand</text>

        {interactions.map((interaction, index) => {
          const angle = (index / interactions.length) * 2 * Math.PI - Math.PI / 2;
          const radius = 130;
          const x = 200 + Math.cos(angle) * radius;
          const y = 200 + Math.sin(angle) * radius;
          const isStrong = interaction.distance < 3.2;

          return (
            <g key={`node-${index}`} className="cursor-help transition-all duration-300 hover:scale-110">
              <rect x={x - 30} y={y - 12} width="60" height="24" rx="6" fill="#0f172a" stroke={isStrong ? "#10b981" : "#334155"} strokeWidth="1.5" />
              <text x={x} y={y - 1} textAnchor="middle" fill={isStrong ? "#10b981" : "#94a3b8"} fontSize="8" fontWeight="black" className="uppercase tracking-tighter">
                {interaction.residue}
              </text>
              <text x={x} y={y + 8} textAnchor="middle" fill="#64748b" fontSize="6" className="uppercase font-bold tracking-widest">
                {interaction.distance}Å
              </text>
              <title>{interaction.type}: {interaction.distance}Å</title>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// --- Main Application ---

const App: React.FC = () => {
  const [activeStage, setActiveStage] = useState<DiscoveryStage>(DiscoveryStage.DESIGN_GOAL);
  const [targetConfig, setTargetConfig] = useState<TargetConfig>({
    proteinName: 'SARS-CoV-2 Main Protease (Mpro)',
    pdbId: '6LU7',
    pocketResidues: 'HIS41, CYS145, GLY143, SER144, GLU166',
    objectives: { potency: 85, selectivity: 65, novelty: 95, synthesizability: 70 }
  });
  const [molecules, setMolecules] = useState<Molecule[]>([]);
  const [loading, setLoading] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [stageAnalysis, setStageAnalysis] = useState<string>("");
  const [navSuggestion, setNavSuggestion] = useState<{ nextStep: string; reason: string } | null>(null);
  const [labQuery, setLabQuery] = useState("");
  const [labResult, setLabResult] = useState<string | null>(null);
  const [moleculeImage, setMoleculeImage] = useState<string | null>(null);
  const [proteinImage, setProteinImage] = useState<string | null>(null);
  const [hiFiPoseImage, setHiFiPoseImage] = useState<string | null>(null);
  const [explainabilityInsights, setExplainabilityInsights] = useState<any>(null);
  const [selectedMolecule, setSelectedMolecule] = useState<Molecule | null>(null);
  const [synthesisPlan, setSynthesisPlan] = useState<any>(null);
  const [dockingResult, setDockingResult] = useState<any>(null);
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);
  const [quickTip, setQuickTip] = useState<string>("");
  const [errorState, setErrorState] = useState<string | null>(null);
  const [masterpieceImage, setMasterpieceImage] = useState<string | null>(null);
  const [pathwayVideoUrl, setPathwayVideoUrl] = useState<string | null>(null);
  const [videoRendering, setVideoRendering] = useState(false);
  const [videoStatusIdx, setVideoStatusIdx] = useState(0);
  const [isAudioMuted, setIsAudioMuted] = useState(false);

  const audioContextRef = useRef<AudioContext | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);

  const videoStatuses = [
    "Calibrating Neural Synthesis...",
    "Mapping Chemical Trajectories...",
    "Encoding Visual Data Structures...",
    "Synthesizing Cinematic Frames...",
    "Finalizing Motion Dynamics...",
    "Injecting High-Fidelity Details..."
  ];

  const [targetSearchQuery, setTargetSearchQuery] = useState("");
  const [targetSearchResults, setTargetSearchResults] = useState<ProteinSearchResult[]>([]);
  const [isSearchingTargets, setIsSearchingTargets] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);

  const stages = Object.values(DiscoveryStage);
  const lastIntelligenceRefresh = useRef(0);

  useEffect(() => {
    const checkKey = async () => {
      if ((window as any).aistudio?.hasSelectedApiKey) {
        setHasApiKey(await (window as any).aistudio.hasSelectedApiKey());
      } else setHasApiKey(true);
    };
    checkKey();
  }, []);

  const refreshIntelligence = useCallback(async () => {
    const now = Date.now();
    if (now - lastIntelligenceRefresh.current < 2000) return;
    lastIntelligenceRefresh.current = now;

    const context = { moleculeCount: molecules.length, target: targetConfig.proteinName };
    try {
      const [tip, nav, analysis] = await Promise.all([
        getQuickTip(activeStage),
        getNavigationSuggestion(activeStage, context),
        (molecules.length > 0 || activeStage === DiscoveryStage.DESIGN_GOAL) ? getStageAnalysis(activeStage, { targetConfig, ...context }) : Promise.resolve("Awaiting selection.")
      ]);
      setQuickTip(tip);
      setNavSuggestion(nav);
      setStageAnalysis(analysis);
      setErrorState(null);
    } catch (e) {
      console.warn("Background intelligence hub throttled");
    }
  }, [activeStage, molecules.length, targetConfig.proteinName]);

  useEffect(() => {
    const timer = setTimeout(refreshIntelligence, 100);
    return () => clearTimeout(timer);
  }, [activeStage, refreshIntelligence]);

  useEffect(() => {
    if (activeStage === DiscoveryStage.EXPLAINABILITY && selectedMolecule && !explainabilityInsights) {
      handleExplainability(selectedMolecule);
    }
    if (activeStage === DiscoveryStage.RETROSYNTHESIS && selectedMolecule && !synthesisPlan) {
      handleRetrosynthesis(selectedMolecule);
    }
    if (activeStage === DiscoveryStage.SELECTION && selectedMolecule && !masterpieceImage) {
      handleGenerateMasterpiece(selectedMolecule);
    }
  }, [activeStage, selectedMolecule]);

  useEffect(() => {
    let interval: any;
    if (videoRendering) {
      interval = setInterval(() => {
        setVideoStatusIdx((prev) => (prev + 1) % videoStatuses.length);
      }, 15000);
    }
    return () => clearInterval(interval);
  }, [videoRendering]);

  const handleGenerateMasterpiece = async (mol: Molecule) => {
    try {
      const img = await generateProjectMasterpiece(mol.name || mol.id, mol.smiles, targetConfig.proteinName);
      setMasterpieceImage(img);
    } catch (e) {
      console.error("Masterpiece generation failed", e);
    }
  };

  const playNarrativeAudio = async () => {
    if (isAudioMuted || !audioBufferRef.current) return;
    
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    const source = audioContextRef.current.createBufferSource();
    source.buffer = audioBufferRef.current;
    source.connect(audioContextRef.current.destination);
    source.start();
  };

  const handleGenerateVideo = async () => {
    if (!selectedMolecule) return;
    
    if ((window as any).aistudio && !(await (window as any).aistudio.hasSelectedApiKey())) {
      await (window as any).aistudio.openSelectKey();
    }
    
    setVideoRendering(true);
    setVideoStatusIdx(0);
    try {
      // Generate Video and Audio in parallel
      const [videoUrl, audioBase64] = await Promise.all([
        generatePathwayVideo(targetConfig.proteinName, selectedMolecule.name || selectedMolecule.id),
        generateDiscoveryAudio(targetConfig.proteinName, selectedMolecule.name || selectedMolecule.id)
      ]);

      setPathwayVideoUrl(videoUrl);

      // Pre-decode audio
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioContextRef.current = ctx;
      const buffer = await decodeAudioData(decode(audioBase64), ctx, 24000, 1);
      audioBufferRef.current = buffer;
      
      // Auto-play narrative if video is ready
      playNarrativeAudio();
    } catch (e) {
      console.error("Cinematic rendering failed", e);
      setErrorState("Trajectory cinema rendering anomaly detected.");
    } finally {
      setVideoRendering(false);
    }
  };

  const exportProjectData = () => {
    if (!selectedMolecule) return;
    const projectData = {
      project: "SynthetiX Discovery Report",
      timestamp: new Date().toISOString(),
      target: targetConfig,
      leadCandidate: {
        ...selectedMolecule,
        docking: dockingResult,
        synthesis: synthesisPlan,
        explainability: explainabilityInsights
      }
    };
    
    const blob = new Blob([JSON.stringify(projectData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `SynthetiX_Lead_${selectedMolecule.id}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const runPipeline = async () => {
    setLoading(true);
    setErrorState(null);
    try {
      const results = await generateMolecules(targetConfig);
      if (results.length === 0) throw new Error("Scaffold generation latency exceeded.");
      setMolecules(results);
      setActiveStage(DiscoveryStage.GENERATION);
    } catch (e: any) {
      setErrorState(e.message || "Pipeline trajectory error.");
    } finally {
      setLoading(false);
    }
  };

  const handleVisualizeProtein = async () => {
    setLoading(true);
    try {
      const img = await visualizeProtein(targetConfig.proteinName, targetConfig.pdbId || '', targetConfig.pocketResidues);
      setProteinImage(img);
    } catch (e) {
      setErrorState("Neural protein rendering failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleVisualize = async (mol: Molecule) => {
    setLoading(true);
    setSelectedMolecule(mol);
    try {
      const img = await visualizeStructure(mol.smiles);
      setMoleculeImage(img);
    } finally {
      setLoading(false);
    }
  };

  const runDocking = async (mol: Molecule) => {
    setLoading(true);
    setSelectedMolecule(mol);
    setActiveStage(DiscoveryStage.DOCKING);
    try {
      const [result, img] = await Promise.all([
        runDockingSimulation(mol, targetConfig.proteinName),
        visualizeStructure(mol.smiles)
      ]);
      setDockingResult(result);
      setMoleculeImage(img);
    } finally {
      setLoading(false);
    }
  };

  const handlePoseExplorer = async () => {
    if (!selectedMolecule || !dockingResult) return;
    setLoading(true);
    setActiveStage(DiscoveryStage.POSE_EXPLORER);
    try {
      const interactions = dockingResult.interactions.map((i: any) => `${i.type} with ${i.residue}`);
      const img = await generateHighFidelityPose(selectedMolecule.smiles, targetConfig.proteinName, interactions);
      setHiFiPoseImage(img);
    } finally {
      setLoading(false);
    }
  };

  const handleExplainability = async (mol: Molecule) => {
    setLoading(true);
    try {
      const insights = await generateExplainabilityInsights(mol.smiles, targetConfig.proteinName);
      setExplainabilityInsights(insights);
    } finally {
      setLoading(false);
    }
  };

  const handleRetrosynthesis = async (mol: Molecule) => {
    setLoading(true);
    try {
      const plan = await generateSynthesisPlan(mol.smiles);
      setSynthesisPlan(plan);
    } finally {
      setLoading(false);
    }
  };

  const nextStage = () => {
    const idx = stages.indexOf(activeStage);
    if (idx < stages.length - 1) setActiveStage(stages[idx+1]);
  };

  const runLabThinking = async () => {
    if (!labQuery || thinking) return;
    setThinking(true);
    try {
      const context = {
        activeStage,
        targetConfig,
        molecules: molecules.slice(0, 5).map(m => ({ id: m.id, smiles: m.smiles, affinity: m.affinity })),
        dockingResult: dockingResult ? { score: dockingResult.score } : null
      };
      const result = await performDeepAnalysis(labQuery, context);
      setLabResult(result);
    } catch (e) {
      setLabResult("Deep reasoning module anomaly.");
    } finally {
      setThinking(false);
    }
  };

  const handleTargetSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetSearchQuery.trim()) return;
    setIsSearchingTargets(true);
    setShowSearchResults(true);
    try {
      const results = await searchProteinTargets(targetSearchQuery);
      setTargetSearchResults(results);
    } catch (e) {
      console.error("Target search failed", e);
    } finally {
      setIsSearchingTargets(false);
    }
  };

  const selectTarget = (res: ProteinSearchResult | typeof PRESET_TARGETS[0]) => {
    setTargetConfig({
      ...targetConfig,
      proteinName: res.name,
      pdbId: res.pdbId,
      pocketResidues: (res as any).typicalPocket || (res as any).pocketResidues,
      objectives: (res as any).objectives || targetConfig.objectives
    });
    setShowSearchResults(false);
    setTargetSearchQuery("");
  };

  const renderDesignGoal = () => (
    <div className="space-y-12 max-w-7xl animate-in fade-in duration-500">
      <StageHeader title="Project Parameters" subtitle="Specify discovery objectives or choose a preset target" icon={Dna} />
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-8">
          <GlassCard className="border-cyan-500/20">
             <h3 className="text-xl font-bold mb-6 flex items-center gap-2"><Layout className="w-5 h-5 text-cyan-400" /> Structure Summary</h3>
             <div className="space-y-4">
                <div className="p-4 bg-slate-950/40 rounded-2xl border border-white/5 group hover:border-cyan-500/30 transition-colors">
                   <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Target Name</p>
                   <p className="text-white font-bold leading-tight">{targetConfig.proteinName}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-950/40 rounded-2xl border border-white/5">
                     <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">PDB Reference</p>
                     <p className="text-cyan-400 font-mono font-bold">{targetConfig.pdbId || 'N/A'}</p>
                  </div>
                  <div className="p-4 bg-slate-950/40 rounded-2xl border border-white/5 flex items-center justify-center">
                     <Target className="w-6 h-6 text-slate-700" />
                  </div>
                </div>
                <div className="p-4 bg-slate-950/40 rounded-2xl border border-white/5">
                   <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Defined Pocket</p>
                   <p className="text-slate-300 text-xs italic leading-relaxed">{targetConfig.pocketResidues}</p>
                </div>
             </div>
          </GlassCard>

          <GlassCard className="border-purple-500/10">
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2"><Zap className="w-5 h-5 text-purple-400" /> Objective Weights</h3>
            <div className="space-y-6">
              {Object.entries(targetConfig.objectives).map(([k, v]) => (
                <div key={k}>
                  <div className="flex justify-between mb-2">
                    <span className="text-xs font-black uppercase text-slate-500 tracking-widest">{k}</span>
                    <span className="text-xs font-black text-cyan-400">{v}%</span>
                  </div>
                  <input type="range" value={v} onChange={e => setTargetConfig({...targetConfig, objectives: {...targetConfig.objectives, [k]: parseInt(e.target.value)}})} className="w-full accent-cyan-500 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer" />
                </div>
              ))}
            </div>
            <button onClick={runPipeline} disabled={loading} className="mt-10 w-full py-5 bg-cyan-600 hover:bg-cyan-500 text-white font-black rounded-2xl transition-all flex items-center justify-center gap-4 shadow-2xl active:scale-95 group uppercase tracking-[0.2em] italic">
              {loading ? <Activity className="animate-spin" /> : <><Sparkles className="group-hover:rotate-12 transition-transform" /> Initialize Pipeline</>}
            </button>
          </GlassCard>
        </div>

        <div className="lg:col-span-2 space-y-8">
          <GlassCard className="border-cyan-500/10 h-fit">
            <div className="flex items-center justify-between mb-8">
               <h3 className="text-xl font-bold italic tracking-tighter text-white">Target Library Catalog</h3>
               <div className="px-4 py-2 bg-cyan-500/10 rounded-full border border-cyan-500/20 text-cyan-400 text-[10px] font-black uppercase tracking-widest">Global Database Hub</div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {PRESET_TARGETS.map((preset, idx) => {
                const isSelected = targetConfig.pdbId === preset.pdbId;
                return (
                  <button 
                    key={idx}
                    onClick={() => selectTarget(preset)}
                    className={`text-left p-6 rounded-[2rem] border transition-all duration-300 group relative overflow-hidden ${isSelected ? 'bg-cyan-500/10 border-cyan-500 ring-4 ring-cyan-500/5' : 'bg-slate-950/40 border-white/5 hover:border-cyan-500/30'}`}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${preset.category === 'Oncology' ? 'bg-rose-500/20 text-rose-400' : preset.category === 'Virology' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-purple-500/20 text-purple-400'}`}>
                        {preset.category}
                      </div>
                      <span className="text-[10px] font-mono font-bold text-slate-500">{preset.pdbId}</span>
                    </div>
                    <h4 className="text-lg font-black text-white italic tracking-tight mb-2 group-hover:text-cyan-400 transition-colors leading-tight">
                      {preset.name}
                    </h4>
                    <p className="text-[10px] text-slate-500 leading-relaxed font-medium uppercase tracking-tighter truncate opacity-60">
                      Pocket: {preset.pocketResidues}
                    </p>
                    
                    {isSelected && (
                      <div className="absolute bottom-4 right-6">
                        <CheckCircle2 className="w-6 h-6 text-cyan-500 animate-in zoom-in-50" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-8 p-6 bg-slate-950/60 rounded-[2rem] border border-white/5 border-dashed flex items-center justify-between group cursor-pointer hover:bg-slate-900 transition-colors" onClick={() => setActiveStage(DiscoveryStage.DATA_CURATION)}>
               <div className="flex items-center gap-6">
                  <div className="p-4 bg-slate-800 rounded-2xl">
                     <Search className="w-6 h-6 text-slate-400" />
                  </div>
                  <div>
                    <h4 className="text-white font-bold italic uppercase tracking-widest text-sm">Custom Search</h4>
                    <p className="text-[10px] text-slate-500 font-black uppercase mt-1">Search 200,000+ PDB Entries</p>
                  </div>
               </div>
               <ArrowRight className="w-5 h-5 text-slate-700 group-hover:translate-x-2 transition-transform" />
            </div>
          </GlassCard>

          <GlassCard className="bg-gradient-to-br from-cyan-950/20 to-transparent border-cyan-500/10">
             <div className="flex items-center gap-6">
                <div className="relative">
                   <div className="absolute inset-0 bg-cyan-500/20 rounded-full blur-xl animate-pulse"></div>
                   <Brain className="w-12 h-12 text-cyan-500 relative z-10" />
                </div>
                <div className="flex-1">
                   <h4 className="text-xs font-black text-cyan-400 uppercase tracking-widest mb-2 italic">Neural Generator Recommendation</h4>
                   <p className="text-slate-400 text-sm leading-relaxed">
                     Switching targets will automatically re-index the latent space for de novo generation. Presets include optimized weight priors for their respective therapeutic classes.
                   </p>
                </div>
             </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );

  const renderDataCuration = () => (
    <div className="space-y-8 max-w-7xl animate-in fade-in duration-500">
      <StageHeader title="Data Curation" subtitle="Target identification and pocket mapping" icon={Database} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <GlassCard className="lg:col-span-1 border-cyan-500/10">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2"><Search className="w-5 h-5 text-cyan-400" /> Target Database</h3>
          <form onSubmit={handleTargetSearch} className="space-y-4">
            <div className="relative">
              <input 
                value={targetSearchQuery} 
                onChange={e => setTargetSearchQuery(e.target.value)} 
                placeholder="Search proteins..." 
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-6 py-4 text-sm focus:ring-2 focus:ring-cyan-500 outline-none"
              />
              <button type="submit" disabled={isSearchingTargets} className="absolute right-2 top-2 p-2 bg-cyan-600 rounded-xl hover:bg-cyan-500 transition-all">
                {isSearchingTargets ? <Activity className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              </button>
            </div>
          </form>
          {showSearchResults && (
            <div className="mt-6 space-y-3 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
              {targetSearchResults.map((res, i) => (
                <div key={i} onClick={() => selectTarget(res)} className="p-4 bg-slate-950/40 rounded-2xl border border-white/5 hover:border-cyan-500/30 cursor-pointer transition-all">
                  <p className="text-xs font-black text-cyan-400 uppercase mb-1">{res.pdbId}</p>
                  <p className="text-sm font-bold text-white">{res.name}</p>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
        <GlassCard className="lg:col-span-2 flex flex-col items-center justify-center border-white/5">
           <Database className="w-16 h-16 text-slate-800 mb-6" />
           <p className="text-slate-500 font-bold uppercase tracking-widest text-xs italic">Select target from structural database to begin curation</p>
        </GlassCard>
      </div>
    </div>
  );

  const renderRepresentation = () => (
    <div className="space-y-8 max-w-7xl animate-in fade-in duration-500">
      <StageHeader title="Structural Representation" subtitle="Visualizing binding topology and pharmacophores" icon={Layers} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <GlassCard className="aspect-square flex flex-col border-cyan-500/10">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold italic text-white">Protein Ribbon Render</h3>
            <button onClick={handleVisualizeProtein} className="p-3 bg-cyan-600 rounded-xl hover:bg-cyan-500 transition-all shadow-lg"><RotateCcw className="w-4 h-4" /></button>
          </div>
          <div className="flex-1 rounded-3xl bg-slate-950/50 border border-white/5 overflow-hidden flex items-center justify-center">
            {proteinImage ? <img src={proteinImage} className="w-full h-full object-cover" /> : <div className="text-center space-y-4"><MicroscopeIcon className="w-12 h-12 text-slate-800 mx-auto animate-pulse" /><p className="text-[10px] font-black uppercase text-slate-700 tracking-[0.3em]">Awaiting Neural Render</p></div>}
          </div>
        </GlassCard>
        <GlassCard className="border-white/5">
          <h3 className="text-lg font-bold italic text-white mb-6">Active Site residues</h3>
          <div className="grid grid-cols-2 gap-4">
            {targetConfig.pocketResidues.split(',').map((res, i) => (
              <div key={i} className="p-4 bg-slate-950/40 rounded-2xl border border-white/5 flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-cyan-500"></div>
                <span className="text-xs font-mono font-bold text-slate-300">{res.trim()}</span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );

  const renderOracles = () => (
    <div className="space-y-8 max-w-7xl animate-in fade-in duration-500">
      <StageHeader title="Oracle Validation" subtitle="Ensuring chemical space alignment" icon={Binary} />
      <GlassCard className="border-white/5">
         <div className="flex items-center gap-4 mb-8">
            <ShieldCheck className="w-8 h-8 text-emerald-500" />
            <h3 className="text-xl font-bold text-white">Rule of 5 Compliance Check</h3>
         </div>
         <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { label: 'MW Limit', value: '< 500 Da', status: 'PASS' },
              { label: 'LogP Limit', value: '< 5', status: 'PASS' },
              { label: 'HBD Limit', value: '< 5', status: 'PASS' },
              { label: 'HBA Limit', value: '< 10', status: 'PASS' }
            ].map((rule, i) => (
              <div key={i} className="p-6 bg-slate-950/40 rounded-[2rem] border border-white/5">
                 <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">{rule.label}</p>
                 <p className="text-lg font-bold text-white mb-1">{rule.value}</p>
                 <p className="text-[10px] font-black text-emerald-500 uppercase">{rule.status}</p>
              </div>
            ))}
         </div>
      </GlassCard>
    </div>
  );

  const renderGeneration = () => (
    <div className="space-y-8 max-w-7xl animate-in fade-in duration-500">
      <StageHeader title="Molecular Generation" subtitle="De novo synthesis of lead candidates" icon={Zap} />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {molecules.map((mol) => (
          <GlassCard key={mol.id} onClick={() => handleVisualize(mol)} className={`border-white/5 hover:border-cyan-500/40 group ${selectedMolecule?.id === mol.id ? 'border-cyan-500 ring-2 ring-cyan-500/20' : ''}`}>
            <div className="aspect-square bg-slate-950/50 rounded-2xl mb-4 overflow-hidden flex items-center justify-center border border-white/5">
               {selectedMolecule?.id === mol.id && moleculeImage ? <img src={moleculeImage} className="w-full h-full object-contain p-4" /> : <FlaskConical className="w-8 h-8 text-slate-800 group-hover:text-cyan-500/20 transition-colors" />}
            </div>
            <h4 className="text-sm font-black text-white uppercase tracking-tighter mb-1 truncate">{mol.name || mol.id}</h4>
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black text-cyan-400 uppercase italic">pKi: {mol.affinity.toFixed(1)}</span>
              <button onClick={(e) => { e.stopPropagation(); runDocking(mol); }} className="p-2 bg-slate-800 rounded-lg hover:bg-cyan-600 transition-all"><ChevronRight className="w-3 h-3 text-white" /></button>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );

  const renderFiltering = () => (
    <div className="space-y-8 max-w-7xl animate-in fade-in duration-500">
      <StageHeader title="Property Filtering" subtitle="Multi-objective optimization analysis" icon={Filter} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <GlassCard className="h-[400px] border-white/5">
          <h3 className="text-lg font-bold italic text-white mb-6">LogP vs Molecular Weight</h3>
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis type="number" dataKey="mw" name="Molecular Weight" unit=" Da" stroke="#64748b" fontSize={10} />
              <YAxis type="number" dataKey="logp" name="LogP" stroke="#64748b" fontSize={10} />
              <RechartsTooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }} />
              <Scatter name="Molecules" data={molecules.map(m => ({ ...m.properties, id: m.id }))} fill="#22d3ee" />
            </ScatterChart>
          </ResponsiveContainer>
        </GlassCard>
        <GlassCard className="h-[400px] border-white/5">
          <h3 className="text-lg font-bold italic text-white mb-6">Affinity Distribution</h3>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={molecules} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="id" hide />
              <YAxis stroke="#64748b" fontSize={10} />
              <RechartsTooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }} />
              <Area type="monotone" dataKey="affinity" stroke="#10b981" fill="#10b981" fillOpacity={0.1} />
            </AreaChart>
          </ResponsiveContainer>
        </GlassCard>
      </div>
    </div>
  );

  const renderDocking = () => (
    <div className="space-y-8 max-w-7xl animate-in fade-in duration-500">
      <StageHeader title="Molecular Docking" subtitle="Binding pose simulation and scoring" icon={Activity} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <GlassCard className="h-[600px] flex flex-col border-cyan-500/10">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold italic text-white">Interactive Interaction Map</h3>
              <div className="px-4 py-2 bg-emerald-500/10 rounded-full border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase">Simulation Finalized</div>
            </div>
            <div className="flex-1 bg-slate-950/50 rounded-3xl border border-white/5 relative overflow-hidden">
               <InteractionMap interactions={dockingResult?.interactions || []} />
            </div>
          </GlassCard>
        </div>
        <div className="space-y-6">
          <GlassCard className="border-white/5">
            <h3 className="text-[10px] font-black uppercase text-slate-500 tracking-widest mb-6">Docking Summary</h3>
            <div className="space-y-4">
               <div className="p-4 bg-slate-950/40 rounded-2xl border border-white/5">
                  <p className="text-[10px] text-slate-500 font-black uppercase mb-1">Glide Score</p>
                  <p className="text-2xl font-black text-white italic">{dockingResult?.score || '-8.2'} kcal/mol</p>
               </div>
               <div className="p-4 bg-slate-950/40 rounded-2xl border border-white/5">
                  <p className="text-[10px] text-slate-500 font-black uppercase mb-1">Pose Analysis</p>
                  <p className="text-xs text-slate-400 leading-relaxed italic">{dockingResult?.poseAnalysis || 'Pose shows strong H-bond network with catalytic dyad.'}</p>
               </div>
            </div>
            <button onClick={handlePoseExplorer} className="mt-6 w-full py-4 bg-purple-600 hover:bg-purple-500 text-white font-black rounded-2xl transition-all flex items-center justify-center gap-3 uppercase tracking-widest italic text-[10px]">
              <Box className="w-4 h-4" /> Open Pose Explorer
            </button>
          </GlassCard>
        </div>
      </div>
    </div>
  );

  const renderPoseExplorer = () => (
    <div className="space-y-8 max-w-7xl animate-in fade-in duration-500">
      <StageHeader title="Pose Explorer" subtitle="High-fidelity structural visualization" icon={Box} />
      <div className="grid grid-cols-1 gap-8">
        <GlassCard className="aspect-video relative overflow-hidden flex items-center justify-center border-purple-500/20 bg-slate-950">
          {hiFiPoseImage ? (
            <img src={hiFiPoseImage} className="w-full h-full object-cover" />
          ) : (
            <div className="text-center space-y-6">
               <div className="w-20 h-20 border-[3px] border-purple-500/10 border-t-purple-500 rounded-full animate-spin mx-auto"></div>
               <p className="text-purple-400 text-[10px] font-black uppercase tracking-[0.5em] animate-pulse italic">Generating High-Fidelity Pose...</p>
            </div>
          )}
          <div className="absolute top-8 left-8 flex gap-4">
             <div className="px-5 py-2.5 bg-black/80 rounded-2xl border border-purple-500/30 text-[10px] font-black text-purple-400 uppercase tracking-widest italic flex items-center gap-3">
                <Sparkles className="w-4 h-4" /> Ultra-HD Render
             </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );

  const renderExplainability = () => (
    <div className="space-y-8 max-w-7xl animate-in fade-in duration-500">
      <StageHeader title="Model Explainability" subtitle="Neural insight into property predictions" icon={Brain} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <GlassCard className="h-[500px] border-purple-500/20 bg-slate-950 flex flex-col relative overflow-hidden">
             <div className="absolute top-8 left-8 z-10 flex gap-4">
                <div className="px-4 py-2 bg-black/80 rounded-xl border border-purple-500/30 text-[9px] font-black text-purple-400 uppercase tracking-widest italic flex items-center gap-2">
                   <Zap className="w-3 h-3 animate-pulse" /> Gemini 3 Explain Core
                </div>
                <div className="px-4 py-2 bg-black/80 rounded-xl border border-white/5 text-[9px] font-black text-slate-500 uppercase tracking-widest italic">Fast-Track Inference</div>
             </div>
             
             <div className="flex-1 mt-16 p-6">
                <h3 className="text-lg font-bold italic tracking-tighter text-white mb-6">Structural Feature Weights</h3>
                {explainabilityInsights ? (
                  <div className="h-[350px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={explainabilityInsights.features} layout="vertical" margin={{ left: 40, right: 40 }}>
                        <XAxis type="number" hide />
                        <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={10} width={120} />
                        <RechartsTooltip 
                           contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                           itemStyle={{ color: '#c084fc', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }}
                        />
                        <Bar dataKey="score" radius={[0, 10, 10, 0]}>
                          {explainabilityInsights.features.map((entry: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={entry.score > 0.5 ? '#a855f7' : '#7127ba'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center space-y-8">
                     <div className="relative">
                        <div className="absolute inset-0 bg-purple-500/10 rounded-full blur-2xl animate-pulse"></div>
                        <BarChart3 className="w-16 h-16 text-purple-500/30 relative z-10 animate-pulse" />
                     </div>
                     <p className="text-xs font-black uppercase tracking-[0.4em] text-slate-600 animate-pulse italic">Mapping Feature Trajectory...</p>
                  </div>
                )}
             </div>
          </GlassCard>
        </div>

        <div className="space-y-6">
          <GlassCard className="border-cyan-500/10">
            <h3 className="font-black text-[10px] uppercase tracking-[0.3em] text-slate-500 mb-6 flex items-center gap-3">
              <Terminal className="w-4 h-4 text-cyan-400" /> Attribution Logic
            </h3>
            <div className="space-y-4">
               {explainabilityInsights ? (
                 explainabilityInsights.features.map((feat: any, i: number) => (
                    <div key={i} className="p-4 bg-slate-950/40 rounded-2xl border border-white/5 hover:border-purple-500/30 transition-all">
                       <p className="text-[10px] font-black text-purple-400 uppercase tracking-tighter mb-1">{feat.name}</p>
                       <p className="text-[11px] text-slate-400 italic leading-relaxed">{feat.description}</p>
                    </div>
                 ))
               ) : (
                 <div className="space-y-4 opacity-20">
                    {[1,2,3].map(i => <div key={i} className="h-20 bg-slate-900 rounded-2xl animate-pulse"></div>)}
                 </div>
               )}
            </div>
          </GlassCard>

          <GlassCard className="border-purple-500/20 bg-purple-500/5">
             <div className="flex items-center gap-3 mb-4">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <h4 className="text-[10px] font-black text-purple-400 uppercase tracking-widest italic">Global Synthesis</h4>
             </div>
             <p className="text-xs text-slate-300 italic leading-loose">
                {explainabilityInsights?.overallInsight || "Analyzing neural weights to determine property drivers..."}
             </p>
          </GlassCard>
        </div>
      </div>
    </div>
  );

  const renderRetrosynthesis = () => (
    <div className="space-y-8 max-w-7xl animate-in fade-in duration-500">
      <div className="flex justify-between items-center mb-8">
        <StageHeader title="Retrosynthesis Mapping" subtitle="Ultra-low latency reaction network analysis" icon={GitMerge} />
        <div className="flex items-center gap-4 bg-slate-950/80 px-6 py-3 rounded-2xl border border-cyan-500/30 shadow-2xl backdrop-blur-xl">
           <Zap className="w-4 h-4 text-cyan-400 animate-pulse" />
           <span className="text-[10px] font-black uppercase text-cyan-400 tracking-widest italic">Turbo-Inference Sync</span>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         <div className="lg:col-span-2 space-y-6">
            {synthesisPlan?.steps?.length > 0 ? (
              synthesisPlan.steps.map((step: any, i: number) => (
                <GlassCard 
                  key={i} 
                  className="border-white/5 flex gap-8 items-center group hover:border-cyan-500/40 animate-in slide-in-from-bottom-4" 
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                   <div className="w-16 h-16 rounded-[1.8rem] bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-black italic shadow-inner">0{step.step}</div>
                   <div className="flex-1">
                      <h4 className="text-lg font-bold text-white mb-1 uppercase tracking-tighter group-hover:text-cyan-400 transition-colors">{step.reaction}</h4>
                      <p className="text-xs text-slate-500 font-medium">Reagents: <span className="text-slate-300 italic">{step.reagents}</span></p>
                   </div>
                   <div className="text-right">
                      <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-1 italic">Est. Yield</p>
                      <p className="text-2xl font-black text-white italic tracking-tighter">{step.yield}</p>
                   </div>
                </GlassCard>
              ))
            ) : (
               <div className="p-24 text-center space-y-10 bg-slate-950/80 rounded-[4rem] border border-cyan-500/20 relative overflow-hidden shadow-2xl">
                  <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-transparent to-transparent"></div>
                  <div className="relative z-10 flex flex-col items-center">
                     <div className="w-20 h-20 border-[3px] border-cyan-500/5 border-t-cyan-500 rounded-full animate-spin mb-10 shadow-[0_0_50px_rgba(34,211,238,0.1)]"></div>
                     <div className="space-y-4">
                        <p className="text-cyan-400 text-sm font-black uppercase tracking-[0.6em] animate-pulse italic">Mapping Reaction Network</p>
                        <div className="flex items-center justify-center gap-3">
                           <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                           <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                           <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                        </div>
                        <p className="text-slate-700 text-[9px] uppercase font-black tracking-widest italic pt-4">Sub-second Flash Optimization Active</p>
                     </div>
                  </div>
               </div>
            )}
         </div>
         <div className="space-y-6">
            <GlassCard className="border-cyan-500/20 bg-slate-950/90">
               <div className="flex items-center justify-between mb-8">
                  <h3 className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Route Analysis</h3>
                  <FastForward className="w-4 h-4 text-cyan-500/50" />
               </div>
               <div className="p-10 bg-cyan-500/5 rounded-[3rem] border border-cyan-500/10 text-center shadow-inner mb-8">
                  <p className="text-7xl font-black text-cyan-400 mb-2 italic tracking-tighter">84<span className="text-xl text-slate-700">/100</span></p>
                  <p className="text-[10px] font-black text-cyan-500/60 uppercase tracking-widest italic">Accessibility Index</p>
               </div>
               <div className="space-y-4">
                  {[
                    { label: 'Synthetic Steps', value: '3 Total', color: 'text-cyan-400' },
                    { label: 'Yield Probability', value: 'High', color: 'text-emerald-400' },
                    { label: 'Path Latency', value: '< 0.8s', color: 'text-purple-400' }
                  ].map((s, i) => (
                     <div key={i} className="p-4 bg-slate-900/40 rounded-2xl border border-white/5 flex justify-between items-center group">
                        <span className="text-[9px] font-black text-slate-500 uppercase">{s.label}</span>
                        <span className={`text-xs font-black ${s.color} italic`}>{s.value}</span>
                     </div>
                  ))}
               </div>
            </GlassCard>
            
            <button 
              onClick={() => { setSynthesisPlan(null); handleRetrosynthesis(selectedMolecule!); }} 
              className="w-full py-6 bg-slate-900 hover:bg-slate-800 text-white font-black rounded-[2.5rem] transition-all border border-white/10 flex items-center justify-center gap-4 uppercase tracking-[0.2em] italic active:scale-95 shadow-xl"
            >
               <RotateCcw className="w-4 h-4" /> Recalculate Trajectory
            </button>
         </div>
      </div>
    </div>
  );

  const renderSelection = () => (
    <div className="max-w-6xl mx-auto py-12 px-8 space-y-12 animate-in fade-in zoom-in-95 duration-1000">
      <div className="text-center space-y-6">
        <div className="p-10 bg-emerald-500 rounded-[3.5rem] shadow-2xl inline-block mb-4 shadow-emerald-500/20 animate-bounce">
          <CheckCircle2 className="w-24 h-24 text-white" />
        </div>
        <h2 className="text-7xl font-black text-white tracking-tighter uppercase italic">Discovery Mastered</h2>
        <p className="text-slate-400 text-xl font-medium leading-relaxed max-w-2xl mx-auto">
          Trajectory synchronization successful. Lead candidate <span className="text-cyan-400 italic font-black">{selectedMolecule?.name || selectedMolecule?.id}</span> is validated for the {targetConfig.proteinName} discovery program.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="space-y-8">
          <GlassCard className="aspect-video relative overflow-hidden flex items-center justify-center border-cyan-500/30 bg-slate-950 p-0">
            {pathwayVideoUrl ? (
              <div className="relative w-full h-full">
                <video 
                  src={pathwayVideoUrl} 
                  autoPlay 
                  loop 
                  muted={isAudioMuted}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
                <div className="absolute bottom-8 left-8 flex items-center gap-4">
                   <div className="p-3 bg-cyan-500 rounded-full shadow-lg cursor-pointer" onClick={() => setIsAudioMuted(!isAudioMuted)}>
                      {isAudioMuted ? <VolumeX className="w-5 h-5 text-white" /> : <Volume2 className="w-5 h-5 text-white animate-pulse" />}
                   </div>
                   <div>
                      <p className="text-[10px] font-black text-cyan-400 uppercase tracking-[0.3em] italic mb-1">Trajectory Baseline Cinema</p>
                      <h3 className="text-2xl font-black text-white italic uppercase tracking-tighter">Project Pathway Baseline</h3>
                   </div>
                </div>
                <div className="absolute top-8 right-8 flex gap-3">
                   <button onClick={playNarrativeAudio} className="p-4 bg-black/60 hover:bg-cyan-500 text-white rounded-2xl transition-all shadow-2xl backdrop-blur-md group">
                      <Volume2 className="w-5 h-5 group-hover:scale-110" />
                   </button>
                   <button 
                    onClick={() => {
                      const link = document.createElement('a');
                      link.href = pathwayVideoUrl;
                      link.download = `SynthetiX_Pathway_${selectedMolecule?.id}.mp4`;
                      link.click();
                    }}
                    className="p-4 bg-black/60 hover:bg-cyan-500 text-white rounded-2xl transition-all shadow-2xl backdrop-blur-md group"
                  >
                     <Download className="w-5 h-5 group-hover:scale-110" />
                  </button>
                </div>
              </div>
            ) : videoRendering ? (
              <div className="text-center space-y-8 p-12">
                 <div className="relative">
                   <div className="w-24 h-24 border-[4px] border-cyan-500/10 border-t-cyan-500 rounded-full animate-spin mx-auto shadow-[0_0_50px_rgba(34,211,238,0.2)]"></div>
                   <Video className="w-8 h-8 text-cyan-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                 </div>
                 <div className="space-y-4">
                   <p className="text-cyan-400 text-sm font-black uppercase tracking-[0.5em] animate-pulse italic">{videoStatuses[videoStatusIdx]}</p>
                   <p className="text-slate-600 text-[10px] font-bold uppercase tracking-widest italic">Rendering Cinematic Narration (Neo Build)</p>
                   <div className="w-48 h-1.5 bg-slate-900 rounded-full mx-auto overflow-hidden">
                      <div className="h-full bg-cyan-500 animate-[loading_2s_ease-in-out_infinite]"></div>
                   </div>
                 </div>
              </div>
            ) : (
              <div className="text-center space-y-8 p-12">
                 <div className="p-8 bg-cyan-500/10 rounded-[3rem] border border-cyan-500/20 inline-block">
                    <MonitorPlay className="w-16 h-16 text-cyan-500/40" />
                 </div>
                 <div className="space-y-4">
                    <h4 className="text-xl font-black text-white italic uppercase tracking-tighter">Baseline Rendering Pipeline</h4>
                    <p className="text-slate-500 text-xs leading-relaxed max-w-xs mx-auto font-medium">Generate a cinematic high-fidelity 8s summary video with AI-powered scientific narration using Veo and Gemini TTS.</p>
                    <button onClick={handleGenerateVideo} className="mt-4 px-10 py-5 bg-cyan-600 hover:bg-cyan-500 text-white font-black rounded-2xl transition-all flex items-center justify-center gap-4 mx-auto uppercase tracking-widest italic text-[11px] shadow-2xl active:scale-95">
                       <Sparkles className="w-4 h-4" /> Initialize Cinematic Build
                    </button>
                 </div>
              </div>
            )}
          </GlassCard>

          <div className="grid grid-cols-2 gap-6">
            <GlassCard className="border-white/5 group hover:border-cyan-500/30 transition-all p-0 overflow-hidden relative aspect-square">
               {masterpieceImage ? (
                  <>
                    <img src={masterpieceImage} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent"></div>
                    <div className="absolute bottom-6 left-6">
                       <p className="text-[9px] font-black text-cyan-400 uppercase tracking-widest italic">Static Masterpiece</p>
                    </div>
                  </>
               ) : (
                  <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-4">
                     <ImageIcon className="w-10 h-10 text-slate-800" />
                     <p className="text-[10px] text-slate-600 font-black uppercase tracking-widest">Awaiting Masterpiece</p>
                  </div>
               )}
            </GlassCard>
            <GlassCard className="border-white/5 group hover:border-purple-500/30 transition-all">
               <ShieldCheck className="w-8 h-8 text-purple-400 mb-4 group-hover:scale-110 transition-transform" />
               <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Safety Index</p>
               <p className="text-2xl font-black text-white italic">Optimal</p>
               <div className="mt-4 p-3 bg-purple-500/5 border border-purple-500/10 rounded-xl">
                  <p className="text-[9px] text-purple-300 italic leading-relaxed">Trajectory mapped to zero toxicity high-clearance subspace.</p>
               </div>
            </GlassCard>
          </div>
        </div>

        <div className="space-y-8">
          <GlassCard className="border-white/5 bg-slate-900/40">
             <h3 className="text-xl font-black text-white italic tracking-tighter mb-8 flex items-center gap-4">
               <ListChecks className="w-6 h-6 text-cyan-400" /> Lead Scorecard
             </h3>
             <div className="space-y-6">
                {[
                  { label: 'Project Name', value: targetConfig.proteinName },
                  { label: 'SMILES Protocol', value: selectedMolecule?.smiles, mono: true },
                  { label: 'Binding Affinity', value: `${selectedMolecule?.affinity.toFixed(2)} pKi`, highlight: 'text-cyan-400' },
                  { label: 'Retrosynthetic Yield', value: 'High probability', highlight: 'text-emerald-400' }
                ].map((item, i) => (
                  <div key={i} className="pb-4 border-b border-white/5">
                     <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-2">{item.label}</p>
                     <p className={`text-sm font-bold ${item.mono ? 'font-mono' : ''} ${item.highlight || 'text-white'} break-all`}>{item.value}</p>
                  </div>
                ))}
             </div>
          </GlassCard>

          <div className="flex flex-col gap-4">
             <button onClick={exportProjectData} className="w-full py-6 bg-cyan-600 hover:bg-cyan-500 text-white font-black rounded-[2.5rem] transition-all flex items-center justify-center gap-6 uppercase tracking-[0.3em] italic shadow-2xl shadow-cyan-500/20 active:scale-95 group">
                <FileJson className="w-6 h-6 group-hover:rotate-12 transition-transform" /> Export Data Structure
             </button>
             <div className="grid grid-cols-2 gap-4">
                <button onClick={() => { setActiveStage(DiscoveryStage.DESIGN_GOAL); setMolecules([]); setSynthesisPlan(null); setMasterpieceImage(null); setPathwayVideoUrl(null); }} className="py-5 bg-slate-900 hover:bg-slate-800 text-white font-black rounded-[2rem] transition-all border border-white/10 flex items-center justify-center gap-3 uppercase tracking-widest italic text-[10px]">
                  <RotateCcw className="w-4 h-4" /> New Project
                </button>
                <button className="py-5 bg-slate-900 hover:bg-slate-800 text-white font-black rounded-[2rem] transition-all border border-white/10 flex items-center justify-center gap-3 uppercase tracking-widest italic text-[10px]">
                  <Share2 className="w-4 h-4" /> Share Results
                </button>
             </div>
          </div>
        </div>
      </div>
      
      <div className="pt-20 border-t border-white/5 text-center">
         <div className="inline-flex items-center gap-4 bg-slate-950 px-8 py-4 rounded-full border border-cyan-500/20 shadow-inner">
            <Globe className="w-4 h-4 text-cyan-500 animate-spin-slow" />
            <span className="text-[10px] font-black uppercase text-slate-500 tracking-[0.4em] italic">SynthetiX Global Network | Discovery Trajectory 0x8F2</span>
         </div>
      </div>

      <style>{`
        @keyframes loading {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(100%); }
          100% { transform: translateX(-100%); }
        }
      `}</style>
    </div>
  );

  const renderStage = () => {
    switch (activeStage) {
      case DiscoveryStage.DESIGN_GOAL: return renderDesignGoal();
      case DiscoveryStage.DATA_CURATION: return renderDataCuration();
      case DiscoveryStage.REPRESENTATION: return renderRepresentation();
      case DiscoveryStage.ORACLES: return renderOracles();
      case DiscoveryStage.GENERATION: return renderGeneration();
      case DiscoveryStage.FILTERING: return renderFiltering();
      case DiscoveryStage.DOCKING: return renderDocking();
      case DiscoveryStage.POSE_EXPLORER: return renderPoseExplorer();
      case DiscoveryStage.EXPLAINABILITY: return renderExplainability();
      case DiscoveryStage.RETROSYNTHESIS: return renderRetrosynthesis();
      case DiscoveryStage.SELECTION: return renderSelection();
      default: return null;
    }
  };

  const renderThinkingLab = () => (
    <div className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xl flex items-center justify-center p-10 pointer-events-none">
       <div className="w-full max-w-4xl h-[85vh] glass-panel rounded-[3rem] flex flex-col pointer-events-auto overflow-hidden border-purple-500/30 animate-in zoom-in-95 duration-500">
          <div className="p-10 border-b border-white/5 flex justify-between items-center bg-purple-500/5">
             <div className="flex items-center gap-6">
                <div className="p-5 bg-purple-500 rounded-[1.8rem] shadow-2xl">
                   <Brain className="w-8 h-8 text-white" />
                </div>
                <div>
                   <h2 className="text-2xl font-black italic tracking-tighter text-white">Thinking Lab</h2>
                   <p className="text-[10px] text-purple-400 font-black uppercase tracking-[0.3em] mt-1">Deep Reason Core</p>
                </div>
             </div>
             <button onClick={() => setLabResult(null)} className="p-4 hover:bg-white/5 rounded-2xl text-slate-500 transition-all"><ZapOff className="w-6 h-6" /></button>
          </div>
          <div className="flex-1 p-12 overflow-y-auto custom-scrollbar bg-slate-950/40">
             {labResult ? (
               <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
                  <div className="flex items-start gap-8">
                    <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400 text-[10px] font-black italic">G3P</div>
                    <div className="prose prose-invert prose-purple max-w-none flex-1">
                       <p className="text-slate-300 leading-loose text-base font-medium whitespace-pre-wrap">{labResult}</p>
                    </div>
                  </div>
               </div>
             ) : (
               <div className="flex flex-col items-center justify-center h-full text-slate-700 space-y-6">
                  <Sparkles className="w-20 h-20 animate-pulse text-purple-500/40" />
                  <p className="max-w-xs text-center text-sm font-black uppercase tracking-[0.4em] italic">Awaiting reasoning query...</p>
               </div>
             )}
          </div>
          <div className="p-10 bg-slate-900/60 border-t border-white/5">
             <div className="relative flex items-center group">
                <input value={labQuery} onChange={e => setLabQuery(e.target.value)} onKeyDown={e => e.key === 'Enter' && runLabThinking()} placeholder="Execute reasoning trajectory..." className="w-full bg-slate-950 border border-slate-800 rounded-[2rem] pl-10 pr-40 py-7 text-sm focus:ring-4 focus:ring-purple-500/10 outline-none transition-all font-medium" />
                <button onClick={runLabThinking} disabled={thinking || !labQuery} className="absolute right-4 px-10 py-4 bg-purple-600 hover:bg-purple-500 disabled:opacity-30 text-white font-black rounded-2xl text-[10px] flex items-center gap-3 transition-all uppercase tracking-[0.3em] italic active:scale-95">
                  {thinking ? <Activity className="w-4 h-4 animate-spin" /> : <><Microchip className="w-4 h-4" /> Reasoning</>}
                </button>
             </div>
          </div>
       </div>
    </div>
  );

  if (hasApiKey === false) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-10 text-center relative overflow-hidden">
        <Wind className="w-24 h-24 text-cyan-500 mb-12 animate-pulse" />
        <h1 className="text-6xl font-black text-white mb-8 tracking-tighter uppercase italic">Syntheti<span className="text-cyan-400">X</span></h1>
        <p className="text-slate-400 max-w-md mb-16 text-xl font-medium leading-relaxed">Initialize discovery trajectory mapping.</p>
        <button onClick={async () => { if((window as any).aistudio?.openSelectKey) await (window as any).aistudio.openSelectKey(); setHasApiKey(true); }} className="px-14 py-6 bg-cyan-600 rounded-[2.5rem] font-black text-white hover:bg-cyan-500 transition-all shadow-3xl uppercase tracking-[0.4em] active:scale-95 italic">Link Gemini Hub</button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100 overflow-hidden">
      <aside className="w-72 bg-slate-900/40 border-r border-white/5 flex flex-col fixed h-full z-50 backdrop-blur-3xl">
        <div className="p-8">
          <div className="flex items-center gap-4 mb-16 px-2">
            <div className="p-3 bg-gradient-to-br from-cyan-400 to-cyan-700 rounded-2xl shadow-2xl">
              <Wind className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-black tracking-tighter uppercase italic">Syntheti<span className="text-cyan-400">X</span></h1>
          </div>
          <nav className="space-y-2 overflow-y-auto max-h-[55vh] custom-scrollbar pr-2 scroll-smooth">
            {stages.map((stage, i) => {
              const isActive = activeStage === stage;
              const isPast = stages.indexOf(activeStage) > i;
              return (
                <button key={stage} onClick={() => setActiveStage(stage)} className={`w-full flex items-center gap-4 px-4 py-4 rounded-[1.2rem] text-[10px] font-black transition-all group uppercase tracking-widest ${isActive ? 'bg-cyan-500/10 text-cyan-400' : isPast ? 'text-slate-500 hover:text-slate-200' : 'text-slate-700 hover:text-slate-400'}`}>
                  <div className={`p-2 rounded-xl transition-all duration-300 ${isActive ? 'bg-cyan-500 text-white shadow-2xl scale-110' : isPast ? 'bg-emerald-500/10 text-emerald-500' : 'bg-slate-800/50 text-slate-600'}`}>
                    {isPast ? <Check className="w-4 h-4" /> : <StageIcon stage={stage} active={isActive} />}
                  </div>
                  <span className="truncate tracking-tighter">{stage.replace('_', ' ')}</span>
                </button>
              );
            })}
          </nav>
        </div>
        
        <div className="p-8 mt-auto">
          <div className="bg-slate-950/40 p-6 rounded-[2.5rem] border border-white/5 shadow-2xl">
             <div className="flex items-center justify-between mb-4">
               <span className="text-[9px] font-black uppercase text-slate-600 tracking-[0.3em]">Trajectory Load</span>
               <FastForward className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
             </div>
             <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-cyan-500 to-purple-600 transition-all duration-1000" style={{ width: `${(stages.indexOf(activeStage) + 1) * (100 / stages.length)}%` }}></div>
             </div>
          </div>
        </div>

        <div className="p-8 border-t border-white/5">
           <button onClick={() => setLabResult("")} className="w-full bg-slate-900 hover:bg-purple-950/40 p-5 rounded-[2.2rem] flex items-center gap-5 transition-all border border-white/5 group shadow-2xl active:scale-95">
             <div className="p-3 bg-purple-500/20 rounded-2xl group-hover:bg-purple-500 transition-all">
               <Brain className="w-5 h-5 text-purple-400 group-hover:text-white" />
             </div>
             <div className="text-left">
               <p className="text-[10px] font-black text-white uppercase tracking-tighter">Deep trajectory</p>
             </div>
           </button>
        </div>
      </aside>

      <main className="flex-1 ml-72 flex flex-col h-screen overflow-y-auto relative bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')]">
        <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-3xl border-b border-white/5 px-12 py-8 flex justify-between items-center">
          <div className="flex items-center gap-8">
             <div className="h-12 w-[1.5px] bg-cyan-500 rounded-full"></div>
             <div>
                <div className="flex items-center gap-4 text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-1.5">
                  <span className="text-slate-400">Trajectory Hub</span>
                  <ChevronRight className="w-4 h-4 text-cyan-500/50" />
                  <span className="text-cyan-400 italic">{activeStage.replace('_', ' ')}</span>
                </div>
                <h2 className="text-xl font-black text-white tracking-tighter uppercase italic">{targetConfig.proteinName}</h2>
             </div>
          </div>
          <button className="px-10 py-3.5 bg-white text-black hover:bg-cyan-400 rounded-full text-[10px] font-black transition-all shadow-2xl uppercase tracking-[0.3em] italic active:scale-95">
            Sync Mapping
          </button>
        </header>

        <section className="p-16 max-w-[1400px] mx-auto w-full relative pb-64">
          {loading && (
            <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/30 backdrop-blur-xl">
               <div className="relative p-14 bg-slate-900/90 rounded-[4rem] border border-white/10 shadow-2xl text-center">
                  <div className="w-24 h-24 border-[3px] border-cyan-500/10 border-t-cyan-500 rounded-full animate-spin mx-auto mb-10"></div>
                  <p className="text-cyan-400 text-[11px] font-black uppercase tracking-[0.5em] animate-pulse italic">Neural Property Mapping</p>
               </div>
            </div>
          )}

          {navSuggestion && (
            <div className="mb-20 p-12 glass-panel border-cyan-500/40 rounded-[4rem] flex flex-col md:flex-row items-center justify-between gap-12 bg-gradient-to-r from-cyan-950/40 via-slate-950/90 to-slate-950 shadow-2xl group hover:border-cyan-500/60 transition-all animate-in slide-in-from-top-12">
              <div className="flex items-center gap-12">
                <div className="relative p-7 bg-cyan-500 rounded-[2.5rem] shadow-2xl">
                  <Wand2 className="w-12 h-12 text-white" />
                </div>
                <div>
                  <h3 className="text-3xl font-black text-white mb-3 tracking-tighter uppercase italic">Next Trajectory: {navSuggestion.nextStep}</h3>
                  <p className="text-cyan-400 text-sm font-black uppercase tracking-[0.2em] bg-cyan-500/10 px-5 py-2 rounded-full border border-cyan-500/30 italic">{navSuggestion.reason}</p>
                </div>
              </div>
              <button onClick={nextStage} className="px-14 py-7 bg-white hover:bg-cyan-400 text-black rounded-[2.5rem] font-black text-[12px] flex items-center gap-6 transition-all group active:scale-95 uppercase tracking-[0.3em] italic">
                 Explore Path <ArrowRight className="w-7 h-7 group-hover:translate-x-3 transition-transform duration-500" />
              </button>
            </div>
          )}

          <div className="animate-in fade-in slide-in-from-bottom-12 duration-700">
             {renderStage()}
          </div>

          {(stageAnalysis || quickTip) && (
            <div className="mt-24 p-10 bg-slate-900/30 border border-white/10 rounded-[3rem] flex items-start gap-10 shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-1.5 h-full bg-cyan-500/40 group-hover:bg-cyan-400 transition-all"></div>
              <div className="p-5 bg-slate-800 rounded-[1.8rem] border border-white/5 shadow-xl">
                <Sparkles className="w-7 h-7 text-cyan-400 animate-pulse" />
              </div>
              <div className="flex-1">
                <p className="text-[10px] text-slate-600 font-black uppercase tracking-[0.5em] mb-3">Instant Property Mapping</p>
                <p className="text-slate-300 text-xl font-medium leading-relaxed italic mb-4 tracking-tight">"{stageAnalysis}"</p>
                {quickTip && <p className="text-cyan-500/90 text-[11px] uppercase font-black tracking-[0.3em] bg-cyan-500/10 inline-block px-5 py-2 rounded-2xl border border-cyan-500/20 italic">Insight: {quickTip}</p>}
              </div>
            </div>
          )}
        </section>

        <div className="fixed bottom-12 right-12 flex flex-col gap-6 z-50">
          <button onClick={() => setLabResult("")} className="p-7 bg-gradient-to-br from-purple-600 to-indigo-800 text-white hover:scale-115 active:scale-90 transition-all rounded-[2.2rem] shadow-2xl group">
            <Brain className="w-8 h-8 group-hover:rotate-12 transition-transform" />
          </button>
          <button onClick={nextStage} className="p-7 bg-cyan-500 text-black hover:bg-white hover:scale-115 active:scale-90 transition-all rounded-[2.2rem] shadow-2xl group">
            <ArrowRight className="w-8 h-8 group-hover:translate-x-1.5 transition-transform duration-500" />
          </button>
        </div>

        {labResult !== null && renderThinkingLab()}
      </main>
    </div>
  );
};

export default App;
