import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Building2 } from "lucide-react";
import { ProgressBar } from "@/components/shared/progress-bar";
import { StatusBadge, PriorityBadge, SeverityBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { Pipeline } from "@/components/dashboard/pipeline";
import { ChartDataTable } from "@/components/dashboard/chart-data-table";

describe("ProgressBar", () => {
  it("exposes the value accessibly and clamps it", () => {
    const { rerender } = render(<ProgressBar value={37.5} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "38");
    expect(screen.getByText("38%")).toBeInTheDocument();
    rerender(<ProgressBar value={140} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
  });
});

describe("badges", () => {
  it("label statuses, priorities and severities in words (never colour alone)", () => {
    render(
      <>
        <StatusBadge status="on_hold" />
        <PriorityBadge priority="urgent" />
        <SeverityBadge severity="critical" />
      </>,
    );
    expect(screen.getByText("On Hold")).toBeInTheDocument();
    expect(screen.getByText("Urgent")).toBeInTheDocument();
    expect(screen.getByText("Critical")).toBeInTheDocument();
  });
});

describe("EmptyState", () => {
  it("renders guidance and an optional action", () => {
    render(<EmptyState icon={Building2} title="No clients yet" description="Add your first brand." action={<button>Add client</button>} />);
    expect(screen.getByText("No clients yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add client" })).toBeInTheDocument();
  });
});

describe("Pipeline", () => {
  it("shows a count per status linking to the filtered client list", () => {
    render(<Pipeline counts={{ new: 2, requirements_pending: 3, setup_in_progress: 1, testing: 0, completed: 4, on_hold: 1 }} />);
    const link = screen.getByRole("link", { name: /Requirements Pending\s*3/ });
    expect(link).toHaveAttribute("href", "/clients?status=requirements_pending");
    expect(screen.getAllByRole("link")).toHaveLength(6);
  });
});

describe("ChartDataTable", () => {
  it("provides a table alternative for charts", () => {
    render(<ChartDataTable caption="Tasks" columns={["Priority", "Pending"]} rows={[["High", 3]]} />);
    expect(screen.getByRole("table", { name: "Tasks" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "3" })).toBeInTheDocument();
  });
});
