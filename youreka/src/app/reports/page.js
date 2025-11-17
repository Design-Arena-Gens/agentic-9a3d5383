"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form-controls";
import { DataTable } from "@/components/ui/data-table";
import { useDatabase } from "@/components/providers/database-provider";
import {
  calculateFinancialKpis,
  computeBalanceSheet,
  deriveTrialBalance,
} from "@/lib/analytics.js";
import jsPDF from "jspdf";
import { format } from "date-fns";

function getQuarterStartDate() {
  const date = new Date();
  date.setMonth(date.getMonth() - 3);
  return format(date, "yyyy-MM-dd");
}

function exportCsv(columns, rows, filename) {
  const csvContent = [
    columns.map((column) => column.header).join(","),
    ...rows.map((row) =>
      columns
        .map((column) => {
          const value = column.render ? column.render(row[column.key], row) : row[column.key];
          return `"${String(value ?? "").replace(/"/g, '""')}"`;
        })
        .join(","),
    ),
  ].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.URL.revokeObjectURL(url);
}

function exportPdf(title, columns, rows, filename) {
  const doc = new jsPDF({ unit: "pt" });
  doc.setFontSize(16);
  doc.text(title, 40, 50);
  doc.setFontSize(11);
  let cursor = 80;

  doc.setFont("helvetica", "bold");
  columns.forEach((column, index) => {
    doc.text(column.header, 40 + index * 160, cursor);
  });
  cursor += 20;
  doc.setFont("helvetica", "normal");
  rows.forEach((row) => {
    columns.forEach((column, index) => {
      const value = column.render ? column.render(row[column.key], row) : row[column.key];
      doc.text(String(value ?? ""), 40 + index * 160, cursor);
    });
    cursor += 18;
  });

  doc.save(filename);
}

