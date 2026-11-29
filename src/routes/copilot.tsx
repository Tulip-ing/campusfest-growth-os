import { createFileRoute } from "@tanstack/react-router";
import { Copy } from "lucide-react";
import { useState } from "react";
import { invokeCopilot, type ChatTurn, type Reply, type Proposal } from "@/lib/growth-os/copilot-api";
import { useGrowthOs } from "@/lib/growth-os/store";
import type { WorkspaceMode } from "@/lib/growth-os/types";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { SUGGESTED_COPILOT_PROMPTS } from "@/lib/growth-os/constants";

export const Route = createFileRoute("/copilot")({
  head: () => ({
    meta: [
      { title: "AI Growth Copilot — CampusFest Growth OS" },
      {
        name: "description",
        content: "Grounded analysis and approval-based actions for CampusFest.",
      },
      { property: "og:title", content: "AI Growth Copilot — CampusFest Growth OS" },
      {
        property: "og:description",
        content: "Grounded analysis and approval-based actions for CampusFest.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CopilotPage,
});

function CopilotPage() {
  const { mode, refreshPlanning } = useGrowthOs();
  return <CopilotWorkspace key={mode} mode={mode} refreshPlanning={refreshPlanning} />;
}

function CopilotWorkspace({ mode, refreshPlanning }: { mode: WorkspaceMode; refreshPlanning: () => void }) {
  const [prompt, setPrompt] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [reply, setReply] = useState<Reply>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async () => {
    const question = prompt.trim();
    if (!question || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const answer = await invokeCopilot<Reply>({ action: "chat", message: question,
        mode: mode === "historical_2025" ? "historical" : "planning", history: turns });
      setReply(answer);
      setTurns([...turns, { role: "user", text: question }, { role: "model", text: answer.text }].slice(-20) as ChatTurn[]);
      setPrompt("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The Copilot service is unavailable.");
    } finally { setBusy(false); }
  };

  const resolve = async (proposal: Proposal, approve: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await invokeCopilot<{ ok: boolean; status: string; message: string }>({
        action: "resolve", proposal_id: proposal.proposal_id, approve,
      });
      setMessage(result.message);
      if (result.status !== "error") {
        setReply((value) => value && ({ ...value, proposals: value.proposals.filter((item) => item.proposal_id !== proposal.proposal_id) }));
      }
      if (result.status === "approved") refreshPlanning();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The response could not be saved.");
    } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-gold">
            Decision Support
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">
            AI Growth Copilot
          </h1>
        </div>
        <Badge variant="outline" className="w-fit border-gold/40 bg-gold-muted text-foreground">
          {mode === "historical_2025" ? "SOURCE" : "ASSUMPTION / WORKING"}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Suggested Questions</CardTitle>
          <CardDescription>
            Select a question to populate the composer
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {SUGGESTED_COPILOT_PROMPTS.map((prompt) => (
            <div
              key={prompt}
              className="flex flex-col justify-between gap-3 rounded-md border bg-muted/30 p-3.5"
            >
              <p className="text-sm leading-relaxed text-foreground">{prompt}</p>
              <Button
                variant="ghost"
                size="sm"
                className="w-fit px-2 text-xs text-muted-foreground"
                onClick={() => setPrompt(prompt)}
              >
                <Copy className="mr-1.5 h-3.5 w-3.5" />
                Use Prompt
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Prompt Composer</CardTitle>
          <CardDescription>Responses use the selected workspace. Changes require confirmation.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea value={prompt} maxLength={2000} onChange={(event) => setPrompt(event.target.value)} placeholder="Ask about the funnel, scenarios or next actions…" />
          <div className="flex justify-end"><Button disabled={busy || !prompt.trim()} onClick={() => void send()}>{busy ? "Working…" : "Send"}</Button></div>
        </CardContent>
      </Card>
      {message && <p role="status" className="text-sm">{message}</p>}
      {reply && (
        <Card>
          <CardHeader><CardTitle className="text-base">{reply.fallback ? "Service status" : "Copilot response"}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="whitespace-pre-wrap text-sm">{reply.text}</p>
            {reply.limitations?.map((limit) => <p key={limit.topic} className="text-sm">{limit.why} Available instead: {limit.can_say_instead}</p>)}
            {reply.trace.length > 0 && <p className="text-xs text-muted-foreground">Evidence: {reply.trace.filter((item) => item.ok).map((item) => item.tool).join(", ")}</p>}
            {reply.proposals.map((proposal) => <div key={proposal.proposal_id} className="space-y-2 rounded-md border p-3">
              <p>{proposal.summary}</p>
              <div className="flex gap-2">
                <Button disabled={busy} onClick={() => void resolve(proposal, true)}>Confirm</Button>
                <Button disabled={busy} variant="outline" onClick={() => void resolve(proposal, false)}>Reject</Button>
              </div>
            </div>)}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
