"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import { DataTable } from "@/components/ui/data-table";
import { useDatabase } from "@/components/providers/database-provider";
import { toast } from "sonner";
import { PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import { format } from "date-fns";
import { generateInvoicePdf } from "@/lib/pdf.js";

const blankInvoiceItem = () => ({
  inventoryId: "",
  description: "",
  warehouseId: "",
  quantity: 1,
  unitPrice: 0,
  discount: 0,
  taxRate: 18,
});

export default function InvoicingPage() {
  const { data, recordInvoice } = useDatabase();
  const [invoiceNumber, setInvoiceNumber] = useState(
    `INV-${new Date().getFullYear()}-${String(data.invoices.length + 1).padStart(3, "0")}`,
  );
  const [invoiceDate, setInvoiceDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [dueDate, setDueDate] = useState(() =>
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  );
  const [partyId, setPartyId] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([blankInvoiceItem()]);

  const customers = useMemo(
    () => data.parties.filter((party) => party.type === "customer"),
    [data.parties],
  );
  const inventory = useMemo(
    () => data.inventoryItems.sort((a, b) => a.name.localeCompare(b.name)),
    [data.inventoryItems],
  );
  const warehouses = useMemo(
    () => data.warehouses.sort((a, b) => a.name.localeCompare(b.name)),
    [data.warehouses],
  );

  const selectedParty = customers.find((party) => party.id === partyId);

  function updateItem(index, changes) {
    setItems((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...changes };
      return next;
    });
  }

  function addItem() {
    setItems((prev) => [...prev, blankInvoiceItem()]);
  }

  function removeItem(index) {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  }

  const figures = items.reduce(
    (acc, item) => {
      const qty = Number(item.quantity || 0);
      const price = Number(item.unitPrice || 0);
      const lineAmount = qty * price;
      const discount = (lineAmount * Number(item.discount || 0)) / 100;
      const taxable = lineAmount - discount;
      const tax = (taxable * Number(item.taxRate || 0)) / 100;
      acc.subTotal += lineAmount;
      acc.discount += discount;
      acc.tax += tax;
      acc.total += taxable + tax;
      return acc;
    },
    { subTotal: 0, discount: 0, tax: 0, total: 0 },
  );

  async function handleSubmit(event) {
    event.preventDefault();
    if (!partyId) {
      toast.error("Select a customer before generating the invoice");
      return;
    }
    if (items.some((item) => !item.inventoryId || !item.warehouseId)) {
      toast.error("Assign inventory and warehouse for each line item");
      return;
    }
    try {
      const invoice = await recordInvoice({
        invoiceNumber,
        date: invoiceDate,
        dueDate,
        partyId,
        partyName: selectedParty?.name,
        billingAddress: selectedParty?.address,
        shippingAddress,
        notes,
        items: items.map((item) => ({
          ...item,
          name:
            inventory.find((inv) => inv.id === item.inventoryId)?.name ?? item.description,
        })),
        company: data.settings[0],
      });
      toast.success("Invoice generated & journalized");
      generateInvoicePdf({
        ...invoice,
        company: data.settings[0],
        dueDate,
        notes,
      });
      setInvoiceNumber(
        `INV-${new Date().getFullYear()}-${String(data.invoices.length + 2).padStart(
          3,
          "0",
        )}`,
      );
      setItems([blankInvoiceItem()]);
    } catch (error) {
      toast.error("Unable to generate invoice", { description: error.message });
    }
  }

  return (
    <AppShell>
      <header className="flex flex-col gap-2">
        <p className="text-xs uppercase tracking-[0.6em] text-emerald-400">
          Invoicing
        </p>
        <h1 className="text-3xl font-semibold text-white">
          Revenue Recognition & Automated Journalization
        </h1>
        <p className="max-w-3xl text-sm text-slate-400">
          Generate GST-ready invoices that instantly post to the ledger, adjust
          inventory, and produce professional PDFs for clients.
        </p>
      </header>

      <section className="grid gap-6 lg:grid-cols-[1.7fr_1fr]">
        <Card>
          <CardHeader
            title="Create Invoice"
            subtitle="Itemized billing with tax & discount automation"
          />
          <CardContent>
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="grid gap-4 md:grid-cols-4">
                <Field label="Invoice Number" required>
                  <Input
                    value={invoiceNumber}
                    onChange={(event) => setInvoiceNumber(event.target.value)}
                  />
                </Field>
                <Field label="Invoice Date" required>
                  <Input
                    type="date"
                    value={invoiceDate}
                    onChange={(event) => setInvoiceDate(event.target.value)}
                  />
                </Field>
                <Field label="Due Date" required>
                  <Input
                    type="date"
                    value={dueDate}
                    onChange={(event) => setDueDate(event.target.value)}
                  />
                </Field>
                <Field label="Customer" required>
                  <Select
                    value={partyId}
                    onChange={(event) => setPartyId(event.target.value)}
                  >
                    <option value="">Select customer</option>
                    {customers.map((party) => (
                      <option key={party.id} value={party.id}>
                        {party.name}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <Field label="Shipping Address">
                <Textarea
                  rows={2}
                  placeholder="Destination address (defaults to billing)"
                  value={shippingAddress}
                  onChange={(event) => setShippingAddress(event.target.value)}
                />
              </Field>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-200">
                    Line Items
                  </p>
                  <Button type="button" variant="ghost" onClick={addItem}>
                    <PlusIcon className="mr-2 h-4 w-4" /> Add Item
                  </Button>
                </div>
                <div className="space-y-4">
                  {items.map((item, index) => {
                    const inventoryItem = inventory.find(
                      (inv) => inv.id === item.inventoryId,
                    );
                    return (
                      <div
                        key={`invoice-item-${index}`}
                        className="space-y-3 rounded-2xl border border-slate-800/60 bg-slate-900/60 p-4"
                      >
                        <div className="grid gap-4 sm:grid-cols-[1.4fr_1fr_1fr_40px]">
                          <Field label="Inventory Item" required>
                            <Select
                              value={item.inventoryId}
                              onChange={(event) => {
                                const inventoryId = event.target.value;
                                const matched = inventory.find(
                                  (inv) => inv.id === inventoryId,
                                );
                                updateItem(index, {
                                  inventoryId,
                                  description: matched?.description ?? "",
                                  unitPrice: matched?.unitPrice ?? 0,
                                });
                              }}
                            >
                              <option value="">Select item</option>
                              {inventory.map((inv) => (
                                <option key={inv.id} value={inv.id}>
                                  {inv.name} ({inv.sku})
                                </option>
                              ))}
                            </Select>
                          </Field>
                          <Field label="Warehouse" required>
                            <Select
                              value={item.warehouseId}
                              onChange={(event) =>
                                updateItem(index, { warehouseId: event.target.value })
                              }
                            >
                              <option value="">Select warehouse</option>
                              {warehouses.map((warehouse) => (
                                <option key={warehouse.id} value={warehouse.id}>
                                  {warehouse.name}
                                </option>
                              ))}
                            </Select>
                          </Field>
                          <Field label="Quantity" required>
                            <Input
                              type="number"
                              min="1"
                              step="1"
                              value={item.quantity}
                              onChange={(event) =>
                                updateItem(index, { quantity: event.target.value })
                              }
                            />
                            {inventoryItem && (
                              <p className="mt-1 text-xs text-slate-500">
                                Available:{" "}
                                {inventoryItem.distribution
                                  ?.find((line) => line.warehouseId === item.warehouseId)
                                  ?.quantity ?? 0}
                              </p>
                            )}
                          </Field>
                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            className="mt-6 flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-slate-300 transition hover:bg-rose-500 hover:text-white"
                            aria-label="Remove item"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-3">
                          <Field label="Unit Price">
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.unitPrice}
                              onChange={(event) =>
                                updateItem(index, { unitPrice: event.target.value })
                              }
                            />
                          </Field>
                          <Field label="Discount (%)">
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.discount}
                              onChange={(event) =>
                                updateItem(index, { discount: event.target.value })
                              }
                            />
                          </Field>
                          <Field label="Tax Rate (%)">
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.taxRate}
                              onChange={(event) =>
                                updateItem(index, { taxRate: event.target.value })
                              }
                            />
                          </Field>
                        </div>
                        <Field label="Description">
                          <Textarea
                            rows={2}
                            placeholder="Optional description for invoice"
                            value={item.description}
                            onChange={(event) =>
                              updateItem(index, { description: event.target.value })
                            }
                          />
                        </Field>
                      </div>
                    );
                  })}
                </div>
              </div>

              <Field label="Notes">
                <Textarea
                  rows={3}
                  placeholder="Payment instructions, bank details, etc."
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </Field>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/60 bg-slate-900/60 px-5 py-4 text-sm">
                <div className="space-y-1 text-slate-300">
                  <p>Subtotal: ₹{figures.subTotal.toFixed(2)}</p>
                  <p>Discounts: ₹{figures.discount.toFixed(2)}</p>
                  <p>Tax: ₹{figures.tax.toFixed(2)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase tracking-widest text-slate-400">
                    Total Due
                  </p>
                  <p className="text-3xl font-semibold text-emerald-300">
                    ₹{figures.total.toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end">
                <Button type="submit">Generate Invoice</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="Invoice History"
            subtitle="Download PDFs instantly for clients"
          />
          <CardContent className="space-y-4">
            <DataTable
              columns={[
                {
                  key: "date",
                  header: "Date",
                  render: (value) => (value ? format(new Date(value), "dd MMM yyyy") : "—"),
                },
                { key: "invoiceNumber", header: "Invoice #" },
                { key: "partyName", header: "Customer" },
                {
                  key: "summary",
                  header: "Amount",
                  render: (value) =>
                    `₹${Number(value?.grandTotal ?? 0).toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                    })}`,
                },
                {
                  key: "actions",
                  header: "",
                  render: (_, row) => (
                    <Button
                      variant="ghost"
                      className="text-xs text-emerald-300"
                      onClick={() =>
                        generateInvoicePdf({
                          ...row,
                          company: data.settings[0],
                          dueDate: row.dueDate ?? row.date,
                        })
                      }
                    >
                      Download PDF
                    </Button>
                  ),
                },
              ]}
              data={data.invoices
                .slice()
                .sort((a, b) => new Date(b.date) - new Date(a.date))}
              emptyState="No invoices generated yet."
            />
          </CardContent>
        </Card>
      </section>
    </AppShell>
  );
}