export default function ReportsPage() {
  const { data } = useDatabase();
  const [startDate, setStartDate] = useState(() => getQuarterStartDate());
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedAccount, setSelectedAccount] = useState("");

  const accountMap = useMemo(
    () =>
      data.accounts.reduce(
        (acc, account) => ({
          ...acc,
          [account.id]: account,
        }),
        {},
      ),
    [data.accounts],
  );

  const filteredEntries = useMemo(() => {
    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;
    return data.journalEntries.filter((entry) => {
      const date = new Date(entry.date);
      if (start && date < start) return false;
      if (end && date > end) return false;
      return true;
    });
  }, [data.journalEntries, startDate, endDate]);

  const profitLoss = useMemo(() => {
    const summary = {};
    filteredEntries.forEach((entry) => {
      entry.lines.forEach((line) => {
        const account = accountMap[line.accountId];
        if (!account) return;
        if (!summary[account.id]) {
          summary[account.id] = { account: account.name, type: account.type, debit: 0, credit: 0 };
        }
        summary[account.id].debit += Number(line.debit || 0);
        summary[account.id].credit += Number(line.credit || 0);
      });
    });
    const income = [];
    const expenses = [];
    Object.values(summary).forEach((row) => {
      if (row.type === "Income") {
        income.push({ ...row, value: row.credit - row.debit });
      } else if (row.type === "Expense") {
        expenses.push({ ...row, value: row.debit - row.credit });
      }
    });
    const totalIncome = income.reduce((acc, row) => acc + row.value, 0);
    const totalExpenses = expenses.reduce((acc, row) => acc + row.value, 0);
    const net = totalIncome - totalExpenses;
    return { income, expenses, totalIncome, totalExpenses, net };
  }, [filteredEntries, accountMap]);

  const balanceSheet = useMemo(
    () =>
      computeBalanceSheet({
        journalEntries: filteredEntries,
        inventoryItems: data.inventoryItems,
      }),
    [filteredEntries, data.inventoryItems],
  );

  const trialBalance = useMemo(
    () => deriveTrialBalance({ journalEntries: filteredEntries }),
    [filteredEntries],
  );

  const ledgerEntries = useMemo(() => {
    if (!selectedAccount) return [];
    return filteredEntries
      .map((entry) => ({
        ...entry,
        lines: entry.lines.filter((line) => line.accountId === selectedAccount),
      }))
      .filter((entry) => entry.lines.length)
      .map((entry) => ({
        date: entry.date,
        reference: entry.reference,
        narration: entry.narration,
        debit: entry.lines.reduce((acc, line) => acc + Number(line.debit || 0), 0),
        credit: entry.lines.reduce((acc, line) => acc + Number(line.credit || 0), 0),
      }));
  }, [filteredEntries, selectedAccount]);

  const metrics = calculateFinancialKpis({
    journalEntries: filteredEntries,
    invoices: data.invoices,
    inventoryItems: data.inventoryItems,
  });

  return (
    <AppShell>
      <header className="flex flex-col gap-2">
        <p className="text-xs uppercase tracking-[0.6em] text-sky-400">Reporting</p>
        <h1 className="text-3xl font-semibold text-white">Comprehensive Financial Intelligence</h1>
        <p className="max-w-3xl text-sm text-slate-400">
          Generate Profit &amp; Loss, Balance Sheet, Trial Balance, and ledger extracts
          inspired by Tally Prime’s reporting depth. Export data instantly to PDF or CSV.
        </p>
      </header>

      <Card>
        <CardHeader title="Report Filters" subtitle="Choose a reporting window and focus account" />
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Start Date">
              <Input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
            </Field>
            <Field label="End Date">
              <Input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
            </Field>
            <Field label="Ledger Focus">
              <Select value={selectedAccount} onChange={(event) => setSelectedAccount(event.target.value)}>
                <option value="">All accounts</option>
                {data.accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="flex items-end justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setStartDate(getQuarterStartDate());
                  setEndDate(new Date().toISOString().slice(0, 10));
                }}
              >
                Last Quarter
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Revenue", value: metrics.totalRevenue },
          { label: "Expenses", value: metrics.totalExpenses },
          { label: "Gross Profit", value: metrics.grossProfit },
          { label: "Inventory Value", value: metrics.inventoryValue },
        ].map((item) => (
          <Card key={item.label} className="border border-slate-800/60 bg-slate-900/60">
            <CardHeader title={item.label} />
            <CardContent>
              <p className="text-2xl font-semibold text-emerald-300">
                ₹{Number(item.value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </p>
            </CardContent>
          </Card>
        ))}
      </section>

      <Card>
        <CardHeader
          title="Profit & Loss Statement"
          subtitle="Income and expenses grouped by ledger classification"
          action={
            <div className="flex gap-2">
              <Button
                variant="ghost"
                onClick={() =>
                  exportCsv(
                    [
                      { key: "category", header: "Category" },
                      { key: "account", header: "Account" },
                      { key: "value", header: "Value" },
                    ],
                    [
                      ...profitLoss.income.map((row) => ({
                        category: "Income",
                        account: row.account,
                        value: row.value.toFixed(2),
                      })),
                      ...profitLoss.expenses.map((row) => ({
                        category: "Expense",
                        account: row.account,
                        value: row.value.toFixed(2),
                      })),
                    ],
                    "profit-loss.csv",
                  )
                }
              >
                Export CSV
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  const rows = [
                    ...profitLoss.income.map((row) => ({
                      category: "Income",
                      account: row.account,
                      value: row.value.toFixed(2),
                    })),
                    ...profitLoss.expenses.map((row) => ({
                      category: "Expense",
                      account: row.account,
                      value: row.value.toFixed(2),
                    })),
                  ];
                  exportPdf(
                    "Profit & Loss Statement",
                    [
                      { key: "category", header: "Category" },
                      { key: "account", header: "Account" },
                      { key: "value", header: "Value" },
                    ],
                    rows,
                    "profit-loss.pdf",
                  );
                }}
              >
                Download PDF
              </Button>
            </div>
          }
        />
        <CardContent className="grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-emerald-200">Income</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              {profitLoss.income.map((row) => (
                <li key={row.account} className="flex items-center justify-between rounded-xl bg-slate-900/60 px-4 py-2">
                  <span>{row.account}</span>
                  <span className="text-emerald-300">₹{row.value.toFixed(2)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-rose-200">Expenses</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              {profitLoss.expenses.map((row) => (
                <li key={row.account} className="flex items-center justify-between rounded-xl bg-slate-900/60 px-4 py-2">
                  <span>{row.account}</span>
                  <span className="text-rose-300">₹{row.value.toFixed(2)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-2 flex items-center justify-between rounded-2xl border border-slate-800/60 bg-slate-900/60 px-6 py-4 text-sm">
            <span className="text-slate-300">
              Net Profit / Loss = ₹{profitLoss.totalIncome.toFixed(2)} - ₹
              {profitLoss.totalExpenses.toFixed(2)}
            </span>
            <span className="text-xl font-semibold text-emerald-300">
              ₹{profitLoss.net.toFixed(2)}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader
          title="Balance Sheet"
          subtitle="Assets, liabilities, and equity snapshots"
          action={
            <Button
              variant="ghost"
              onClick={() =>
                exportPdf(
                  "Balance Sheet",
                  [
                    { key: "side", header: "Section" },
                    { key: "account", header: "Account" },
                    { key: "net", header: "Balance" },
                  ],
                  [
                    ...balanceSheet.assets.map((row) => ({
                      side: "Assets",
                      account: row.accountName,
                      net: (row.debit - row.credit).toFixed(2),
                    })),
                    ...balanceSheet.liabilities.map((row) => ({
                      side: "Liabilities",
                      account: row.accountName,
                      net: (row.credit - row.debit).toFixed(2),
                    })),
                    ...balanceSheet.equity.map((row) => ({
                      side: "Equity",
                      account: row.accountName,
                      net: (row.credit - row.debit).toFixed(2),
                    })),
                  ],
                  "balance-sheet.pdf",
                )
              }
            >
              Download PDF
            </Button>
          }
        />
        <CardContent className="grid gap-6 lg:grid-cols-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-300">Assets</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              {balanceSheet.assets.map((asset) => (
                <li key={asset.accountId} className="flex justify-between rounded-xl bg-slate-900/60 px-4 py-2">
                  <span>{asset.accountName}</span>
                  <span className="text-emerald-300">
                    ₹{(asset.debit - asset.credit).toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-300">Liabilities</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              {balanceSheet.liabilities.map((liability) => (
                <li key={liability.accountId} className="flex justify-between rounded-xl bg-slate-900/60 px-4 py-2">
                  <span>{liability.accountName}</span>
                  <span className="text-sky-300">
                    ₹{(liability.credit - liability.debit).toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-300">Equity</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              {balanceSheet.equity.map((row) => (
                <li key={row.accountId} className="flex justify-between rounded-xl bg-slate-900/60 px-4 py-2">
                  <span>{row.accountName}</span>
                  <span className="text-emerald-200">
                    ₹{(row.credit - row.debit).toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader
          title="Trial Balance"
          subtitle="Check that total debits equal total credits"
          action={
            <div className="flex gap-2">
              <Button
                variant="ghost"
                onClick={() =>
                  exportCsv(
                    [
                      { key: "accountName", header: "Account" },
                      { key: "debit", header: "Debit" },
                      { key: "credit", header: "Credit" },
                    ],
                    trialBalance,
                    "trial-balance.csv",
                  )
                }
              >
                Export CSV
              </Button>
            </div>
          }
        />
        <CardContent>
          <DataTable
            columns={[
              { key: "accountName", header: "Account" },
              {
                key: "debit",
                header: "Debit",
                render: (value) => `₹${Number(value || 0).toFixed(2)}`,
              },
              {
                key: "credit",
                header: "Credit",
                render: (value) => `₹${Number(value || 0).toFixed(2)}`,
              },
            ]}
            data={trialBalance}
            emptyState="No entries available for the selected period."
          />
        </CardContent>
      </Card>

      {selectedAccount ? (
        <Card>
          <CardHeader
            title="Ledger Extract"
            subtitle={`Detailed movements for ${
              accountMap[selectedAccount]?.name ?? "selected ledger"
            }`}
            action={
              <Button
                variant="ghost"
                onClick={() =>
                  exportPdf(
                    "Ledger Report",
                    [
                      { key: "date", header: "Date" },
                      { key: "reference", header: "Reference" },
                      { key: "debit", header: "Debit" },
                      { key: "credit", header: "Credit" },
                    ],
                    ledgerEntries.map((row) => ({
                      ...row,
                      date: format(new Date(row.date), "dd MMM yyyy"),
                      debit: row.debit.toFixed(2),
                      credit: row.credit.toFixed(2),
                    })),
                    "ledger.pdf",
                  )
                }
              >
                Download PDF
              </Button>
            }
          />
          <CardContent>
            <DataTable
              columns={[
                {
                  key: "date",
                  header: "Date",
                  render: (value) => (value ? format(new Date(value), "dd MMM yyyy") : "—"),
                },
                { key: "reference", header: "Reference" },
                { key: "narration", header: "Narration" },
                {
                  key: "debit",
                  header: "Debit",
                  render: (value) => `₹${Number(value || 0).toFixed(2)}`,
                },
                {
                  key: "credit",
                  header: "Credit",
                  render: (value) => `₹${Number(value || 0).toFixed(2)}`,
                },
              ]}
              data={ledgerEntries}
              emptyState="No ledger movements for the selected account."
            />
          </CardContent>
        </Card>
      ) : null}
    </AppShell>
  );
}
