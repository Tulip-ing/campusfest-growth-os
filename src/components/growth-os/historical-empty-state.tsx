import { useRef } from "react";
import { Database, FileSpreadsheet, ArrowRight, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useGrowthOs } from "@/lib/growth-os/store";

export function HistoricalEmptyState({ sectionName }: { sectionName: string }) {
  const { setMode, historicalImport, stageHistoricalFile, clearStagedFile } = useGrowthOs();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stageHistoricalFile(file.name, file.size);
    toast.info("Workbook staged locally. Database import pipeline is scheduled for the next milestone.");
    e.target.value = "";
  };

  return (
    <div className="mx-auto max-w-2xl py-8">
      <Card className="border-dashed">
        <CardHeader className="space-y-2 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-primary">
            <Database className="h-5 w-5" />
          </div>
          <CardTitle className="text-xl">
            No Historical CampusFest 2025 Data Imported
          </CardTitle>
          <CardDescription className="text-sm leading-relaxed">
            {sectionName} does not display fabricated historical actuals. Connect the PostgreSQL
            database and import the original CampusFest 2025 XLSX workbook in the next milestone to
            populate verified attendance, registration, and spend actuals.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={handleFileChange}
          />

          {historicalImport.selectedFileName ? (
            <div className="flex items-center justify-between gap-3 rounded-md border bg-muted/50 px-3.5 py-2.5 text-sm">
              <div className="flex min-w-0 items-center gap-2.5">
                <FileSpreadsheet className="h-4 w-4 shrink-0 text-primary" />
                <div className="min-w-0">
                  <div className="truncate font-medium">{historicalImport.selectedFileName}</div>
                  <div className="text-xs text-muted-foreground">
                    Staged locally only — not imported to database yet
                  </div>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={clearStagedFile} aria-label="Clear file">
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={() => inputRef.current?.click()}>
              <Upload className="mr-2 h-4 w-4" />
              Select 2025 XLSX Workbook
            </Button>
            <Button onClick={() => setMode("planning_delhi")}>
              Switch to New Delhi Planning
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}