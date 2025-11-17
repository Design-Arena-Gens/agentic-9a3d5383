"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import { useDatabase } from "@/components/providers/database-provider";
import { format } from "date-fns";
import { toast } from "sonner";
import { PlusIcon, TrashIcon } from "@heroicons/react/24/outline";

const accountTypes = ["Asset", "Liability", "Income", "Expense", "Equity", "Other"];

export default function JournalPage() {
  const { data, recordJournalEntry, saveRecord, deleteRecord } = useDatabase();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSort, setSelectedSort] = useState("date-desc");
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reference, setReference] = useState("");
  const [narration, setNarration] = useState("");
  const [lines, setLines] = useState([
    { accountId: "", accountName: "", debit: 0, credit: 0 },
    { accountId: "", accountName: "", debit: 0, credit: 0 },
  ]);

  const [accountForm, setAccountForm] = useState({
    id: "",
    name: "",
    type: "Asset",
  });

  const accountSuggestions = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return data.accounts
      .filter((account) => account.name.toLowerCase().includes(query))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [data.accounts, searchQuery]);

  const journalEntries = useMemo(() => {
    const query = searchQuery.toLowerCase();
    const filtered = data.journalEntries.filter((entry) => {
      return (
        entry.reference?.toLowerCase().includes(query) ||
        entry.narration?.toLowerCase().includes(query) ||
        entry.lines.some((line) => line.accountName?.toLowerCase().includes(query))
      );
    });
    return filtered.sort((a, b) => {
      if (selectedSort === "date-desc") return new Date(b.date) - new Date(a.date);
      if (selectedSort === "date-asc") return new Date(a.date) - new Date(b.date);
      if (selectedSort === "amount-desc") {
        const amountA = a.lines.reduce((acc, line) => acc + Number(line.debit || 0), 0);
        const amountB = b.lines.reduce((acc, line) => acc + Number(line.debit || 0), 0);
        return amountB - amountA;
      }
      const amountA = a.lines.reduce((acc, line) => acc + Number(line.debit || 0), 0);
      const amountB = b.lines.reduce((acc, line) => acc + Number(line.debit || 0), 0);
      return amountA - amountB;
    });
  }, [data.journalEntries, searchQuery, selectedSort]);

  const totals = useMemo(() => {
    const debit = lines.reduce((acc, line) => acc + Number(line.debit || 0), 0);
    const credit = lines.reduce((acc, line) => acc + Number(line.credit || 0), 0);
    return { debit, credit, difference: debit - credit };
  }, [lines]);

  function updateLine(index, changes) {
    setLines((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...changes };
      return next;
    });
  }

  function addLine() {
    setLines((prev) => [...prev, { accountId: "", accountName: "", debit: 0, credit: 0 }]);
  }

  function removeLine(index) {
    setLines((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (totals.debit !== totals.credit) {
      toast.error("Journal entry is not balanced", {
        description: "Ensure total debit equals total credit before posting.",
      });
      return;
    }
    try {
      await recordJournalEntry({
        date: entryDate,
        reference,
        narration,
        lines: lines.map((line) => ({
          ...line,
          accountName:
            line.accountName ||
            data.accounts.find((account) => account.id === line.accountId)?.name,
        })),
      });
      toast.success("Journal entry recorded successfully");
      setReference("");
      setNarration("");
      setLines([
        { accountId: "", accountName: "", debit: 0, credit: 0 },
        { accountId: "", accountName: "", debit: 0, credit: 0 },
      ]);
    } catch (error) {
      toast.error("Unable to record journal entry", { description: error.message });
    }
  }

  async function handleAccountSubmit(event) {
    event.preventDefault();
    try {
      await saveRecord("accounts", {
        ...accountForm,
        id: accountForm.id || accountForm.name.toLowerCase().replace(/\s+/g, "-"),
      });
      toast.success("Account saved");
      setAccountForm({ id: "", name: "", type: "Asset" });
    } catch (error) {
      toast.error("Unable to save account", { description: error.message });
    }
  }

  return (
    <AppShell>
      <header className="flex flex-col gap-2">
        <p className="text-xs uppercase tracking-[0.6em] text-sky-400">
          Journal Module
        </p>
        <h1 className="text-3xl font-semibold text-white">
          Dual-Entry Ledger Management
        </h1>
        <p className="max-w-3xl text-sm text-slate-400">
          Capture balanced journal entries with controlled account management, quick
          search, and filtering. Autocomplete suggestions mirror Tally Prime’s speed for
          professional accountants.
        </p>
      </header>

      <section className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader
            title="Create Journal Entry"
            subtitle="Debit and credit totals must balance before submission"
          />
          <CardContent>
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="grid gap-4 md:grid-cols-3">
                <Field label="Entry Date" required>
                  <Input
                    type="date"
                    value={entryDate}
                    onChange={(event) => setEntryDate(event.target.value)}
                  />
                </Field>
                <Field label="Reference No.">
                  <Input
                    placeholder="JR-2024-001"
                    value={reference}
                    onChange={(event) => setReference(event.target.value)}
                  />
                </Field>
                <Field label="Narration">
                  <Input
                    placeholder="Narration"
                    value={narration}
                    onChange={(event) => setNarration(event.target.value)}
                  />
                </Field>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-800">
                <div className="grid grid-cols-[2fr_1fr_1fr_40px] gap-4 bg-slate-900/60 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  <span>Ledger Account</span>
                  <span className="text-right">Debit</span>
                  <span className="text-right">Credit</span>
                  <span />
                </div>
                <div className="divide-y divide-slate-800">
                  {lines.map((line, index) => (
                    <div
                      key={`line-${index}`}
                      className="grid grid-cols-[2fr_1fr_1fr_40px] gap-4 px-4 py-3 text-sm"
                    >
                      <div className="space-y-2">
                        <Input
                          list="account-suggestions"
                          placeholder="Search account"
                          value={line.accountName}
                          onChange={(event) => {
                            const value = event.target.value;
                            const matched = data.accounts.find(
                              (account) =>
                                account.name.toLowerCase() === value.toLowerCase(),
                            );
                            updateLine(index, {
                              accountName: value,
                              accountId: matched?.id ?? "",
                            });
                          }}
                        />
                        <datalist id="account-suggestions">
                          {accountSuggestions.map((account) => (
                            <option key={account.id} value={account.name} />
                          ))}
                        </datalist>
                      </div>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        className="text-right"
                        value={line.debit}
                        onChange={(event) =>
                          updateLine(index, {
                            debit: event.target.value,
                            credit: 0,
                          })
                        }
                      />
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        className="text-right"
                        value={line.credit}
                        onChange={(event) =>
                          updateLine(index, {
                            credit: event.target.value,
                            debit: 0,
                          })
                        }
                      />
                      <button
                        type="button"
                        onClick={() => removeLine(index)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-slate-400 transition hover:bg-rose-500 hover:text-white"
                        aria-label="Remove line"
                        disabled={lines.length <= 2}
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-4">
                  <span className="text-slate-400">
                    Total Debit:{" "}
                    <strong className="text-white">
                      ₹{totals.debit.toFixed(2)}
                    </strong>
                  </span>
                  <span className="text-slate-400">
                    Total Credit:{" "}
                    <strong className="text-white">
                      ₹{totals.credit.toFixed(2)}
                    </strong>
                  </span>
                  <span
                    className={
                      totals.difference === 0 ? "text-emerald-400" : "text-rose-400"
                    }
                  >
                    {totals.difference === 0
                      ? "Balanced"
                      : `Out of balance by ₹${totals.difference.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="ghost"
                    className="gap-2 text-slate-300"
                    onClick={addLine}
                  >
                    <PlusIcon className="h-4 w-4" />
                    Add Ledger Line
                  </Button>
                  <Button type="submit" disabled={totals.difference !== 0}>
                    Post Entry
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="Manage Ledger Accounts"
            subtitle="Maintain your chart of accounts"
          />
          <CardContent className="space-y-6">
            <form className="space-y-4" onSubmit={handleAccountSubmit}>
              <Field label="Account Name" required>
                <Input
                  placeholder="e.g., Rent Expense"
                  value={accountForm.name}
                  onChange={(event) =>
                    setAccountForm((prev) => ({ ...prev, name: event.target.value }))
                  }
                />
              </Field>
              <Field label="Account Type" required>
                <Select
                  value={accountForm.type}
                  onChange={(event) =>
                    setAccountForm((prev) => ({ ...prev, type: event.target.value }))
                  }
                >
                  {accountTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </Select>
              </Field>
              <Button type="submit" className="w-full">
                Save Account
              </Button>
            </form>

            <div className="space-y-3 text-sm">
              <h3 className="text-sm font-semibold text-slate-300">
                Existing Accounts
              </h3>
              <div className="max-h-72 space-y-2 overflow-y-auto pr-2">
                {data.accounts.map((account) => (
                  <div
                    key={account.id}
                    className="flex items-center justify-between rounded-2xl border border-slate-800/80 bg-slate-900/60 px-3 py-2"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{account.name}</p>
                      <p className="text-xs uppercase tracking-wide text-slate-500">
                        {account.type}
                      </p>
                    </div>
                    {!account.isDefault ? (
                      <Button
                        variant="ghost"
                        className="text-xs text-rose-300"
                        onClick={() => deleteRecord("accounts", account.id)}
                      >
                        Remove
                      </Button>
                    ) : (
                      <span className="text-xs text-slate-500">System</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader
          title="Journal Register"
          subtitle="Sortable & filterable ledger view"
          action={
            <div className="flex flex-wrap items-center gap-3">
              <Input
                placeholder="Search by reference or narration"
                className="w-64"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
              <Select
                value={selectedSort}
                onChange={(event) => setSelectedSort(event.target.value)}
                className="w-48"
              >
                <option value="date-desc">Date: Newest first</option>
                <option value="date-asc">Date: Oldest first</option>
                <option value="amount-desc">Amount: High to low</option>
                <option value="amount-asc">Amount: Low to high</option>
              </Select>
            </div>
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
                key: "lines",
                header: "Ledger Breakdown",
                render: (_, row) => (
                  <div className="space-y-1 text-xs text-slate-300">
                    {row.lines.map((line) => (
                      <div key={line.id} className="flex justify-between gap-3">
                        <span className="text-slate-400">{line.accountName}</span>
                        <span className="text-emerald-300">
                          {Number(line.debit || 0) > 0
                            ? `Dr ₹${Number(line.debit).toFixed(2)}`
                            : `Cr ₹${Number(line.credit).toFixed(2)}`}
                        </span>
                      </div>
                    ))}
                  </div>
                ),
              },
            ]}
            data={journalEntries}
            emptyState="No journal entries found. Create a new entry above."
          />
        </CardContent>
      </Card>
    </AppShell>
  );
}
