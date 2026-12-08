import { useState } from "react";
import OpenAI from "openai";
import { MessageCircle, X, Send, Sparkles } from "lucide-react";

const openai = new OpenAI({
  apiKey: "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",
  dangerouslyAllowBrowser: true,
});

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: "bot", content: "Hello! How are you feeling today? I am here whenever you want to talk." }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const toggleChat = () => {
    setIsOpen((prev) => !prev);
  };

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMessage = { role: "user", content: trimmed };
    const updatedHistory = [...messages, userMessage];
    setMessages(updatedHistory);
    setInput("");
    setLoading(true);

    try {
      const apiMessages = updatedHistory.map((m) => ({
        role: m.role === "bot" ? "assistant" : "user",
        content: m.content,
      }));
      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: apiMessages,
      });

      const botMessage = {
        role: "bot",
        content: response.choices?.[0]?.message?.content || "I am right here with you. Could you share a little more?",
      };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error("Error fetching response:", error);
      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          content: "I could not connect right now, please try again in a moment or explore our quiet guides inside the palace.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {/* Chat Window */}
      {isOpen && (
        <div className="w-80 sm:w-96 bg-white border-[3px] border-[#131126] shadow-[6px_6px_0_#131126] rounded-2xl overflow-hidden mb-3">
          {/* Header */}
          <div className="bg-[#E2F4EC] border-b-2 border-[#131126] px-4 py-3 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-md bg-[#6847FF] border-2 border-[#131126] flex items-center justify-center text-white">
                <Sparkles size={14} />
              </div>
              <h2 className="font-pixel-title text-[11px] text-[#131126]">VitalEase Companion</h2>
            </div>
            <button
              type="button"
              onClick={toggleChat}
              aria-label="Close chat"
              className="w-7 h-7 rounded-md bg-[#FDD0DC] hover:bg-[#FF85A6] border-2 border-[#131126] flex items-center justify-center text-[#131126] transition"
            >
              <X size={14} />
            </button>
          </div>

          {/* Chat Messages */}
          <div className="h-64 overflow-y-auto bg-[#F4FAF7] p-3.5 space-y-2.5">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[82%] px-3.5 py-2.5 rounded-xl border-2 border-[#131126] shadow-[2px_2px_0_#131126] font-retro-mono text-xs leading-relaxed text-[#131126] ${
                    msg.role === "user" ? "bg-[#D5C7FF]" : "bg-white"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="px-3.5 py-2 rounded-xl bg-[#E2F4EC] border-2 border-[#131126] font-retro-mono text-xs text-[#24213A]">
                  Thinking...
                </div>
              </div>
            )}
          </div>

          {/* Input Field */}
          <form onSubmit={handleSendMessage} className="p-3 bg-white border-t-2 border-[#131126] flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 bg-[#F4FAF7] border-2 border-[#131126] px-3 py-2 rounded-lg font-retro-mono text-xs text-[#131126] placeholder-[#383452]/60 focus:outline-none focus:bg-white"
              placeholder="Ask a question..."
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="bg-[#6847FF] hover:bg-[#5837f0] disabled:opacity-50 text-white px-3 py-2 rounded-lg border-2 border-[#131126] shadow-[2px_2px_0_#131126] transition flex items-center justify-center"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}

      {/* Floating Chat Button */}
      <button
        type="button"
        aria-label={isOpen ? "Close companion chat" : "Open companion chat"}
        className="w-12 h-12 bg-[#6847FF] hover:bg-[#5837f0] text-white rounded-xl border-2 border-[#131126] shadow-[4px_4px_0_#131126] flex items-center justify-center transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#131126]"
        onClick={toggleChat}
      >
        {isOpen ? <X size={20} /> : <MessageCircle size={20} />}
      </button>
    </div>
  );
};

export default Chatbot;
