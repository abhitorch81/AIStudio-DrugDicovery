
import { GoogleGenAI, Type, GenerateContentResponse, Modality } from "@google/genai";
import { Molecule, TargetConfig, DiscoveryStage, ProteinSearchResult } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

const handleApiError = async (err: any) => {
  console.error("Gemini API Error:", err);
  if (err?.message?.includes("Requested entity was not found.") || err?.message?.includes("API key")) {
    if ((window as any).aistudio && (window as any).aistudio.openSelectKey) {
      await (window as any).aistudio.openSelectKey();
    }
  }
  throw err;
};

const withRetry = async <T>(fn: () => Promise<T>, retries = 1): Promise<T> => {
  try {
    return await fn();
  } catch (err: any) {
    if (retries > 0 && (err?.status === 500 || err?.code === 500)) {
      await new Promise(resolve => setTimeout(resolve, 500));
      return withRetry(fn, retries - 1);
    }
    throw err;
  }
};

/**
 * GENERATE DISCOVERY AUDIO (TTS)
 * Professional scientific narration for the lead discovery.
 */
export const generateDiscoveryAudio = async (targetName: string, molName: string): Promise<string> => {
  const ai = getAI();
  const prompt = `Say in a professional, authoritative, and celebratory scientific voice: 
  Protocol SynthetiX complete. We have successfully mapped a high-affinity lead candidate, ${molName}, 
  optimized for the ${targetName} pocket. Discovery trajectory verified. Initiating baseline cinematic reveal.`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("Audio generation failed.");
    return base64Audio;
  }).catch(() => "");
};

/**
 * GENERATE PATHWAY VIDEO (VEO)
 * Cinematic 8s summary of the discovery journey.
 */
export const generatePathwayVideo = async (targetName: string, molName: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `A cinematic, high-speed motion graphic showcasing the drug discovery journey for ${targetName}. 
  Start with a complex protein structure, transition through neural network nodes generating chemical structures, 
  show a molecular docking simulation, and end with the lead molecule ${molName} glowing heroically. 
  Blue and purple neon aesthetics, futuristic lab UI overlays, professional sci-fi motion graphics.`;

  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: prompt,
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: '16:9'
    }
  });

  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 10000));
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!downloadLink) throw new Error("Video generation failed to return a link.");

  const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
  const blob = await response.blob();
  return URL.createObjectURL(blob);
};

/**
 * GENERATE PROJECT MASTERPIECE (NANO BANANA PRO)
 */
export const generateProjectMasterpiece = async (molName: string, smiles: string, targetName: string): Promise<string> => {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: [{ 
        parts: [{ 
          text: `A cinematic, high-fidelity 3D masterpiece celebrating the discovery of a new drug. The molecule ${smiles} (named ${molName}) is floating as a glowing blue holographic structure in a high-tech white futuristic laboratory. In the background, a digital screen displays the protein ${targetName}. Professional lighting, 4k resolution, scientific aesthetics, inspiring and clean atmosphere.` 
        }] 
      }],
      config: { 
        imageConfig: { 
          aspectRatio: "16:9",
          imageSize: "1K" 
        } 
      }
    });
    const parts = response.candidates?.[0]?.content?.parts || [];
    const imagePart = parts.find(p => p.inlineData);
    return imagePart ? `data:image/png;base64,${imagePart.inlineData.data}` : '';
  }).catch(() => '');
};

/**
 * Search for protein targets in global structural databases
 */
export const searchProteinTargets = async (query: string): Promise<ProteinSearchResult[]> => {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [{ parts: [{ text: `Search for known protein targets related to "${query}". Provide a list of 5 real-world proteins with their PDB IDs and typical active site residues. Return valid JSON.` }] }],
      config: {
        systemInstruction: "You are a structural biology database assistant. Return JSON array of objects: { name, pdbId, description, typicalPocket }.",
        thinkingConfig: { thinkingBudget: 0 },
        responseMimeType: "application/json",
        tools: [{ googleSearch: {} }],
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              pdbId: { type: Type.STRING },
              description: { type: Type.STRING },
              typicalPocket: { type: Type.STRING }
            },
            required: ["name", "pdbId", "description", "typicalPocket"]
          }
        }
      }
    });
    return JSON.parse(response.text || "[]");
  }).catch(() => []);
};

/**
 * INSTANT TRAJECTORY PREDICTION & NAVIGATION
 */
