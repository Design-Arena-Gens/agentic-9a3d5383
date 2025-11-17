"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Field, Input, Textarea, Select } from "@/components/ui/form-controls";
import { useDatabase } from "@/components/providers/database-provider";
import { toast } from "sonner";

const initialParty = {
  id: "",
  type: "customer",
  name: "",
  address: "",
  contact: "",
  gstin: "",
  creditTerms: "",
};

export default function PartyManagementPage() {
  const { data, saveRecord, deleteRecord } = useDatabase();
  const [partyForm, setPartyForm] = useState(initialParty);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");

  async function handleSubmit(event) {
    event.preventDefault();
    if (!partyForm.name.trim()) {
      toast.error("Name is required to save a party");
      return;
    }
    try {
      await saveRecord("parties", {
        ...partyForm,
        name: partyForm.name.trim(),
      });
      toast.success(
        `${partyForm.type === "customer" ? "Customer" : "Vendor"} profile saved`,
      );
      setPartyForm(initialParty);
    } catch (error) {
      toast.error("Unable to save party", { description: error.message });
    }
  }

  const parties = useMemo(() => {
    const query = search.toLowerCase();
    return data.parties
      .filter((party) => {
        const matchesQuery =
          party.name.toLowerCase().includes(query) ||
          party.gstin?.toLowerCase().includes(query) ||
          party.contact?.toLowerCase().includes(query);
        const matchesType =
          filterType === "all" ? true : party.type === filterType;
        return matchesQuery && matchesType;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [data.parties, filterType, search]);

  return (
    <AppShell>
      <header className="flex flex-col gap-2">
        <p className="text-xs uppercase tracking-[0.6em] text-indigo-400">
          Party Management
        </p>
        <h1 className="text-3xl font-semibold text-white">
          Customers & Vendors Command Center
        </h1>
        <p className="max-w-3xl text-sm text-slate-400">
          Maintain detailed debtor and creditor profiles with GST compliance, contact
          intelligence, and credit controls. Optimized for instant lookup and operational
          agility.
        </p>
      </header>

      <section className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <Card>
          <CardHeader
            title={
              partyForm.type === "customer"
                ? "Customer Registration"
                : "Vendor Registration"
            }
            subtitle="Structured capture for regulatory compliance"
          />
          <CardContent>
            <form className="grid gap-4" onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Profile Type" required>
                  <Select
                    value={partyForm.type}
                    onChange={(event) =>
                      setPartyForm((prev) => ({ ...prev, type: event.target.value }))
                    }
                  >
                    <option value="customer">Customer (Sundry Debtor)</option>
                    <option value="vendor">Vendor (Sundry Creditor)</option>
                  </Select>
                </Field>
                <Field label="Organization / Person" required>
                  <Input
                    placeholder="Legal entity name"
                    value={partyForm.name}
                    onChange={(event) =>
                      setPartyForm((prev) => ({ ...prev, name: event.target.value }))
                    }
                  />
                </Field>
              </div>
              <Field label="Address" description="Registered address with PIN and state">
                <Textarea
                  rows={3}
                  value={partyForm.address}
                  onChange={(event) =>
                    setPartyForm((prev) => ({ ...prev, address: event.target.value }))
                  }
                />
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Contact Information" description="Phone / email" required>
                  <Input
                    placeholder="+91-"
                    value={partyForm.contact}
                    onChange={(event) =>
                      setPartyForm((prev) => ({ ...prev, contact: event.target.value }))
                    }
                  />
                </Field>
                <Field
                  label="GSTIN"
                  description="15-character GST identification number"
                  error={
                    partyForm.gstin &&
                    !/^[0-9A-Z]{15}$/i.test(partyForm.gstin)
                      ? "Enter a valid GSTIN"
                      : ""
                  }
                >
                  <Input
                    placeholder="22AAAAA0000A1Z5"
                    value={partyForm.gstin}
                    onChange={(event) =>
                      setPartyForm((prev) => ({
                        ...prev,
                        gstin: event.target.value.toUpperCase(),
                      }))
                    }
                  />
                </Field>
              </div>
              <Field
                label="Credit Terms"
                description="e.g., Net 30 days, immediate, advance"
              >
                <Input
                  placeholder="Net 30"
                  value={partyForm.creditTerms}
                  onChange={(event) =>
                    setPartyForm((prev) => ({
                      ...prev,
                      creditTerms: event.target.value,
                    }))
                  }
                />
              </Field>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-500">
                  Last updated parties sync automatically with invoicing and ledger
                  postings.
                </div>
                <div className="flex items-center gap-3">
                  {partyForm.id && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setPartyForm(initialParty)}
                    >
                      Clear
                    </Button>
                  )}
                  <Button type="submit">
                    {partyForm.id ? "Update Profile" : "Save Profile"}
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="Directory Filters"
            subtitle="Instantly narrow down customer/vendor lists"
          />
          <CardContent className="space-y-4">
            <Field label="Quick Search">
              <Input
                placeholder="Search by name, GSTIN or contact"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </Field>
            <Field label="Filter Type">
              <Select value={filterType} onChange={(event) => setFilterType(event.target.value)}>
                <option value="all">All parties</option>
                <option value="customer">Customers</option>
                <option value="vendor">Vendors</option>
              </Select>
            </Field>
            <div className="rounded-2xl border border-slate-800/60 bg-slate-900/60 px-4 py-3 text-xs text-slate-400">
              <p className="font-semibold text-slate-200">Operational Tips</p>
              <ul className="mt-2 space-y-1">
                <li>• GSTIN validation runs automatically.</li>
                <li>• Profiles sync with invoicing, credit control, and ledgers.</li>
                <li>• Track outstanding dues via the Reports module.</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader
          title="Party Directory"
          subtitle="Unified view of customers and vendors"
        />
        <CardContent>
          <DataTable
            columns={[
              { key: "name", header: "Name" },
              {
                key: "type",
                header: "Type",
                render: (value) =>
                  value === "customer" ? (
                    <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs text-emerald-200">
                      Customer
                    </span>
                  ) : (
                    <span className="rounded-full bg-sky-500/20 px-3 py-1 text-xs text-sky-200">
                      Vendor
                    </span>
                  ),
              },
              { key: "contact", header: "Contact" },
              { key: "gstin", header: "GSTIN" },
              { key: "creditTerms", header: "Credit Terms" },
              {
                key: "actions",
                header: "",
                render: (_, row) => (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      className="text-xs text-emerald-300"
                      onClick={() => setPartyForm(row)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-xs text-rose-300"
                      onClick={() => deleteRecord("parties", row.id)}
                    >
                      Delete
                    </Button>
                  </div>
                ),
              },
            ]}
            data={parties}
            emptyState="No parties recorded yet."
          />
        </CardContent>
      </Card>
    </AppShell>
  );
}
