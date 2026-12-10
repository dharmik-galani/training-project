"use client";

import React, { useEffect, useState } from "react";
import {
  Bot,
  BookOpen,
  MessageSquarePlus,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { apiFetch } from "@/lib/api";

const SUGGESTED_PROMPTS = [
  "What skills should I improve based on my current progress?",
  "Explain stratified multi-stage sampling and Design Effect.",
  "How do I clean sentinel missing values (-999) in Python Pandas?",
  "What is Statistical Disclosure Control (SDC) for microdata?",
];

export default function AIMentorPage() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const loadHistory = async () => {
    const res = await apiFetch<{ conversations: any[] }>("/api/ai/mentor/history");
    const list = res.conversations || [];
    setConversations(list);
    if (list.length > 0 && activeConvId === null) {
      setActiveConvId(list[0].id);
      setMessages(list[0].messages || []);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const selectConversation = (conv: any) => {
    setActiveConvId(conv.id);
    setMessages(conv.messages || []);
  };

  const startNewChat = () => {
    setActiveConvId(null);
    setMessages([]);
  };

  const sendMessage = async (textOverride?: string) => {
    const msgText = (textOverride ?? input).trim();
    if (!msgText || sending) return;

    setInput("");
    setSending(true);
    const optimisticUser = {
      id: Date.now(),
      role: "user",
      content: msgText,
      is_ai_generated: false,
    };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const res = await apiFetch<any>("/api/ai/mentor", {
        method: "POST",
        body: JSON.stringify({
          conversation_id: activeConvId,
          message: msgText,
        }),
      });
      setActiveConvId(res.conversation_id);
      setMessages((prev) => [...prev, res.assistant_message]);
      const hist = await apiFetch<{ conversations: any[] }>("/api/ai/mentor/history");
      setConversations(hist.conversations || []);
    } finally {
      setSending(false);
    }
  };

  const handleFeedback = async (msgId: number, fb: "up" | "down") => {
    await apiFetch("/api/ai/mentor/feedback", {
      method: "POST",
      body: JSON.stringify({ message_id: msgId, feedback: fb }),
    });
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, feedback: fb } : m))
    );
  };

  return (
    <AppShell>
      <div className="grid lg:grid-cols-12 gap-6 h-[calc(100vh-140px)] min-h-[580px]">
        {/* Left Chat History Sidebar */}
        <div className="lg:col-span-3 algox-card rounded-2xl p-4 flex flex-col gap-3 overflow-hidden">
          <button
            onClick={startNewChat}
            className="w-full py-2.5 px-3 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 inline-flex items-center justify-center gap-2"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>New Mentor Session</span>
          </button>
          <div className="text-[11px] font-bold uppercase text-[var(--text-secondary)] px-1">
            Chat History
          </div>
          <div className="flex-1 overflow-y-auto space-y-1.5">
            {conversations.map((c) => (
              <button
                key={c.id}
                onClick={() => selectConversation(c)}
                className={`w-full text-left p-2.5 rounded-xl text-xs truncate transition ${
                  activeConvId === c.id
                    ? "bg-blue-50 text-blue-700 font-semibold dark:bg-blue-950/60 dark:text-blue-300"
                    : "hover:bg-[var(--bg-subtle)]"
                }`}
              >
                {c.title}
              </button>
            ))}
          </div>
        </div>

        {/* Right Chat Window matching PDF Page 6 Mockup #4 */}
        <div className="lg:col-span-9 algox-card rounded-3xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="p-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-600 to-blue-600 text-white flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-bold text-base">AI Mentor</h1>
                <p className="text-xs text-[var(--text-secondary)]">
                  Your Personal Learning Assistant • RAG-Grounded
                </p>
              </div>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-purple-50 text-purple-700">
              AI-Generated Guidance
            </span>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* Greeting Banner */}
            <div className="rounded-2xl bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/40 dark:to-purple-950/40 border border-blue-100 dark:border-blue-900 p-4 flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <strong>Hello {user?.full_name?.split(" ")[0] || "Officer"}!</strong> I&apos;m your AI Mentor. I can explain statistical methods, help with Python/R/SQL, interpret your skill gaps, and cite approved training materials.
              </div>
            </div>

            {messages.length === 0 && (
              <div className="space-y-2 pt-2">
                <div className="text-xs font-semibold text-[var(--text-secondary)]">
                  Suggested Prompts:
                </div>
                <div className="grid sm:grid-cols-2 gap-2">
                  {SUGGESTED_PROMPTS.map((p) => (
                    <button
                      key={p}
                      onClick={() => sendMessage(p)}
                      className="text-left p-3 rounded-xl border border-[var(--border-subtle)] hover:border-blue-400 text-xs transition"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl p-4 text-xs sm:text-sm space-y-2 ${
                    m.role === "user"
                      ? "bg-blue-600 text-white"
                      : "bg-[var(--bg-subtle)] border border-[var(--border-subtle)]"
                  }`}
                >
                  {m.role === "assistant" && (
                    <div className="flex items-center justify-between text-[11px] font-semibold text-purple-600">
                      <span>ALGOX AI Mentor (AI-Generated)</span>
                    </div>
                  )}

                  <div className="whitespace-pre-wrap leading-relaxed font-normal">
                    {m.content}
                  </div>

                  {m.citations?.length > 0 && (
                    <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1">
                      <div className="text-[11px] font-bold flex items-center gap-1 text-blue-600">
                        <BookOpen className="w-3 h-3" />
                        <span>Grounded Citations:</span>
                      </div>
                      {m.citations.map((cit: any, idx: number) => (
                        <div key={idx} className="text-[11px] text-[var(--text-secondary)]">
                          • <strong>{cit.source}:</strong> {cit.snippet}
                        </div>
                      ))}
                    </div>
                  )}

                  {m.role === "assistant" && (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={() => handleFeedback(m.id, "up")}
                        className={`p-1 rounded-lg border text-xs ${
                          m.feedback === "up"
                            ? "border-emerald-500 text-emerald-600 bg-emerald-50"
                            : "border-transparent text-slate-400 hover:text-slate-600"
                        }`}
                        title="Helpful"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleFeedback(m.id, "down")}
                        className={`p-1 rounded-lg border text-xs ${
                          m.feedback === "down"
                            ? "border-red-500 text-red-600 bg-red-50"
                            : "border-transparent text-slate-400 hover:text-slate-600"
                        }`}
                        title="Needs improvement"
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="text-xs text-[var(--text-secondary)] italic">
                AI Mentor is synthesizing response from your skill profile & RAG sources...
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-4 border-t border-[var(--border-subtle)] flex items-center gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask your AI Mentor about statistics, Python, SQL, or courses..."
              className="flex-1 px-4 py-3 rounded-xl border border-[var(--border-subtle)] bg-transparent text-sm outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="p-3 rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}

