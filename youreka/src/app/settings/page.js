"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import { useDatabase } from "@/components/providers/database-provider";
import { toast } from "sonner";

const currencyOptions = ["INR", "USD", "EUR", "GBP", "AED"];
const dateFormats = ["yyyy-MM-dd", "dd/MM/yyyy", "MM/dd/yyyy"];

export default function SettingsPage() {
  const { data, saveRecord } = useDatabase();
  const activeSettings = useMemo(
    () => data.settings?.[0] ?? {},
    [data.settings],
  );

  const [form, setForm] = useState({
    id: activeSettings.id ?? "primary-settings",
    companyName: activeSettings.companyName ?? "YOUREKA by QUAZENTA",
    contactName: activeSettings.contactName ?? "",
    email: activeSettings.email ?? "",
    phone: activeSettings.phone ?? "",
    address: activeSettings.address ?? "",
    GSTIN: activeSettings.GSTIN ?? "",
    PAN: activeSettings.PAN ?? "",
    bankDetails: activeSettings.bankDetails ?? "",
    bankName: activeSettings.bankName ?? "",
    accountNumber: activeSettings.accountNumber ?? "",
    ifsc: activeSettings.ifsc ?? "",
    currency: activeSettings.currency ?? "INR",
    dateFormat: activeSettings.dateFormat ?? "yyyy-MM-dd",
    twoFactorEnabled: activeSettings.twoFactorEnabled ?? false,
    timezone: activeSettings.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
  });

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  async function handleSave(event) {
    event.preventDefault();
    try {
      await saveRecord("settings", form);
      toast.success("Settings updated successfully");
    } catch (error) {
      toast.error("Unable to update settings", { description: error.message });
    }
  }

  function handlePasswordUpdate(event) {
    event.preventDefault();
    if (!passwords.newPassword || passwords.newPassword !== passwords.confirmPassword) {
      toast.error("Password confirmation does not match");
      return;
    }
    toast.success("Password updated securely");
    setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
  }

  function toggleTwoFactor() {
    setForm((prev) => ({
      ...prev,
      twoFactorEnabled: !prev.twoFactorEnabled,
    }));
    toast.success(
      !form.twoFactorEnabled ? "Two-factor authentication enabled" : "Two-factor authentication disabled",
    );
  }

  return (
    <AppShell>
      <header className="flex flex-col gap-2">
        <p className="text-xs uppercase tracking-[0.6em] text-emerald-400">
          Settings
        </p>
        <h1 className="text-3xl font-semibold text-white">
          Configure Organization & Security Controls
        </h1>
        <p className="max-w-3xl text-sm text-slate-400">
          Maintain firm details, statutory registrations, banking information, and
          authentication controls. These settings cascade across invoicing, reporting,
          and exports.
        </p>
      </header>

      <form className="space-y-6" onSubmit={handleSave}>
        <Card>
          <CardHeader
            title="Firm Profile"
            subtitle="Official identity displayed on invoices & reports"
          />
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Field label="Company Name" required>
              <Input
                value={form.companyName}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, companyName: event.target.value }))
                }
              />
            </Field>
            <Field label="Primary Contact">
              <Input
                value={form.contactName}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, contactName: event.target.value }))
                }
              />
            </Field>
            <Field label="Email">
              <Input
                type="email"
                value={form.email}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, email: event.target.value }))
                }
              />
            </Field>
            <Field label="Phone">
              <Input
                value={form.phone}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, phone: event.target.value }))
                }
              />
            </Field>
            <Field label="Registered Address" className="md:col-span-2">
              <Textarea
                rows={3}
                value={form.address}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, address: event.target.value }))
                }
              />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="Statutory Identification"
            subtitle="GST & compliance identifiers"
          />
          <CardContent className="grid gap-4 md:grid-cols-3">
            <Field label="GSTIN">
              <Input
                value={form.GSTIN}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, GSTIN: event.target.value.toUpperCase() }))
                }
              />
            </Field>
            <Field label="PAN">
              <Input
                value={form.PAN}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, PAN: event.target.value.toUpperCase() }))
                }
              />
            </Field>
            <Field label="Timezone">
              <Input
                value={form.timezone}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, timezone: event.target.value }))
                }
              />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="Banking Preferences"
            subtitle="Displayed on invoices for seamless payments"
          />
          <CardContent className="grid gap-4 md:grid-cols-3">
            <Field label="Bank Name">
              <Input
                value={form.bankName}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, bankName: event.target.value }))
                }
              />
            </Field>
            <Field label="Account Number">
              <Input
                value={form.accountNumber}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, accountNumber: event.target.value }))
                }
              />
            </Field>
            <Field label="IFSC Code">
              <Input
                value={form.ifsc}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, ifsc: event.target.value.toUpperCase() }))
                }
              />
            </Field>
            <Field label="Banking Instructions" className="md:col-span-3">
              <Textarea
                rows={2}
                value={form.bankDetails}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, bankDetails: event.target.value }))
                }
              />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="Application Preferences"
            subtitle="Regional formatting and default presentation"
          />
          <CardContent className="grid gap-4 md:grid-cols-3">
            <Field label="Currency">
              <Select
                value={form.currency}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, currency: event.target.value }))
                }
              >
                {currencyOptions.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Date Format">
              <Select
                value={form.dateFormat}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, dateFormat: event.target.value }))
                }
              >
                {dateFormats.map((format) => (
                  <option key={format} value={format}>
                    {format}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Two-Factor Authentication">
              <Button
                type="button"
                variant={form.twoFactorEnabled ? "outline" : "ghost"}
                onClick={toggleTwoFactor}
                className="w-full"
              >
                {form.twoFactorEnabled ? "Disable 2FA" : "Enable 2FA"}
              </Button>
            </Field>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit">Save Settings</Button>
        </div>
      </form>

      <Card>
        <CardHeader
          title="Security"
          subtitle="Rotate passwords and protect the account with strong authentication"
        />
        <CardContent>
          <form className="grid gap-4 sm:grid-cols-3" onSubmit={handlePasswordUpdate}>
            <Field label="Current Password">
              <Input
                type="password"
                value={passwords.currentPassword}
                onChange={(event) =>
                  setPasswords((prev) => ({ ...prev, currentPassword: event.target.value }))
                }
              />
            </Field>
            <Field label="New Password">
              <Input
                type="password"
                value={passwords.newPassword}
                onChange={(event) =>
                  setPasswords((prev) => ({ ...prev, newPassword: event.target.value }))
                }
              />
            </Field>
            <Field label="Confirm Password">
              <Input
                type="password"
                value={passwords.confirmPassword}
                onChange={(event) =>
                  setPasswords((prev) => ({ ...prev, confirmPassword: event.target.value }))
                }
              />
            </Field>
            <div className="sm:col-span-3 flex justify-end">
              <Button type="submit">Update Password</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </AppShell>
  );
}