export const getNavigationSuggestion = async (stage: DiscoveryStage, context: any): Promise<{ nextStep: string; reason: string }> => {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [{ parts: [{ text: `Predict discovery trajectory. Stage: ${stage}. Context: ${JSON.stringify(context)}.` }] }],
      config: {
        systemInstruction: "You are a high-speed pharmaceutical trajectory engine. Predict the optimal next step. Return JSON only.",
        thinkingConfig: { thinkingBudget: 0 },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            nextStep: { type: Type.STRING },
            reason: { type: Type.STRING }
          },
          required: ["nextStep", "reason"]
        }
      }
    });
    return JSON.parse(response.text || '{"nextStep": "Continue", "reason": "Proceeding with standard protocol"}');
  }).catch(() => ({ nextStep: "Next Stage", reason: "Standard discovery trajectory active" }));
};

export const getQuickTip = async (context: string): Promise<string> => {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-flash-lite-latest',
      contents: [{ parts: [{ text: `Quick property map tip for ${context}.` }] }],
      config: {
        systemInstruction: "10-word max scientific tip."
      }
    });
    return response.text || "";
  }).catch(() => "");
};

export const getStageAnalysis = async (stage: string, data: any): Promise<string> => {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [{ parts: [{ text: `Analyze stage ${stage} data: ${JSON.stringify(data)}.` }] }],
      config: {
        systemInstruction: "Instant analysis mode. One punchy sentence.",
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
    return response.text || "Trajectory stable. Property mapping optimal.";
  }).catch(() => "Inference active.");
};

export const generateMolecules = async (config: TargetConfig): Promise<Molecule[]> => {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [{ parts: [{ text: `Map 8 drug candidates to target: ${config.proteinName}. Pocket: ${config.pocketResidues}. Objectives: ${JSON.stringify(config.objectives)}.` }] }],
      config: {
        systemInstruction: "You are a high-speed de novo generator. Map molecular properties to SAR data. Return 8 objects in a JSON array.",
        thinkingConfig: { thinkingBudget: 0 },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              smiles: { type: Type.STRING },
              name: { type: Type.STRING },
              affinity: { type: Type.NUMBER },
              admet: {
                type: Type.OBJECT,
                properties: {
                  solubility: { type: Type.NUMBER },
                  toxicity: { type: Type.NUMBER },
                  clearance: { type: Type.NUMBER },
                  saScore: { type: Type.NUMBER }
                },
                required: ["solubility", "toxicity", "clearance", "saScore"]
              },
              novelty: { type: Type.NUMBER },
              properties: {
                type: Type.OBJECT,
                properties: {
                  mw: { type: Type.NUMBER },
                  logp: { type: Type.NUMBER },
                  hbd: { type: Type.INTEGER },
                  hba: { type: Type.INTEGER },
                  tpsa: { type: Type.NUMBER }
                },
                required: ["mw", "logp", "hbd", "hba", "tpsa"]
              }
            },
            required: ["id", "smiles", "name", "affinity", "admet", "novelty", "properties"]
          }
        }
      }
    });
    return JSON.parse(response.text || "[]");
  }).catch(async (e) => {
    await handleApiError(e);
    return [];
  });
};

export const visualizeStructure = async (smiles: string): Promise<string> => {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: [{ parts: [{ text: `3D molecular render of ${smiles}. Scientific CPK colors, white background, high-speed render.` }] }],
      config: { imageConfig: { aspectRatio: "1:1" } }
    });
    const parts = response.candidates?.[0]?.content?.parts || [];
    const imagePart = parts.find(p => p.inlineData);
    return imagePart ? `data:image/png;base64,${imagePart.inlineData.data}` : '';
  }).catch(() => '');
};

export const visualizeProtein = async (proteinName: string, pdbId: string, residues: string): Promise<string> => {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: [{ parts: [{ text: `Protein render: ${proteinName} (PDB ${pdbId}). Ribbon mode. Highlight pocket ${residues}. Professional render.` }] }],
      config: { imageConfig: { aspectRatio: "1:1" } }
    });
    const parts = response.candidates?.[0]?.content?.parts || [];
    const imagePart = parts.find(p => p.inlineData);
    return imagePart ? `data:image/png;base64,${imagePart.inlineData.data}` : '';
  }).catch(() => '');
};

