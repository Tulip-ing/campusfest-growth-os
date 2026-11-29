import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HistoricalEmptyState } from "@/components/growth-os/historical-empty-state";

const { load } = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock("@/lib/growth-os/store", () => ({ useGrowthOs: () => ({ setMode: vi.fn() }) }));
vi.mock("@/lib/growth-os/historical-api", () => ({
  HISTORY_START: "2025-01-15", HISTORY_END: "2025-04-20", readHistoricalSnapshot: load,
}));

const snapshot = (imported: boolean, attendance: number) => ({
  imported,
  summary: {
    external_identified: 3625, campaign_attributed_identified: 3500,
    unique_external_registrants: 2800, verified_external_attendees: attendance,
    historical_spend_inr: 274000, spend_per_verified_attendee_inr: attendance ? 133.66 : null,
  },
  target: { target_version: "Historical revised target", visitors_goal: 2200 },
  daily: [], days: [], campaigns: [],
});

describe("historical dashboard", () => {
  it("shows awaiting import instead of manufactured actuals", async () => {
    load.mockResolvedValueOnce(snapshot(false, 2050));
    render(<HistoricalEmptyState sectionName="Executive Overview" />);
    expect(await screen.findByText("Awaiting verified historical import.")).toBeInTheDocument();
    expect(screen.queryByText("2,050")).not.toBeInTheDocument();
  });

  it("refreshes source metrics as of the selected date", async () => {
    load.mockResolvedValueOnce(snapshot(true, 2050)).mockResolvedValueOnce(snapshot(true, 0));
    render(<HistoricalEmptyState sectionName="Executive Overview" />);
    expect(await screen.findByText("2,050")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("As-of date"), { target: { value: "2025-04-11" } });
    await waitFor(() => expect(load).toHaveBeenLastCalledWith("2025-04-11"));
    expect(await screen.findByText("Unavailable")).toBeInTheDocument();
    expect(screen.queryByText("2,050")).not.toBeInTheDocument();
  });
});
