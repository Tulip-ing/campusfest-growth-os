import { createFileRoute } from "@tanstack/react-router";
import { Copy, Sparkles, Unplug } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
        content: "AI Growth Copilot workspace shell — model integration pending.",
      },
      { property: "og:title", content: "AI Growth Copilot — CampusFest Growth OS" },
      {
        property: "og:description",
        content: "AI Growth Copilot workspace shell — model integration pending.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CopilotPage,
});

function CopilotPage() {
  const copyPrompt = async (prompt: string) => {
    try {
      await navigator.clipboard.writeText(prompt);
      toast.info("Prompt copied. AI model integration is not yet connected.");
    } catch {
      toast.info("AI model integration is not yet connected.");
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-gold">
            Decision Support Shell
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">
            AI Growth Copilot
          </h1>
        </div>
        <Badge variant="outline" className="w-fit border-gold/40 bg-gold-muted text-foreground">
          <Unplug className="mr-1.5 h-3.5 w-3.5" />
          Integration Pending
        </Badge>
      </div>

      <Alert>
        <Sparkles className="h-4 w-4" />
        <AlertTitle className="text-sm font-semibold">
          AI Backend Not Connected Yet
        </AlertTitle>
        <AlertDescription className="text-xs leading-relaxed text-muted-foreground">
          This shell does not simulate or fabricate AI responses. Once the database and AI model
          gateway are connected in a later milestone, the copilot will query live planning
          assumptions, imported 2025 XLSX actuals, and experiment gate logs directly.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Suggested Questions (Preview Only)</CardTitle>
          <CardDescription>
            Example analytical prompts this copilot will answer once connected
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
                onClick={() => copyPrompt(prompt)}
              >
                <Copy className="mr-1.5 h-3.5 w-3.5" />
                Copy Prompt
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Prompt Composer</CardTitle>
          <CardDescription>Disabled until AI integration is enabled</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            disabled
            placeholder="AI Growth Copilot is pending backend integration..."
            className="min-h-[88px] resize-none"
          />
          <div className="flex justify-end">
            <Button disabled>Send (Integration Pending)</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}