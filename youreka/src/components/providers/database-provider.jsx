'use client';

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { differenceInDays, parseISO } from "date-fns";
import { v4 as uuid } from "uuid";
import {
  STORES,
  getAllData,
  getDB,
  remove,
  resetDatabase,
  upsert,
} from "../../lib/db.js";

const DatabaseContext = createContext(null);

const defaultSettings = {
  id: "primary-settings",
  companyName: "YOUREKA by QUAZENTA",
  currency: "INR",
  dateFormat: "yyyy-MM-dd",
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  address: "",
  GSTIN: "",
  bankDetails: "",
  twoFactorEnabled: false,
  defaultAccounts: {
    sales: "sales",
    purchases: "purchases",
    receivables: "accounts-receivable",
    payables: "accounts-payable",
  },
};

const initialState = Object.values(STORES).reduce(
  (acc, store) => ({ ...acc, [store]: [] }),
  {},
);

async function ensureSettings() {
  const db = await getDB();
  const existing = await db.get(STORES.settings, defaultSettings.id);
  if (!existing) {
    await upsert(STORES.settings, defaultSettings);
  }
}

export function DatabaseProvider({ children }) {
  const [state, setState] = useState(initialState);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      await ensureSettings();
      const snapshot = await getAllData();
      setState(snapshot);
      setReady(true);
    })();
  }, []);

  const api = {
    ready,
    data: state,
    async refresh() {
      const snapshot = await getAllData();
      setState(snapshot);
    },
    async saveRecord(store, record) {
      const timestamp = new Date().toISOString();
      const payload = {
        ...record,
        createdAt: record.createdAt ?? timestamp,
        updatedAt: timestamp,
      };
      const saved = await upsert(store, payload);
      setState((prev) => {
        const exists = prev[store].some((item) => item.id === saved.id);
        const updatedList = exists
          ? prev[store].map((item) => (item.id === saved.id ? saved : item))
          : [...prev[store], saved];
        return { ...prev, [store]: updatedList };
      });
      return saved;
    },
    async deleteRecord(store, id) {
      await remove(store, id);
      setState((prev) => ({
        ...prev,
        [store]: prev[store].filter((item) => item.id !== id),
      }));
    },
    async recordJournalEntry(entry) {
      const lines = entry.lines.map((line, idx) => ({
        ...line,
        id: line.id ?? `${entry.reference ?? uuid().slice(0, 8)}-${idx}`,
        debit: Number(line.debit || 0),
        credit: Number(line.credit || 0),
      }));
      const debit = lines.reduce((acc, line) => acc + line.debit, 0);
      const credit = lines.reduce((acc, line) => acc + line.credit, 0);
      if (debit !== credit) {
        throw new Error("Journal entry must balance (Debit = Credit).");
      }
      const payload = {
        ...entry,
        lines,
        date: entry.date ?? new Date().toISOString(),
        reference: entry.reference ?? `JR-${uuid().slice(0, 8)}`,
      };
      return api.saveRecord(STORES.journalEntries, payload);
    },
    async recordInvoice(invoice) {
      const normalizedItems = invoice.items.map((item) => ({
        ...item,
        quantity: Number(item.quantity) || 0,
        unitPrice: Number(item.unitPrice) || 0,
        discount: Number(item.discount) || 0,
        taxRate: Number(item.taxRate) || 0,
      }));

      const subTotal = normalizedItems.reduce(
        (acc, item) => acc + item.quantity * item.unitPrice,
        0,
      );
      const discountTotal = normalizedItems.reduce(
        (acc, item) =>
          acc +
          (item.quantity * item.unitPrice * Number(item.discount || 0)) / 100,
        0,
      );
      const taxable = subTotal - discountTotal;
      const taxTotal = normalizedItems.reduce((acc, item) => {
        const base =
          item.quantity * item.unitPrice -
          (item.quantity * item.unitPrice * Number(item.discount || 0)) / 100;
        return acc + (base * Number(item.taxRate || 0)) / 100;
      }, 0);
      const grandTotal = taxable + taxTotal;

      const payload = {
        ...invoice,
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber ?? `INV-${uuid().slice(0, 8)}`,
        date: invoice.date ?? new Date().toISOString(),
        items: normalizedItems,
        summary: {
          subTotal,
          discountTotal,
          taxTotal,
          grandTotal,
        },
      };

      const savedInvoice = await api.saveRecord(STORES.invoices, payload);

      await api.recordJournalEntry({
        date: payload.date,
        reference: payload.invoiceNumber,
        narration: `Invoice raised for ${invoice.partyName}`,
        lines: [
          {
            accountId: "accounts-receivable",
            accountName: "Accounts Receivable",
            debit: grandTotal,
            credit: 0,
          },
          {
            accountId: "sales",
            accountName: "Sales",
            debit: 0,
            credit: taxable,
          },
          taxTotal
            ? {
                accountId: "tax-payable",
                accountName: "Tax Payable",
                debit: 0,
                credit: taxTotal,
              }
            : null,
        ].filter(Boolean),
      });

      const now = new Date().toISOString();

      const updatedInventory = state[STORES.inventoryItems].map((inventoryItem) => {
        const relatedLines = normalizedItems.filter(
          (line) => line.inventoryId === inventoryItem.id,
        );
        if (relatedLines.length === 0) {
          return inventoryItem;
        }

        let distribution = inventoryItem.distribution ?? [];
        if (distribution.length === 0) {
          distribution = [
            {
              warehouseId: relatedLines[0]?.warehouseId ?? "primary-warehouse",
              quantity: Number(inventoryItem.quantity || 0),
            },
          ];
        } else {
          distribution = distribution.map((entry) => ({ ...entry }));
        }

        relatedLines.forEach((line) => {
          const target = distribution.find(
            (entry) => entry.warehouseId === line.warehouseId,
          );
          if (target) {
            target.quantity = Math.max(
              0,
              Number(target.quantity || 0) - Number(line.quantity || 0),
            );
          }
        });

        const filtered = distribution.filter((entry) => Number(entry.quantity) > 0);
        const totalQuantity = filtered.reduce(
          (acc, entry) => acc + Number(entry.quantity || 0),
          0,
        );

        return {
          ...inventoryItem,
          distribution: filtered,
          quantity: totalQuantity,
          updatedAt: now,
        };
      });

      await Promise.all(
        updatedInventory.map((item) => upsert(STORES.inventoryItems, item)),
      );

      setState((prev) => ({
        ...prev,
        [STORES.inventoryItems]: updatedInventory,
      }));

      return savedInvoice;
    },
    async reset() {
      await resetDatabase();
      const snapshot = await getAllData();
      setState(snapshot);
    },
    getReorderAlerts() {
      return state[STORES.inventoryItems].filter((item) => {
        const total =
          item.distribution?.reduce(
            (acc, entry) => acc + Number(entry.quantity || 0),
            0,
          ) ?? Number(item.quantity || 0);
        return (
          Number(item.reorderPoint || 0) > 0 &&
          total <= Number(item.reorderPoint || 0)
        );
      });
    },
    getAgingReport() {
      const today = new Date();
      const invoices = state[STORES.invoices] ?? [];
      const buckets = [
        { label: "0-30 days", from: 0, to: 30, total: 0 },
        { label: "31-60 days", from: 31, to: 60, total: 0 },
        { label: "61-90 days", from: 61, to: 90, total: 0 },
        { label: "90+ days", from: 91, to: Infinity, total: 0 },
      ];
      invoices.forEach((invoice) => {
        if (!invoice.date) return;
        const age = differenceInDays(today, parseISO(invoice.date));
        const bucket = buckets.find((range) => age >= range.from && age <= range.to);
        if (bucket) {
          bucket.total += invoice.summary?.grandTotal ?? 0;
        } else {
          buckets[buckets.length - 1].total += invoice.summary?.grandTotal ?? 0;
        }
      });
      return buckets;
    },
  };

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="space-y-3 text-center">
          <div className="mx-auto h-16 w-16 animate-spin rounded-full border-4 border-emerald-500/60 border-t-transparent" />
          <p className="uppercase tracking-[0.4em] text-sm text-emerald-200">
            Synchronizing Ledgers
          </p>
        </div>
      </div>
    );
  }

  return <DatabaseContext.Provider value={api}>{children}</DatabaseContext.Provider>;
}

export function useDatabase() {
  const context = useContext(DatabaseContext);
  if (!context) {
    throw new Error("useDatabase must be used within DatabaseProvider");
  }
  return context;
}
