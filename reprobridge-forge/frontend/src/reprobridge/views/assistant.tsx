"use client";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Rovo Assistant view ("ReproBridge Engineer").
// Read-only chat grounded on live workspace data. It never mutates
// anything and refuses questions outside the ReproBridge domain.
// ═══════════════════════════════════════════════════════════════

import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { format } from "date-fns";
import { Bot, Loader2, SendHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { api, ApiError } from "@/lib/reprobridge/client/api-client";
import type { AssistantMessageDTO } from "@/lib/reprobridge/types";
import { cn } from "@/lib/utils";

import { SkeletonList, StatePanel } from "../state-panel";
import { PageHeader } from "../widgets";
import type { ViewProps } from "../use-hash-route";

type LoadState = "loading" | "ready" | "error";

const CAPABILITIES = [
  "Case status",
  "Case summaries",
  "Similar bugs",
  "Kit status",
  "Engineering handoff status",
  "Resolution status",
] as const;

const SUGGESTIONS = [
  "What cases are still open?",
  "Which cases are awaiting verification?",
  "Show engineering handoff status",
  "Summarize case SUP-1042",
] as const;

function timestampLabel(iso: string, pattern: string): string {
  const ts = new Date(iso);
  return Number.isNaN(ts.getTime()) ? "" : format(ts, pattern);
}

function MessageBubble({ message }: { message: AssistantMessageDTO }) {
  const isUser = message.role === "user";
  const tsLabel = timestampLabel(message.createdAt, "MMM d, HH:mm");
  return (
    <div className={cn("flex flex-col gap-1", isUser ? "items-end" : "items-start")}>
      <div
        className={cn(
          "whitespace-pre-wrap rounded-lg border px-3 py-2 text-sm leading-relaxed",
          isUser
            ? "max-w-[80%] self-end border-primary/30 bg-primary/15"
            : "max-w-[85%] self-start border-border bg-card"
        )}
      >
        {!isUser ? (
          <span className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Bot className="h-3.5 w-3.5" aria-hidden />
            ReproBridge Engineer
          </span>
        ) : null}
        {message.content}
      </div>
      {tsLabel ? <span className="text-[11px] text-muted-foreground">{tsLabel}</span> : null}
    </div>
  );
}

export function AssistantView({ navigate }: ViewProps) {
  const [messages, setMessages] = useState<AssistantMessageDTO[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState("");
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [clearPending, setClearPending] = useState(false);
  // INTEGRATION failures keep the user message on screen and offer a Retry.
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [lastSent, setLastSent] = useState<string | null>(null);
  const [optimisticId, setOptimisticId] = useState<string | null>(null);

  const pendingRef = useRef(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  // ── Load history on mount ───────────────────────────────────────
  const loadHistory = useCallback(async () => {
    setLoadState("loading");
    setLoadError("");
    try {
      const res = await api<{ messages: AssistantMessageDTO[] }>("/api/assistant");
      setMessages(res.messages);
      setLoadState("ready");
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : "Unexpected error while loading the conversation.");
      setLoadState("error");
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  // ── Send / retry plumbing ───────────────────────────────────────
  const deliver = useCallback(async (text: string, oid: string) => {
    pendingRef.current = true;
    setPending(true);
    setInlineError(null);
    try {
      const res = await api<{ user: AssistantMessageDTO; reply: AssistantMessageDTO }>("/api/assistant", {
        json: { message: text },
      });
      setMessages((prev) => [...prev.filter((m) => m.id !== oid), res.user, res.reply]);
      setOptimisticId(null);
      setLastSent(null);
    } catch (err) {
      if (err instanceof ApiError && err.code === "INTEGRATION") {
        // Keep the user message rendered; offer an inline bounded retry.
        setInlineError(err.message || "The assistant could not reach the workspace right now.");
        setLastSent(text);
      } else {
        // Other codes: drop the optimistic bubble and restore the draft.
        setMessages((prev) => prev.filter((m) => m.id !== oid));
        setOptimisticId(null);
        setInput(text);
        toast.error(err instanceof ApiError ? err.message : "The assistant request failed.");
      }
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }, []);

  const sendMessage = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text || pendingRef.current) return;
      // An earlier unresolved (integration-failed) bubble stays rendered as
      // history; the retry affordance moves to the newest message only.
      setInlineError(null);
      setLastSent(null);
      setInput("");
      const oid = `pending-${Date.now()}`;
      setOptimisticId(oid);
      setMessages((prev) => [
        ...prev,
        { id: oid, role: "user", content: text, createdAt: new Date().toISOString() },
      ]);
      void deliver(text, oid);
    },
    [deliver]
  );

  const retryLast = useCallback(() => {
    if (pendingRef.current) return;
    const text = lastSent;
    const oid = optimisticId;
    if (!text || !oid) return;
    void deliver(text, oid);
  }, [deliver, lastSent, optimisticId]);

  // ── Clear conversation ──────────────────────────────────────────
  const clearConversation = useCallback(async () => {
    setClearPending(true);
    try {
      await api<{ ok: boolean }>("/api/assistant", { method: "DELETE" });
      setMessages([]);
      setOptimisticId(null);
      setLastSent(null);
      setInlineError(null);
      setInput("");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not clear the conversation.");
    } finally {
      setClearPending(false);
    }
  }, []);

  // ── Auto-scroll to the latest message ───────────────────────────
  useEffect(() => {
    const end = endRef.current;
    if (!end) return;
    const viewport = end.closest<HTMLElement>('[data-slot="scroll-area-viewport"]');
    viewport?.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" });
  }, [messages, pending, inlineError]);

  // ── Auto-grow textarea (1-row base) ─────────────────────────────
  const resizeInput = useCallback(() => {
    const ta = inputRef.current;
    if (!ta) return;
    ta.style.height = "0px";
    ta.style.height = `${Math.min(ta.scrollHeight, 160)}px`;
  }, []);

  useEffect(() => {
    resizeInput();
  }, [input, resizeInput]);

  const canSend = loadState === "ready" && !pending && input.trim().length > 0;

  const onKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rovo Assistant"
        description="ReproBridge Engineer answers only from live workspace data. Read-only by design — it never mutates anything."
        actions={
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="min-h-[44px]"
                disabled={pending || clearPending || loadState !== "ready"}
              >
                {clearPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <Trash2 className="h-4 w-4" aria-hidden />
                )}
                Clear conversation
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Clear conversation?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently deletes the conversation history for this thread. The empty state returns on
                  reload — past questions and replies cannot be recovered.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={clearPending}>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => void clearConversation()} disabled={clearPending}>
                  {clearPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                  Clear conversation
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        }
      />

      <Card className="flex h-[calc(100vh-14rem)] min-h-[26rem] flex-col gap-0 overflow-hidden p-0">
        {loadState === "loading" ? (
          <CardContent className="p-4 md:p-6">
            <SkeletonList rows={4} />
          </CardContent>
        ) : loadState === "error" ? (
          <CardContent className="flex flex-1 items-center justify-center p-4 md:p-6">
            <StatePanel
              state="error"
              title="Could not load the conversation"
              description={loadError}
              action={{ label: "Retry", onClick: () => void loadHistory() }}
            />
          </CardContent>
        ) : messages.length === 0 && !pending && !inlineError ? (
          <ScrollArea className="min-h-0 flex-1">
            <div className="flex min-h-full flex-col items-center justify-center gap-6 p-6">
              <StatePanel
                state="empty"
                title="Ask about your workspace"
                description="Case status · case summaries · similar bugs · kit status · engineering handoff status · resolution status — the assistant answers strictly from live data and refuses anything outside ReproBridge."
              />
              <div className="flex max-w-xl flex-wrap justify-center gap-2">
                {CAPABILITIES.map((capability) => (
                  <Badge key={capability} variant="secondary" className="px-2.5 py-1 text-xs font-normal">
                    {capability}
                  </Badge>
                ))}
              </div>
              <div className="flex max-w-2xl flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((question) => (
                  <Button
                    key={question}
                    variant="outline"
                    size="sm"
                    className="min-h-[44px]"
                    disabled={pending}
                    onClick={() => sendMessage(question)}
                  >
                    {question}
                  </Button>
                ))}
              </div>
            </div>
          </ScrollArea>
        ) : (
          <ScrollArea className="min-h-0 flex-1">
            <div className="flex flex-col gap-4 p-4 md:p-6">
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {pending ? (
                <div className="flex flex-col items-start gap-1">
                  <div className="flex items-center gap-2 self-start rounded-lg border border-border bg-card px-3 py-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden />
                    Thinking… (grounding on live data)
                  </div>
                </div>
              ) : null}
              {inlineError && !pending ? (
                <StatePanel
                  state="retry"
                  compact
                  title="Assistant unavailable"
                  description={inlineError}
                  className="self-stretch"
                  action={{
                    label: "Retry",
                    onClick: retryLast,
                    variant: "outline",
                    disabled: pending,
                  }}
                />
              ) : null}
              <div ref={endRef} aria-hidden className="h-px" />
            </div>
          </ScrollArea>
        )}

        <Separator />

        <div className="flex shrink-0 flex-col gap-2 p-4 md:p-6">
          <div className="flex items-end gap-3">
            <Textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              rows={1}
              placeholder="Ask about cases, kits, handoffs or resolutions…"
              aria-label="Message the ReproBridge Engineer"
              disabled={loadState !== "ready" || pending}
              className="max-h-40 min-h-[44px] flex-1 resize-none"
            />
            <Button
              type="button"
              size="icon"
              onClick={() => sendMessage(input)}
              disabled={!canSend}
              aria-label="Send message"
              className="h-[44px] w-[44px] shrink-0"
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <SendHorizontal className="h-4 w-4" aria-hidden />}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            The assistant cannot approve kits, create bugs, or change resolutions — use the dedicated modules for
            those actions.
          </p>
        </div>
      </Card>
    </div>
  );
}
