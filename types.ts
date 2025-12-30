
export enum GeminiModel {
  FLASH = 'gemini-3-flash-preview',
  PRO = 'gemini-3-pro-preview'
}

export interface GeneratorConfig {
  model: GeminiModel;
  systemInstruction: string;
  enableStreaming: boolean;
  saveHistory: boolean;
  appName: string;
  includeColors: boolean;
}

export interface ChatMessage {
  role: 'user' | 'model' | 'system';
  content: string;
  timestamp: number;
}
