"use client";

import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { useDatabase } from "@/components/providers/database-provider";
import { calculateFinancialKpis, buildChartSeries } from "@/lib/analytics.js";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { Bar, Line, Pie } from "react-chartjs-2";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import { format } from "date-fns";
import { clsx } from "clsx";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
);

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export default function DashboardPage() {
  const { data } = useDatabase();

  const metrics = calculateFinancialKpis({
    journalEntries: data.journalEntries,
    invoices: data.invoices,
    inventoryItems: data.inventoryItems,
  });

  const charts = buildChartSeries({
    journalEntries: data.journalEntries,
    invoices: data.invoices,
  });

  const journalColumns = [
    {
      key: "date",
      header: "Date",
      render: (value) => (value ? format(new Date(value), "dd MMM yyyy") : "—"),
    },
    {
      key: "reference",
      header: "Reference",
    },
    {
      key: "narration",
      header: "Narration",
    },
    {
      key: "lines",
      header: "Total Debit",
      render: (_, row) =>
        currencyFormatter.format(
          row.lines.reduce((acc, line) => acc + Number(line.debit || 0), 0),
        ),
    },
    {
      key: "lines",
      header: "Total Credit",
      render: (_, row) =>
        currencyFormatter.format(
          row.lines.reduce((acc, line) => acc + Number(line.credit || 0), 0),
        ),
    },
  ];

  const invoiceLeaderboard = Object.values(
    data.invoices.reduce((acc, invoice) => {
      const key = invoice.partyId ?? invoice.partyName ?? "unknown";
      if (!acc[key]) {
        acc[key] = {
          id: key,
          party: invoice.partyName ?? "Walk-in Customer",
          total: 0,
        };
      }
      acc[key].total += invoice.summary?.grandTotal ?? 0;
      return acc;
    }, {}),
  )
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  const expenseBreakdown = Object.values(
    data.journalEntries.reduce((acc, entry) => {
      entry.lines.forEach((line) => {
        if (Number(line.debit || 0) > 0 && line.accountId !== "cash") {
          if (!acc[line.accountName]) {
            acc[line.accountName] = { account: line.accountName, total: 0 };
          }
          acc[line.accountName].total += Number(line.debit || 0);
        }
      });
      return acc;
    }, {}),
  );

  return (
    <AppShell>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.6em] text-emerald-400">
            Executive Dashboard
          </p>
          <h2 className="mt-2 text-3xl font-semibold text-white sm:text-4xl">
            Real-time Financial Intelligence
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Track liquidity, profitability, operational efficiency, and compliance from
            a single mission control that mirrors Tally Prime’s analytical depth.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild variant="outline">
            <Link href="/reports" className="gap-2">
              View Reports
              <ArrowUpRightIcon className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild>
            <Link href="/invoicing" className="gap-2">
              Create Invoice
              <ArrowUpRightIcon className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </header>

      <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Revenue",
            value: metrics.totalRevenue,
            trend: "Positive cash inflow",
            theme: "from-emerald-500 to-emerald-300",
          },
          {
            label: "Operating Expenses",
            value: metrics.totalExpenses,
            trend: "Controlled spending",
            theme: "from-sky-500 to-sky-300",
          },
          {
            label: "Gross Profit",
            value: metrics.grossProfit,
            trend:
              metrics.grossProfit >= 0 ? "Healthy margin" : "Needs attention",
            theme: metrics.grossProfit >= 0 ? "from-teal-500 to-teal-300" : "from-rose-500 to-rose-300",
          },
          {
            label: "Cash & Bank",
            value: metrics.cashBalance,
            trend: "Instant liquidity",
            theme: "from-indigo-500 to-indigo-300",
          },
        ].map((metric) => (
          <Card
            key={metric.label}
            className={clsx(
              "relative overflow-hidden border-none bg-slate-900/60",
              "shadow-[inset_0_0_0_1px_rgba(148,163,184,0.15)]",
            )}
          >
            <div
              className={clsx(
                "absolute inset-x-0 top-0 h-1",
                `bg-gradient-to-r ${metric.theme}`,
              )}
            />
            <CardHeader title={metric.label} subtitle={metric.trend} />
            <CardContent>
              <p className="text-3xl font-semibold tracking-tight text-white">
                {currencyFormatter.format(metric.value || 0)}
              </p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Revenue vs Expenses"
            subtitle="Trendline derived from journal postings and invoicing data"
            action={
              <span className="text-xs text-emerald-300">
                Last {charts.labels.length || 1} months
              </span>
            }
          />
          <CardContent className="h-80">
            <Line
              data={{
                labels: charts.labels,
                datasets: [
                  {
                    label: "Revenue",
                    data: charts.revenueSeries,
                    borderColor: "#34d399",
                    backgroundColor: "rgba(52, 211, 153, 0.3)",
                    tension: 0.35,
                    fill: true,
                  },
                  {
                    label: "Expenses",
                    data: charts.expenseSeries,
                    borderColor: "#38bdf8",
                    backgroundColor: "rgba(56, 189, 248, 0.3)",
                    tension: 0.35,
                    fill: true,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { labels: { color: "#cbd5f5" } },
                },
                scales: {
                  x: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148, 163, 184, 0.1)" } },
                  y: {
                    ticks: { color: "#94a3b8", callback: (value) => currencyFormatter.format(value) },
                    grid: { color: "rgba(148, 163, 184, 0.1)" },
                  },
                },
              }}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader
            title="Expense Composition"
            subtitle="Sorted by ledger impact"
          />
          <CardContent className="flex h-80 flex-col justify-between">
            <Pie
              data={{
                labels: expenseBreakdown.map((item) => item.account),
                datasets: [
                  {
                    label: "Expenses",
                    data: expenseBreakdown.map((item) => item.total),
                    backgroundColor: [
                      "rgba(6, 182, 212, 0.7)",
                      "rgba(96, 165, 250, 0.7)",
                      "rgba(244, 114, 182, 0.7)",
                      "rgba(52, 211, 153, 0.7)",
                      "rgba(250, 204, 21, 0.7)",
                    ],
                    borderColor: "rgba(15, 23, 42, 0.6)",
                    borderWidth: 1,
                  },
                ],
              }}
              options={{
                plugins: {
                  legend: { labels: { color: "#94a3b8" } },
                },
              }}
            />
            <div className="mt-4 space-y-2 text-xs text-slate-400">
              {expenseBreakdown.slice(0, 3).map((item) => (
                <div
                  key={item.account}
                  className="flex items-center justify-between rounded-xl bg-slate-900/70 px-3 py-2"
                >
                  <span>{item.account}</span>
                  <span className="text-slate-200">
                    {currencyFormatter.format(item.total)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent Journal Activity"
            subtitle="Sorted chronologically. Click through from the Journal module for more."
            action={
              <Button asChild variant="ghost" className="gap-2 text-xs">
                <Link href="/journal">
                  Manage Journal
                  <ArrowUpRightIcon className="h-4 w-4" />
                </Link>
              </Button>
            }
          />
          <CardContent>
            <DataTable
              columns={journalColumns}
              data={data.journalEntries
                .slice()
                .sort((a, b) => new Date(b.date) - new Date(a.date))
                .slice(0, 6)}
              emptyState="No journal entries captured yet."
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader
            title="Top Performing Parties"
            subtitle="Ranked by invoice value"
          />
          <CardContent className="space-y-3">
            {invoiceLeaderboard.length === 0 ? (
              <p className="text-sm text-slate-400">
                Generate invoices to populate party performance insights.
              </p>
            ) : (
              invoiceLeaderboard.map((party, index) => (
                <div
                  key={party.id}
                  className="flex items-center justify-between rounded-2xl border border-slate-800/60 bg-slate-900/60 px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">
                      #{index + 1} {party.party}
                    </p>
                    <p className="text-xs text-slate-400">Collections Strength</p>
                  </div>
                  <p className="text-sm font-semibold text-emerald-300">
                    {currencyFormatter.format(party.total)}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>
    </AppShell>
  );
}
