
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Terminal, 
  Code, 
  Settings, 
  Play, 
  Copy, 
  Check, 
  Download, 
  Cpu, 
  History, 
  Command,
  Info,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  Key
} from 'lucide-react';
import { GeminiModel, GeneratorConfig, ChatMessage } from './types';
import { geminiService } from './services/geminiService';

const App: React.FC = () => {
  const [config, setConfig] = useState<GeneratorConfig>({
    model: GeminiModel.FLASH,
    systemInstruction: "You are a helpful Python CLI assistant.",
    enableStreaming: true,
    saveHistory: true,
    appName: "gemini-cli",
    includeColors: true,
  });

  // Connection State
  const [isVerified, setIsVerified] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);

  const [copied, setCopied] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [activeTab, setActiveTab] = useState<'code' | 'simulator'>('code');
  
  const terminalEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Check for existing API key selection on mount as per guidelines
  useEffect(() => {
    const checkApiKey = async () => {
      const aistudio = (window as any).aistudio;
      if (aistudio && typeof aistudio.hasSelectedApiKey === 'function') {
        const hasKey = await aistudio.hasSelectedApiKey();
        if (hasKey) {
          handleVerifyConnection();
        }
      }
    };
    checkApiKey();
  }, []);

  useEffect(() => {
    if (isVerified) {
      geminiService.initChat(config.model, config.systemInstruction);
    }
  }, [config.model, config.systemInstruction, isVerified]);

  const handleOpenKeySelector = async () => {
    try {
      const aistudio = (window as any).aistudio;
      if (aistudio && typeof aistudio.openSelectKey === 'function') {
        await aistudio.openSelectKey();
        // Assume success after trigger as per instructions and proceed to verify
        handleVerifyConnection();
      }
    } catch (err) {
      setVerificationError("Failed to open key selector.");
    }
  };

  const handleVerifyConnection = async () => {
    setIsVerifying(true);
    setVerificationError(null);
    try {
      const success = await geminiService.verifyConnection();
      if (success) {
        setIsVerified(true);
      }
    } catch (err: any) {
      console.error(err);
      const errMsg = err.message || String(err);
      if (errMsg.includes("Requested entity was not found")) {
        setVerificationError("Invalid project or key. Please select a valid paid project key.");
        setIsVerified(false);
        // Prompt user to select key again as per instructions
        const aistudio = (window as any).aistudio;
        if (aistudio && typeof aistudio.openSelectKey === 'function') {
          await aistudio.openSelectKey();
        }
      } else {
        setVerificationError("Connection failed. Check your network or API key permissions.");
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCopyCode = () => {
    const code = generatePythonCode(config);
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isTyping || !isVerified) return;

    const userMsg: ChatMessage = { role: 'user', content: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      if (config.enableStreaming) {
        let fullText = "";
        const modelMsgId = Date.now();
        const modelMsg: ChatMessage = { role: 'model', content: "", timestamp: modelMsgId };
        setMessages(prev => [...prev, modelMsg]);

        const stream = geminiService.sendMessageStream(input);
        for await (const chunk of stream) {
          fullText += chunk;
          setMessages(prev => 
            prev.map(m => m.timestamp === modelMsgId ? { ...m, content: fullText } : m)
          );
        }
      } else {
        const response = await geminiService.sendMessage(input);
        const modelMsg: ChatMessage = { role: 'model', content: response, timestamp: Date.now() };
        setMessages(prev => [...prev, modelMsg]);
      }
    } catch (err: any) {
      console.error(err);
      const errMsg = err.message || String(err);
      if (errMsg.includes("Requested entity was not found")) {
        setIsVerified(false);
        setVerificationError("API Key session expired or project not found. Please re-link your key.");
        const aistudio = (window as any).aistudio;
        if (aistudio && typeof aistudio.openSelectKey === 'function') {
          await aistudio.openSelectKey();
        }
      }
      setMessages(prev => [...prev, { role: 'system', content: "Error: Failed to connect to Gemini API.", timestamp: Date.now() }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-200 font-sans">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg">
              <Command className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">PyGemini CLI Architect</h1>
              <p className="text-xs text-slate-400">Professional Python CLI Generator for Gemini AI</p>
            </div>
          </div>
          <div className="flex gap-4 items-center">
            <div className={`hidden sm:flex items-center gap-2 px-3 py-1 rounded-full border ${isVerified ? 'bg-green-500/10 border-green-500/30' : 'bg-slate-800 border-slate-700'}`}>
              <span className={`w-2 h-2 rounded-full ${isVerified ? 'bg-green-500 animate-pulse' : 'bg-slate-500'}`}></span>
              <span className={`text-xs font-medium ${isVerified ? 'text-green-400' : 'text-slate-400'}`}>
                {isVerified ? 'API Verified' : 'API Unverified'}
              </span>
            </div>
            <a 
              href="https://ai.google.dev/gemini-api/docs" 
              target="_blank" 
              rel="noreferrer"
              className="text-slate-400 hover:text-white transition-colors"
            >
              <Info className="w-5 h-5" />
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Sidebar Configuration */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Connection Manager Card */}
          <section className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden ring-1 ring-blue-500/10">
            <div className="px-5 py-4 border-b border-slate-800 bg-blue-600/5 flex items-center gap-2">
              <Key className="w-4 h-4 text-blue-400" />
              <h2 className="font-semibold text-sm">Step 1: Connection</h2>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-[11px] text-slate-400 leading-relaxed uppercase tracking-wider font-semibold">
                Authorization Required
              </p>
              
              <div className="space-y-2">
                <button 
                  onClick={handleOpenKeySelector}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-semibold transition-all shadow-lg shadow-blue-600/20"
                >
                  <ExternalLink className="w-4 h-4" />
                  Link API Key
                </button>
                <button 
                  onClick={handleVerifyConnection}
                  disabled={isVerifying}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 rounded-lg text-xs font-medium border border-slate-700 transition-all"
                >
                  {isVerifying ? <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400" /> : <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />}
                  {isVerifying ? 'Testing...' : 'Test Connection'}
                </button>
              </div>

              {verificationError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg flex gap-2 items-start">
                  <ShieldAlert className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-red-400">{verificationError}</p>
                </div>
              )}

              {isVerified && (
                <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg flex gap-2 items-center">
                  <ShieldCheck className="w-4 h-4 text-green-500 shrink-0" />
                  <p className="text-[11px] text-green-400 font-medium">Verified & Connected</p>
                </div>
              )}
              
              <div className="pt-2">
                <a 
                  href="https://ai.google.dev/gemini-api/docs/billing" 
                  target="_blank" 
                  rel="noreferrer"
                  className="text-[10px] text-blue-400 hover:underline flex items-center gap-1"
                >
                  Learn about billing requirements <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            </div>
          </section>

          <section className={`bg-slate-900 rounded-xl border border-slate-800 overflow-hidden transition-all ${!isVerified ? 'opacity-50 pointer-events-none' : ''}`}>
            <div className="px-5 py-4 border-b border-slate-800 bg-slate-800/30 flex items-center gap-2">
              <Settings className="w-4 h-4 text-blue-400" />
              <h2 className="font-semibold text-sm">Step 2: Configuration</h2>
            </div>
            <div className="p-5 space-y-5">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">App Display Name</label>
                <input 
                  type="text" 
                  value={config.appName}
                  onChange={(e) => setConfig({ ...config, appName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">Model Selection</label>
                <div className="grid grid-cols-2 gap-2">
                  <button 
                    onClick={() => setConfig({ ...config, model: GeminiModel.FLASH })}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-all ${config.model === GeminiModel.FLASH ? 'bg-blue-600/10 border-blue-500 text-blue-400' : 'bg-slate-950 border-slate-700 text-slate-400 hover:border-slate-600'}`}
                  >
                    Gemini Flash
                  </button>
                  <button 
                    onClick={() => setConfig({ ...config, model: GeminiModel.PRO })}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-all ${config.model === GeminiModel.PRO ? 'bg-blue-600/10 border-blue-500 text-blue-400' : 'bg-slate-950 border-slate-700 text-slate-400 hover:border-slate-600'}`}
                  >
                    Gemini Pro
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">System Instruction</label>
                <textarea 
                  rows={4}
                  value={config.systemInstruction}
                  onChange={(e) => setConfig({ ...config, systemInstruction: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all resize-none"
                  placeholder="Define how the AI behaves..."
                />
              </div>

              <div className="space-y-4 pt-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-slate-400" />
                    <span className="text-sm text-slate-300">Context History</span>
                  </div>
                  <button 
                    onClick={() => setConfig({ ...config, saveHistory: !config.saveHistory })}
                    className={`w-10 h-5 rounded-full relative transition-colors ${config.saveHistory ? 'bg-blue-600' : 'bg-slate-700'}`}
                  >
                    <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${config.saveHistory ? 'right-1' : 'left-1'}`} />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Play className="w-4 h-4 text-slate-400" />
                    <span className="text-sm text-slate-300">Real-time Streaming</span>
                  </div>
                  <button 
                    onClick={() => setConfig({ ...config, enableStreaming: !config.enableStreaming })}
                    className={`w-10 h-5 rounded-full relative transition-colors ${config.enableStreaming ? 'bg-blue-600' : 'bg-slate-700'}`}
                  >
                    <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${config.enableStreaming ? 'right-1' : 'left-1'}`} />
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Main Content Area */}
        <div className="lg:col-span-8 flex flex-col min-h-[600px] gap-6">
          
          {/* Tabs */}
          <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 self-start">
            <button 
              onClick={() => setActiveTab('code')}
              className={`flex items-center gap-2 px-6 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'code' ? 'bg-slate-800 text-white shadow-lg shadow-black/20' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <Code className="w-4 h-4" />
              Python Code
            </button>
            <button 
              onClick={() => setActiveTab('simulator')}
              className={`flex items-center gap-2 px-6 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'simulator' ? 'bg-slate-800 text-white shadow-lg shadow-black/20' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <Terminal className="w-4 h-4" />
              Live Simulator
            </button>
          </div>

          {/* View Container */}
          <div className="flex-1 bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden flex flex-col shadow-2xl relative">
            
            {/* Lock Overlay */}
            {!isVerified && (
              <div className="absolute inset-0 z-10 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center text-center p-8">
                <div className="bg-slate-900 p-8 rounded-2xl border border-slate-800 shadow-2xl max-w-sm">
                  <ShieldAlert className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                  <h3 className="text-lg font-bold text-white mb-2">Architect Locked</h3>
                  <p className="text-sm text-slate-400 mb-6 leading-relaxed">
                    Verify your Gemini API connection to unlock the interactive simulator and generate deployment-ready Python source code.
                  </p>
                  <button 
                    onClick={handleOpenKeySelector}
                    className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-semibold transition-all flex items-center gap-2 mx-auto shadow-xl shadow-blue-600/30"
                  >
                    <Key className="w-4 h-4" />
                    Unlock with API Key
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'code' ? (
              <>
                <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-800/20">
                  <div className="flex items-center gap-3">
                    <div className="flex gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-red-500/50"></div>
                      <div className="w-3 h-3 rounded-full bg-yellow-500/50"></div>
                      <div className="w-3 h-3 rounded-full bg-green-500/50"></div>
                    </div>
                    <span className="text-xs font-mono text-slate-500 ml-2">app.py</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={handleCopyCode}
                      className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-medium transition-colors"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied!' : 'Copy Code'}
                    </button>
                  </div>
                </div>
                <div className="flex-1 p-0 overflow-auto bg-slate-950 font-mono text-[13px] leading-relaxed relative">
                  <pre className="p-6 text-blue-300">
                    {generatePythonCode(config)}
                  </pre>
                </div>
              </>
            ) : (
              <>
                {/* Terminal Header */}
                <div className="px-6 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-800/40">
                  <div className="flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-green-400" />
                    <span className="text-xs font-mono font-medium text-slate-300 uppercase tracking-widest">{config.appName} session</span>
                  </div>
                  <button 
                    onClick={() => setMessages([])}
                    className="text-[10px] text-slate-500 hover:text-slate-300 uppercase font-bold tracking-tighter"
                  >
                    Reset Terminal
                  </button>
                </div>

                {/* Messages Area */}
                <div className="flex-1 p-6 overflow-y-auto space-y-4 font-mono text-sm">
                  {messages.length === 0 && (
                    <div className="text-slate-600 flex flex-col items-center justify-center h-full gap-4 text-center">
                      <Terminal className="w-12 h-12 opacity-10" />
                      <div>
                        <p>Terminal session initiated.</p>
                        <p className="text-xs mt-1">Interact with your CLI application prototype below.</p>
                      </div>
                    </div>
                  )}
                  {messages.map((msg, idx) => (
                    <div key={idx} className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold ${msg.role === 'user' ? 'text-blue-400' : msg.role === 'model' ? 'text-green-400' : 'text-red-400'}`}>
                          {msg.role === 'user' ? 'λ USER' : msg.role === 'model' ? 'Δ GEMINI' : '(!) ERROR'}
                        </span>
                        <span className="text-[10px] text-slate-600">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div className={`pl-4 border-l-2 ${msg.role === 'user' ? 'border-blue-500/20' : 'border-green-500/20'} text-slate-300 whitespace-pre-wrap leading-relaxed`}>
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  {isTyping && !config.enableStreaming && (
                    <div className="flex items-center gap-2 text-slate-500 italic text-xs">
                      <span className="animate-pulse">Gemini is thinking...</span>
                    </div>
                  )}
                  <div ref={terminalEndRef} />
                </div>

                {/* Input Area */}
                <div className="p-4 bg-slate-900 border-t border-slate-800">
                  <form onSubmit={handleSendMessage} className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-mono text-sm">❯</span>
                    <input 
                      type="text"
                      autoFocus
                      disabled={!isVerified}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={isVerified ? "Send a command to the prototype..." : "Verification required..."}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-green-500/30 text-green-50 disabled:opacity-50 transition-all"
                    />
                  </form>
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-8 border-t border-slate-800 mt-12 bg-slate-900/30">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-[11px] text-slate-500 uppercase tracking-widest font-semibold">© 2024 PyGemini CLI Architect • Gemini Developer Ecosystem</p>
          <div className="flex gap-8">
            <a href="#docs" className="text-xs text-slate-400 hover:text-white transition-colors">Docs</a>
            <a href="#sdk" className="text-xs text-slate-400 hover:text-white transition-colors">SDK</a>
            <a href="#privacy" className="text-xs text-slate-400 hover:text-white transition-colors">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

// Helper function to generate the Python code string
const generatePythonCode = (config: GeneratorConfig): string => {
  const modelStr = config.model;
  const sysInst = config.systemInstruction.replace(/"/g, '\\"').replace(/\n/g, '\\n');
  
  return `import os
import sys
import google.generativeai as genai
from colorama import init, Fore, Style

# Initialize colorama for cross-platform colored output
init(autoreset=True)

def setup_gemini():
    """Setup and configure the Gemini API client."""
    # Recommendation: Store API key in environment variables
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        print(f"{Fore.RED}[Error]{Style.RESET_ALL} GOOGLE_API_KEY environment variable not set.")
        print("Please set it: export GOOGLE_API_KEY='your-key-here'")
        sys.exit(1)
    
    genai.configure(api_key=api_key)
    
    # Model configuration
    model = genai.GenerativeModel(
        model_name="${modelStr}",
        system_instruction="${sysInst}"
    )
    return model

def chat_loop():
    """Main interactive chat loop."""
    model = setup_gemini()
    ${config.saveHistory ? 'chat = model.start_chat(history=[])' : 'chat = model.start_chat()'}
    
    print(f"{Fore.CYAN}--- ${config.appName.toUpperCase()} ---{Style.RESET_ALL}")
    print(f"{Fore.YELLOW}System: Connected to ${modelStr}{Style.RESET_ALL}")
    print("Type 'exit' or 'quit' to end the session.\\n")

    while True:
        try:
            user_input = input(f"{Fore.GREEN}❯ {Style.RESET_ALL}")
            
            if user_input.lower() in ['exit', 'quit']:
                print(f"\\n{Fore.YELLOW}Goodbye!{Style.RESET_ALL}")
                break

            if not user_input.strip():
                continue

            ${config.enableStreaming ? `
            # Streaming response
            print(f"{Fore.BLUE}Gemini:{Style.RESET_ALL} ", end="", flush=True)
            response = chat.send_message(user_input, stream=True)
            for chunk in response:
                print(chunk.text, end="", flush=True)
            print("\\n")
            ` : `
            # Blocking response
            print(f"{Fore.BLUE}Gemini:{Style.RESET_ALL} Thinking...", end="\\r")
            response = chat.send_message(user_input)
            print(f"{Fore.BLUE}Gemini:{Style.RESET_ALL} {response.text}\\n")
            `}
            
        except KeyboardInterrupt:
            print(f"\\n\\n{Fore.YELLOW}Session ended by user.{Style.RESET_ALL}")
            break
        except Exception as e:
            print(f"\\n{Fore.RED}[API Error]:{Style.RESET_ALL} {str(e)}")

if __name__ == "__main__":
    chat_loop()
`;
};

export default App;
