"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import { useDatabase } from "@/components/providers/database-provider";
import { toast } from "sonner";
import { PlusIcon, TrashIcon } from "@heroicons/react/24/outline";

const blankDistribution = () => ({ warehouseId: "", quantity: 0 });

const defaultItem = {
  id: "",
  sku: "",
  name: "",
  description: "",
  unitPrice: 0,
  reorderPoint: 0,
  distribution: [blankDistribution()],
};

const defaultWarehouse = {
  id: "",
  name: "",
  location: "",
  capacity: "",
};

export default function InventoryPage() {
  const { data, saveRecord, deleteRecord } = useDatabase();
  const [inventoryForm, setInventoryForm] = useState(defaultItem);
  const [warehouseForm, setWarehouseForm] = useState(defaultWarehouse);
  const [search, setSearch] = useState("");

  const inventory = useMemo(() => {
    const query = search.toLowerCase();
    return data.inventoryItems
      .map((item) => ({
        ...item,
        quantity:
          item.distribution?.reduce(
            (acc, loc) => acc + Number(loc.quantity || 0),
            0,
          ) ?? Number(item.quantity || 0),
      }))
      .filter((item) => {
        return (
          item.name.toLowerCase().includes(query) ||
          item.sku.toLowerCase().includes(query) ||
          item.description?.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [data.inventoryItems, search]);

  const distributionLines = inventoryForm.distribution ?? [blankDistribution()];

  const warehouses = useMemo(
    () => data.warehouses.sort((a, b) => a.name.localeCompare(b.name)),
    [data.warehouses],
  );

  function updateDistribution(index, changes) {
    setInventoryForm((prev) => {
      const next = { ...prev };
      const lines = [...distributionLines];
      lines[index] = { ...lines[index], ...changes };
      next.distribution = lines;
      return next;
    });
  }

  function addDistributionLine() {
    setInventoryForm((prev) => ({
      ...prev,
      distribution: [...distributionLines, blankDistribution()],
    }));
  }

  function removeDistributionLine(index) {
    setInventoryForm((prev) => ({
      ...prev,
      distribution: (() => {
        const next = distributionLines.filter((_, idx) => idx !== index);
        return next.length > 0 ? next : [blankDistribution()];
      })(),
    }));
  }

  async function handleItemSubmit(event) {
    event.preventDefault();
    if (!inventoryForm.sku || !inventoryForm.name) {
      toast.error("SKU and Item Name are mandatory");
      return;
    }
    const filledDistribution = distributionLines.filter((line) => line.warehouseId);
    if (filledDistribution.length === 0) {
      toast.error("Assign quantity to at least one warehouse");
      return;
    }

    try {
      const totalQuantity = filledDistribution.reduce(
        (acc, line) => acc + Number(line.quantity || 0),
        0,
      );
      await saveRecord("inventoryItems", {
        ...inventoryForm,
        quantity: totalQuantity,
        distribution: filledDistribution,
      });
      toast.success("Inventory item saved");
      setInventoryForm(defaultItem);
    } catch (error) {
      toast.error("Unable to save inventory", { description: error.message });
    }
  }

  async function handleWarehouseSubmit(event) {
    event.preventDefault();
    if (!warehouseForm.name) {
      toast.error("Warehouse name is required");
      return;
    }
    try {
      await saveRecord("warehouses", {
        ...warehouseForm,
        id: warehouseForm.id || warehouseForm.name.toLowerCase().replace(/\s+/g, "-"),
      });
      toast.success("Warehouse saved");
      setWarehouseForm(defaultWarehouse);
    } catch (error) {
      toast.error("Unable to save warehouse", { description: error.message });
    }
  }

  return (
    <AppShell>
      <header className="flex flex-col gap-2">
        <p className="text-xs uppercase tracking-[0.6em] text-teal-400">Inventory</p>
        <h1 className="text-3xl font-semibold text-white">
          Multi-Warehouse Inventory Intelligence
        </h1>
        <p className="max-w-3xl text-sm text-slate-400">
          Track stock across distributed warehouses with reorder automation, descriptive
          catalogs, and profitability visibility. Designed for operational precision.
        </p>
      </header>

      <section className="grid gap-6 lg:grid-cols-[1.75fr_1fr]">
        <Card>
          <CardHeader
            title="Inventory Item"
            subtitle="Define catalog attributes and distribution across warehouses"
          />
          <CardContent>
            <form className="space-y-5" onSubmit={handleItemSubmit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="SKU" required>
                  <Input
                    placeholder="e.g., QZ-INV-0001"
                    value={inventoryForm.sku}
                    onChange={(event) =>
                      setInventoryForm((prev) => ({ ...prev, sku: event.target.value }))
                    }
                  />
                </Field>
                <Field label="Item Name" required>
                  <Input
                    placeholder="Item description"
                    value={inventoryForm.name}
                    onChange={(event) =>
                      setInventoryForm((prev) => ({ ...prev, name: event.target.value }))
                    }
                  />
                </Field>
              </div>
              <Field label="Description">
                <Textarea
                  rows={3}
                  placeholder="Key specifications, tax category, etc."
                  value={inventoryForm.description}
                  onChange={(event) =>
                    setInventoryForm((prev) => ({
                      ...prev,
                      description: event.target.value,
                    }))
                  }
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Unit Price (₹)">
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={inventoryForm.unitPrice}
                    onChange={(event) =>
                      setInventoryForm((prev) => ({
                        ...prev,
                        unitPrice: event.target.value,
                      }))
                    }
                  />
                </Field>
                <Field label="Reorder Point" description="Minimum qty before alert">
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    value={inventoryForm.reorderPoint}
                    onChange={(event) =>
                      setInventoryForm((prev) => ({
                        ...prev,
                        reorderPoint: event.target.value,
                      }))
                    }
                  />
                </Field>
                <Field label="Total Quantity" description="Auto-calculated">
                  <Input
                    value={distributionLines.reduce(
                      (acc, line) => acc + Number(line.quantity || 0),
                      0,
                    )}
                    disabled
                  />
                </Field>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-200">
                    Warehouse Distribution
                  </p>
                  <Button type="button" variant="ghost" onClick={addDistributionLine}>
                    <PlusIcon className="mr-2 h-4 w-4" />
                    Add Warehouse
                  </Button>
                </div>
                <div className="space-y-3">
                  {distributionLines.map((line, index) => (
                    <div
                      key={`distribution-${index}`}
                      className="grid gap-3 rounded-2xl border border-slate-800/60 bg-slate-900/60 p-4 sm:grid-cols-[1.2fr_0.8fr_40px]"
                    >
                      <Field label="Warehouse" required>
                        <Select
                          value={line.warehouseId}
                          onChange={(event) =>
                            updateDistribution(index, {
                              warehouseId: event.target.value,
                            })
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
                          min="0"
                          step="1"
                          value={line.quantity}
                          onChange={(event) =>
                            updateDistribution(index, {
                              quantity: event.target.value,
                            })
                          }
                        />
                      </Field>
                      <button
                        type="button"
                        onClick={() => removeDistributionLine(index)}
                        className="mt-6 flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-slate-300 transition hover:bg-rose-500 hover:text-white"
                        aria-label="Remove distribution"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  Stock alerts trigger below the reorder point and sync to the dashboard.
                </span>
                <Button type="submit">
                  {inventoryForm.id ? "Update Inventory" : "Save Inventory"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="Warehouse Management"
            subtitle="Define storage nodes for distribution tracking"
          />
          <CardContent className="space-y-4">
            <form className="space-y-4" onSubmit={handleWarehouseSubmit}>
              <Field label="Warehouse Name" required>
                <Input
                  placeholder="Central Depot - Bengaluru"
                  value={warehouseForm.name}
                  onChange={(event) =>
                    setWarehouseForm((prev) => ({ ...prev, name: event.target.value }))
                  }
                />
              </Field>
              <Field label="Location">
                <Input
                  placeholder="City, State"
                  value={warehouseForm.location}
                  onChange={(event) =>
                    setWarehouseForm((prev) => ({
                      ...prev,
                      location: event.target.value,
                    }))
                  }
                />
              </Field>
              <Field label="Capacity Notes">
                <Textarea
                  rows={2}
                  placeholder="Capacity, climate control, compliance notes..."
                  value={warehouseForm.capacity}
                  onChange={(event) =>
                    setWarehouseForm((prev) => ({
                      ...prev,
                      capacity: event.target.value,
                    }))
                  }
                />
              </Field>
              <div className="flex items-center justify-end gap-3">
                {warehouseForm.id && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setWarehouseForm(defaultWarehouse)}
                  >
                    Cancel
                  </Button>
                )}
                <Button type="submit">
                  {warehouseForm.id ? "Update Warehouse" : "Save Warehouse"}
                </Button>
              </div>
            </form>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-300">
                Active Warehouses
              </h3>
              <div className="max-h-72 space-y-2 overflow-y-auto pr-2">
                {warehouses.map((warehouse) => (
                  <div
                    key={warehouse.id}
                    className="flex items-center justify-between rounded-2xl border border-slate-800/60 bg-slate-900/60 px-3 py-2"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {warehouse.name}
                      </p>
                      <p className="text-xs text-slate-400">{warehouse.location}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        className="text-xs text-emerald-200"
                        onClick={() => setWarehouseForm(warehouse)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        className="text-xs text-rose-300"
                        onClick={() => deleteRecord("warehouses", warehouse.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader
          title="Inventory Register"
          subtitle="Real-time stock position by warehouse"
          action={
            <Input
              placeholder="Search SKU or item name"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-64"
            />
          }
        />
        <CardContent>
          <DataTable
            columns={[
              { key: "sku", header: "SKU" },
              { key: "name", header: "Item" },
              {
                key: "quantity",
                header: "Total Qty",
                render: (value) => Number(value ?? 0).toLocaleString("en-IN"),
              },
              {
                key: "unitPrice",
                header: "Unit Price",
                render: (value) =>
                  `₹${Number(value ?? 0).toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                  })}`,
              },
              {
                key: "distribution",
                header: "Warehouses",
                render: (value) => (
                  <div className="flex flex-wrap gap-1">
                    {value?.map((line, index) => {
                      const warehouse = warehouses.find(
                        (item) => item.id === line.warehouseId,
                      );
                      return (
                        <span
                          key={`${line.warehouseId}-${index}`}
                          className="rounded-full bg-slate-800/70 px-3 py-1 text-xs text-slate-200"
                        >
                          {warehouse?.name ?? "Unknown"}: {line.quantity}
                        </span>
                      );
                    })}
                  </div>
                ),
              },
              {
                key: "actions",
                header: "",
                render: (_, row) => (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      className="text-xs text-emerald-200"
                      onClick={() =>
                        setInventoryForm({
                          ...row,
                          distribution:
                            row.distribution?.length > 0
                              ? row.distribution
                              : [blankDistribution()],
                        })
                      }
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-xs text-rose-300"
                      onClick={() => deleteRecord("inventoryItems", row.id)}
                    >
                      Delete
                    </Button>
                  </div>
                ),
              },
            ]}
            data={inventory}
            emptyState="No inventory items registered."
          />
        </CardContent>
      </Card>
    </AppShell>
  );
}
