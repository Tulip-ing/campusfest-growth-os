import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Circle, Clock, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGrowthOs } from "@/lib/growth-os/store";
import type { TaskPriority, TaskStatus } from "@/lib/growth-os/types";

export const Route = createFileRoute("/tasks")({
  head: () => ({
    meta: [
      { title: "Task Manager — CampusFest Growth OS" },
      {
        name: "description",
        content: "Local execution task tracker for CampusFest Growth OS (database persistence pending).",
      },
      { property: "og:title", content: "Task Manager — CampusFest Growth OS" },
      {
        property: "og:description",
        content: "Local execution task tracker for CampusFest Growth OS (database persistence pending).",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TasksPage,
});

const NEXT_STATUS: Record<TaskStatus, TaskStatus> = {
  todo: "in_progress",
  in_progress: "done",
  done: "todo",
};

function TasksPage() {
  const { planningStatus, tasks, addTask, updateTaskStatus, deleteTask } = useGrowthOs();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | TaskStatus>("all");
  const [title, setTitle] = useState("");
  const [owner, setOwner] = useState("Growth APM");
  const [dueWeek, setDueWeek] = useState("W2");
  const [priority, setPriority] = useState<TaskPriority>("High");

  if (planningStatus) return <p role="status">{planningStatus}</p>;

  const visibleTasks = filter === "all" ? tasks : tasks.filter((t) => t.status === filter);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      toast.error("Task title is required.");
      return;
    }
    const saved = await addTask({
      title: trimmed,
      owner: owner.trim() || "Unassigned",
      dueWeek,
      priority,
      status: "todo",
    });
    if (!saved) return;
    setTitle("");
    setOpen(false);

  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-gold">
            New Delhi · WORKING
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">Task Manager</h1>
        </div>

        <div className="flex items-center gap-2">
          <Select value={filter} onValueChange={(v) => setFilter(v as "all" | TaskStatus)}>
            <SelectTrigger className="h-9 w-[150px] text-xs" aria-label="Filter tasks">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All ({tasks.length})</SelectItem>
              <SelectItem value="todo">To Do</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="done">Done</SelectItem>
            </SelectContent>
          </Select>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="mr-1.5 h-4 w-4" />
                Add Task
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Execution Task</DialogTitle>
                <DialogDescription>
                  Stored in temporary browser state until PostgreSQL persistence is enabled.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="task-title">Task Title</Label>
                  <Input
                    id="task-title"
                    placeholder="e.g. Confirm W2 group-pass discount codes"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="task-owner">Owner</Label>
                    <Input
                      id="task-owner"
                      value={owner}
                      onChange={(e) => setOwner(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="task-week">Due Week</Label>
                    <Select value={dueWeek} onValueChange={setDueWeek}>
                      <SelectTrigger id="task-week">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8"].map((w) => (
                          <SelectItem key={w} value={w}>
                            {w}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="task-priority">Priority</Label>
                    <Select value={priority} onValueChange={(v) => setPriority(v as TaskPriority)}>
                      <SelectTrigger id="task-priority">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="High">High</SelectItem>
                        <SelectItem value="Medium">Medium</SelectItem>
                        <SelectItem value="Low">Low</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Add Task</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {visibleTasks.length === 0 ? (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="text-base">No Tasks Created Yet</CardTitle>
            <CardDescription>
              Add action items for your 8-week marketing sprint. Tasks added here live in temporary
              client state until database persistence is connected in the next milestone.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" />
              Create First Task
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="divide-y p-0">
            {visibleTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    onClick={() => updateTaskStatus(task.id, NEXT_STATUS[task.status])}
                    aria-label={`Cycle status for ${task.title}`}
                  >
                    {task.status === "done" ? (
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                    ) : task.status === "in_progress" ? (
                      <Clock className="h-4 w-4 text-gold" />
                    ) : (
                      <Circle className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                  <div className="min-w-0">
                    <div
                      className={
                        task.status === "done"
                          ? "truncate text-sm font-medium text-muted-foreground line-through"
                          : "truncate text-sm font-medium"
                      }
                    >
                      {task.title}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {task.owner} Â· Due {task.dueWeek}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant={task.priority === "High" ? "default" : "secondary"}>
                    {task.priority}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => deleteTask(task.id)}
                    aria-label={`Delete ${task.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
