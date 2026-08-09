"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { motion, AnimatePresence } from "motion/react";
import { ArrowUp } from "lucide-react";
import { HealthDataResultView } from "./HealthDataResultView";
import { AiSparkle } from "@/components/ui/AiSparkle";
import type { HealthDataResult } from "@/lib/healthDataTool";

export function ChatWindow({ userId }: { userId: string }) {
  const settings = useQuery(api.settings.get, { userId });
  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });
  const [input, setInput] = useState("");
  const busy = status === "submitted" || status === "streaming";

  if (!settings?.aiInsightsEnabled) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || busy) return;
    sendMessage({ text: input.trim() });
    setInput("");
  }

  return (
    <div className="panel flex flex-col gap-4 rounded-lg p-5">
      <div className="flex items-center gap-2">
        <AiSparkle size={14} />
        <p className="text-sm font-medium text-[var(--ink)]">Ask Pulse</p>
      </div>

      {messages.length === 0 && (
        <p className="text-sm text-[var(--muted)]">
          Ask about your trends, a specific night&apos;s sleep, or how today compares — it can pull your real data.
        </p>
      )}

      <div className="flex flex-col gap-4">
        <AnimatePresence initial={false}>
          {messages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={message.role === "user" ? "self-end" : "self-start"}
              style={{ maxWidth: "92%" }}
            >
              {message.role === "user" ? (
                <div className="panel-raised rounded-2xl rounded-br-sm px-3.5 py-2 text-sm text-[var(--ink)]">
                  {message.parts.map((part, i) =>
                    part.type === "text" ? <span key={i}>{part.text}</span> : null
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {message.parts.map((part, i) => {
                    if (part.type === "text") {
                      return (
                        <p key={i} className="text-sm whitespace-pre-wrap text-[var(--ink)]">
                          {part.text}
                        </p>
                      );
                    }
                    if (part.type === "tool-getHealthData") {
                      if (part.state === "input-streaming" || part.state === "input-available") {
                        return (
                          <p key={i} className="text-xs text-[var(--muted-dim)]">
                            Pulling your data…
                          </p>
                        );
                      }
                      if (part.state === "output-available") {
                        return <HealthDataResultView key={i} result={part.output as HealthDataResult} />;
                      }
                      if (part.state === "output-error") {
                        return (
                          <p key={i} className="text-xs text-[var(--coral)]">
                            Couldn&apos;t fetch that data.
                          </p>
                        );
                      }
                    }
                    return null;
                  })}
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {busy && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-[var(--muted-dim)]">
            Thinking…
          </motion.p>
        )}
        {error && <p className="text-xs text-[var(--coral)]">{error.message}</p>}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="How's my sleep been this week?"
          className="panel-raised flex-1 rounded-full px-4 py-2.5 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted-dim)] focus:border-[var(--sage)]"
        />
        <motion.button
          type="submit"
          disabled={!input.trim() || busy}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--sage)] text-[var(--panel)] disabled:opacity-40"
          aria-label="Send"
        >
          <ArrowUp size={16} strokeWidth={2.5} />
        </motion.button>
      </form>
    </div>
  );
}
