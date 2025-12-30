
import { GoogleGenAI, GenerateContentResponse, Chat } from "@google/genai";
import { GeminiModel } from "../types";

export class GeminiService {
  private chat: Chat | null = null;

  // Use process.env.API_KEY directly as required by guidelines
  private getClient() {
    return new GoogleGenAI({ apiKey: process.env.API_KEY as string });
  }

  public async verifyConnection(): Promise<boolean> {
    try {
      // Create new instance right before the call to ensure up-to-date key
      const ai = this.getClient();
      await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: 'Verify connection.',
        config: { 
          maxOutputTokens: 1, 
          thinkingConfig: { thinkingBudget: 0 } 
        }
      });
      return true;
    } catch (error) {
      console.error("Verification failed:", error);
      throw error;
    }
  }

  public initChat(model: GeminiModel, systemInstruction: string) {
    // Create new instance right before creating chat to ensure up-to-date key
    const ai = this.getClient();
    this.chat = ai.chats.create({
      model: model,
      config: {
        systemInstruction: systemInstruction,
      },
    });
  }

  public async sendMessage(message: string): Promise<string> {
    if (!this.chat) {
      this.initChat(GeminiModel.FLASH, "You are a helpful Python CLI assistant.");
    }
    // Note: this.chat was initialized with a fresh GoogleGenAI instance in initChat
    const response: GenerateContentResponse = await this.chat!.sendMessage({ message });
    return response.text || "No response received.";
  }

  public async *sendMessageStream(message: string) {
    if (!this.chat) {
      this.initChat(GeminiModel.FLASH, "You are a helpful Python CLI assistant.");
    }
    const stream = await this.chat!.sendMessageStream({ message });
    for await (const chunk of stream) {
      const c = chunk as GenerateContentResponse;
      // Access .text property directly as per guidelines
      yield c.text;
    }
  }
}

export const geminiService = new GeminiService();
