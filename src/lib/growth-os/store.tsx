import { createContext, useContext, useState, type ReactNode } from "react";
import { INITIAL_CAMPAIGNS } from "./constants";
import type {
  CampaignPlan,
  GrowthTask,
  HistoricalImportState,
  TaskStatus,
  WorkspaceMode,
} from "./types";

interface GrowthOsContextValue {
  mode: WorkspaceMode;
  setMode: (mode: WorkspaceMode) => void;
  campaigns: CampaignPlan[];
  updateCampaign: (updated: CampaignPlan) => void;
  resetCampaigns: () => void;
  tasks: GrowthTask[];
  addTask: (task: Omit<GrowthTask, "id">) => void;
  updateTaskStatus: (id: string, status: TaskStatus) => void;
  deleteTask: (id: string) => void;
  historicalImport: HistoricalImportState;
  stageHistoricalFile: (fileName: string, fileSizeBytes: number) => void;
  clearStagedFile: () => void;
}

const GrowthOsContext = createContext<GrowthOsContextValue | null>(null);

export function GrowthOsProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<WorkspaceMode>("planning_delhi");
  const [campaigns, setCampaigns] = useState<CampaignPlan[]>(INITIAL_CAMPAIGNS);
  const [tasks, setTasks] = useState<GrowthTask[]>([]);
  const [historicalImport, setHistoricalImport] = useState<HistoricalImportState>({
    imported: false,
    selectedFileName: null,
    selectedFileSizeBytes: null,
  });

  const updateCampaign = (updated: CampaignPlan) => {
    setCampaigns((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const resetCampaigns = () => {
    setCampaigns(INITIAL_CAMPAIGNS);
  };

  const addTask = (task: Omit<GrowthTask, "id">) => {
    const id = `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setTasks((prev) => [{ ...task, id }, ...prev]);
  };

  const updateTaskStatus = (id: string, status: TaskStatus) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
  };

  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const stageHistoricalFile = (fileName: string, fileSizeBytes: number) => {
    setHistoricalImport({
      imported: false,
      selectedFileName: fileName,
      selectedFileSizeBytes: fileSizeBytes,
    });
  };

  const clearStagedFile = () => {
    setHistoricalImport({
      imported: false,
      selectedFileName: null,
      selectedFileSizeBytes: null,
    });
  };

  return (
    <GrowthOsContext.Provider
      value={{
        mode,
        setMode,
        campaigns,
        updateCampaign,
        resetCampaigns,
        tasks,
        addTask,
        updateTaskStatus,
        deleteTask,
        historicalImport,
        stageHistoricalFile,
        clearStagedFile,
      }}
    >
      {children}
    </GrowthOsContext.Provider>
  );
}

export function useGrowthOs(): GrowthOsContextValue {
  const ctx = useContext(GrowthOsContext);
  if (!ctx) {
    throw new Error("useGrowthOs must be used within GrowthOsProvider");
  }
  return ctx;
}