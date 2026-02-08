
export enum DiscoveryStage {
  DESIGN_GOAL = 'DESIGN_GOAL',
  DATA_CURATION = 'DATA_CURATION',
  REPRESENTATION = 'REPRESENTATION',
  ORACLES = 'ORACLES',
  GENERATION = 'GENERATION',
  FILTERING = 'FILTERING',
  DOCKING = 'DOCKING',
  POSE_EXPLORER = 'POSE_EXPLORER',
  EXPLAINABILITY = 'EXPLAINABILITY',
  RETROSYNTHESIS = 'RETROSYNTHESIS',
  SELECTION = 'SELECTION'
}

export interface Molecule {
  id: string;
  smiles: string;
  name?: string;
  affinity: number; // pKi or pIC50
  admet: {
    solubility: number;
    toxicity: number;
    clearance: number;
    saScore: number;
  };
  novelty: number;
  properties: {
    mw: number;
    logp: number;
    hbd: number;
    hba: number;
    tpsa: number;
  };
  isFiltered: boolean;
  rejectionReason?: string;
  dockingPose?: string; // Image URL or 3D data
  dockingScore?: number;
}

export interface TargetConfig {
  proteinName: string;
  sequence?: string;
  pdbId?: string;
  pocketResidues: string;
  objectives: {
    potency: number;
    selectivity: number;
    novelty: number;
    synthesizability: number;
  };
}

export interface ProteinSearchResult {
  name: string;
  pdbId: string;
  description: string;
  typicalPocket: string;
}

export interface AnalysisResult {
  thought: string;
  recommendations: string[];
}