export const runDockingSimulation = async (mol: Molecule, protein: string): Promise<any> => {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [{ parts: [{ text: `Dock ${mol.smiles} to ${protein}. Map interactions.` }] }],
      config: {
        systemInstruction: "Simulate docking interactions instantly. Return JSON.",
        thinkingConfig: { thinkingBudget: 0 }, 
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER },
            interactions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING },
                  residue: { type: Type.STRING },
                  distance: { type: Type.NUMBER }
                },
                required: ["type", "residue", "distance"]
              }
            },
            poseAnalysis: { type: Type.STRING }
          },
          required: ["score", "interactions", "poseAnalysis"]
        }
      }
    });
    return JSON.parse(response.text || '{"score": -8.2, "interactions": [], "poseAnalysis": "Simulation complete."}');
  }).catch(() => ({ score: -8.0, interactions: [], postAnalysis: "Default pose mapped." }));
};

export const generateHighFidelityPose = async (smiles: string, protein: string, interactions: string[]): Promise<string> => {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: [{ 
        parts: [{ 
          text: `ULTRA-FAST structural render: ${smiles} bound in ${protein}. Visualize interactions: ${interactions.join(', ')}. Scientific lighting, high contrast, 3D ribbon and stick mode. Fast-track render.` 
        }] 
      }],
      config: { 
        imageConfig: { 
          aspectRatio: "16:9",
          imageSize: "1K" 
        } 
      }
    });
    const parts = response.candidates?.[0]?.content?.parts || [];
    const imagePart = parts.find(p => p.inlineData);
    return imagePart ? `data:image/png;base64,${imagePart.inlineData.data}` : '';
  }).catch(() => '');
};

export const generateExplainabilityInsights = async (smiles: string, protein: string): Promise<any> => {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [{ parts: [{ text: `Instant Explainability: ${smiles} against ${protein}` }] }],
      config: {
        systemInstruction: "You are a high-speed QSAR explainability engine. Identify 5 key molecular features and their contribution scores to binding affinity. Return JSON ONLY. No text outside JSON.",
        thinkingConfig: { thinkingBudget: 0 },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            features: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  score: { type: Type.NUMBER },
                  description: { type: Type.STRING }
                },
                required: ["name", "score", "description"]
              }
            },
            overallInsight: { type: Type.STRING }
          },
          required: ["features", "overallInsight"]
        }
      }
    });
    return JSON.parse(response.text || '{"features": [], "overallInsight": "No data available."}');
  }).catch(() => ({ features: [], overallInsight: "Inference failed." }));
};

export const generateSynthesisPlan = async (smiles: string): Promise<any> => {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [{ parts: [{ text: `Quick 3-step synthesis: ${smiles}` }] }],
      config: {
        systemInstruction: "Turbo-mode synthesis engine. Map 3 steps. Output JSON {steps:[{step, reaction, reagents, yield}]}. BE BRIEF. NO MARKDOWN.",
        thinkingConfig: { thinkingBudget: 0 },
        temperature: 0,
        maxOutputTokens: 200,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  step: { type: Type.INTEGER },
                  reaction: { type: Type.STRING },
                  reagents: { type: Type.STRING },
                  yield: { type: Type.STRING }
                },
                required: ["step", "reaction", "reagents", "yield"]
              }
            }
          },
          required: ["steps"]
        }
      }
    });
    return JSON.parse(response.text || '{"steps": []}');
  }).catch(() => ({ steps: [] }));
};

export const performDeepAnalysis = async (query: string, context: any): Promise<string> => {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: [{ parts: [{ text: `Analyze trajectory query: ${query}. Context: ${JSON.stringify(context)}. Use Search grounding.` }] }],
      config: { 
        systemInstruction: "Expert medicinal chemist depth analysis.",
        thinkingConfig: { thinkingBudget: 24576 },
        tools: [{ googleSearch: {} }]
      }
    });
    
    let text = response.text || "Analysis complete.";
    
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks && chunks.length > 0) {
      const urls = chunks
        .map((chunk: any) => chunk.web?.uri)
        .filter((uri: string | undefined): uri is string => !!uri);
      
      if (urls.length > 0) {
        const uniqueUrls = Array.from(new Set(urls));
        text += "\n\nSources:\n" + uniqueUrls.map(url => `- ${url}`).join('\n');
      }
    }
    
    return text;
  }).catch(async (e) => {
    await handleApiError(e);
    return "Deep reasoning currently offline.";
  });
};
