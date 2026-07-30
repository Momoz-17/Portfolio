import { useState, useRef, useEffect } from "react";
import { FaCommentDots, FaTimes, FaPaperPlane, FaRobot } from "react-icons/fa";

// Same backend URL pattern used in Contact.jsx
const API_URL = "https://mohit-portfolio-backend.onrender.com/api/chat";

const WELCOME_MESSAGE = {
  role: "bot",
  text: "Hi! I'm Mohit's portfolio assistant. Ask me anything about his background, skills, projects, or how to get in touch.",
};

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  const sendMessage = async (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMessage = { role: "user", text: trimmed };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });

      const data = await response.json();

      if (response.ok && data.reply) {
        setMessages((prev) => [...prev, { role: "bot", text: data.reply }]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "bot",
            text: data.error || "Something went wrong. Please try again.",
          },
        ]);
      }
    } catch (err) {
      console.error("Chat error:", err);
      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          text: "Couldn't connect to the server. Please try again in a moment.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {/* Chat Panel */}
      {open && (
        <div className="mb-4 w-[90vw] max-w-sm h-[500px] max-h-[70vh] flex flex-col bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-3xl border border-neutral-700 dark:border-gray-200 shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center gap-3 px-5 py-4 bg-gradient-to-r from-blue-700 to-blue-500 text-white">
            <div className="p-2 bg-white/20 rounded-full">
              <FaRobot />
            </div>
            <div>
              <p className="font-bold leading-tight">Ask about Mohit</p>
              <p className="text-xs opacity-80 leading-tight">Usually replies instantly</p>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-neutral-900 dark:bg-white"
          >
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-gradient-to-r from-blue-700 to-blue-500 text-white rounded-br-sm"
                      : "bg-neutral-800 dark:bg-gray-100 text-neutral-100 dark:text-neutral-900 rounded-bl-sm border border-neutral-700 dark:border-gray-200"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="px-4 py-2.5 rounded-2xl rounded-bl-sm bg-neutral-800 dark:bg-gray-100 border border-neutral-700 dark:border-gray-200 flex gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce" />
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={sendMessage}
            className="flex items-center gap-2 px-3 py-3 border-t border-neutral-700 dark:border-gray-200 bg-neutral-900 dark:bg-white"
          >
            <input
              type="text"
              value={input}
              maxLength={500}
              placeholder="Ask about my projects, skills..."
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-xl bg-neutral-800 dark:bg-gray-100 border border-neutral-700 dark:border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none text-sm text-white dark:text-neutral-900 transition-all"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-3 rounded-xl bg-gradient-to-r from-blue-700 to-blue-500 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105 transition-all shadow-lg"
              aria-label="Send message"
            >
              <FaPaperPlane className="text-sm" />
            </button>
          </form>
        </div>
      )}

      {/* Toggle Button */}
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="w-16 h-16 rounded-full bg-gradient-to-r from-blue-700 to-blue-500 text-white flex items-center justify-center shadow-2xl hover:scale-110 active:scale-95 transition-all duration-300"
        aria-label={open ? "Close chat" : "Open chat"}
      >
        {open ? <FaTimes className="text-xl" /> : <FaCommentDots className="text-2xl" />}
      </button>
    </div>
  );
}