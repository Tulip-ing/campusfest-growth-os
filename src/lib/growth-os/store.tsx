import { createContext, useEffect, useContext, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { changeTaskStatus, createTask, readPlanningWorkspace, removeTask, restoreCampaigns, saveCampaign } from "./planning-api";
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
  planningStatus: string | null;
  refreshPlanning: () => void;
  campaigns: CampaignPlan[];
  updateCampaign: (updated: CampaignPlan) => Promise<boolean>;
  resetCampaigns: () => Promise<boolean>;
  tasks: GrowthTask[];
  addTask: (task: Omit<GrowthTask, "id">) => Promise<boolean>;
  updateTaskStatus: (id: string, status: TaskStatus) => Promise<boolean>;
  deleteTask: (id: string) => Promise<boolean>;
  historicalImport: HistoricalImportState;
  stageHistoricalFile: (fileName: string, fileSizeBytes: number) => void;
  clearStagedFile: () => void;
}

const GrowthOsContext = createContext<GrowthOsContextValue | null>(null);

export function GrowthOsProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<WorkspaceMode>("planning_delhi");
  const [campaigns, setCampaigns] = useState<CampaignPlan[]>([]);
  const [tasks, setTasks] = useState<GrowthTask[]>([]);
  const [historicalImport, setHistoricalImport] = useState<HistoricalImportState>({
    imported: false,
    selectedFileName: null,
    selectedFileSizeBytes: null,
  });

  const [planningStatus, setPlanningStatus] = useState<string | null>("Loading planning workspace…");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    readPlanningWorkspace().then(
      ({ campaigns, tasks }) => {
        if (!active) return;
        setCampaigns(campaigns);
        setTasks(tasks);
        setPlanningStatus(null);
      },
      (error: unknown) => {
        if (active) setPlanningStatus(error instanceof Error ? error.message : "Planning data is unavailable.");
      },
    );
    return () => { active = false; };
  }, [revision]);

  async function mutate(action: () => Promise<unknown>, label: string) {
    try {
      await action();
      setRevision((n) => n + 1);
      toast.success(label);
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The change could not be saved.");
      return false;
    }
  }

  const updateCampaign = (updated: CampaignPlan) => mutate(() => saveCampaign(updated), "Campaign saved.");
  const resetCampaigns = () => mutate(restoreCampaigns, "Baseline campaign assumptions restored.");
  const addTask = (task: Omit<GrowthTask, "id">) => mutate(() => createTask(task), "Task saved.");
  const updateTaskStatus = (id: string, status: TaskStatus) => mutate(() => changeTaskStatus(id, status), "Task status saved.");
  const deleteTask = (id: string) => mutate(() => removeTask(id), "Task removed.");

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
        planningStatus,
        refreshPlanning: () => setRevision((n) => n + 1),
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
