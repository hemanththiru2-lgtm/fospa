"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  type AdminUser,
  changeAdminPassword,
  fetchAdminMe,
  fetchAdminSettings,
  updateAdminSetting,
} from "@/services/admin";
import { ApiError } from "@/services/api-client";

export default function AdminSettingsPage() {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [supportEmail, setSupportEmail] = useState("");
  const [supportPhone, setSupportPhone] = useState("");
  const [flatShippingFee, setFlatShippingFee] = useState("99");
  const [freeShippingThreshold, setFreeShippingThreshold] = useState("1499");
  const [announcementText, setAnnouncementText] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminMe().then(setAdmin).catch(() => {});
    fetchAdminSettings()
      .then((all) => {
        const info = all.store_info || {};
        setWhatsappNumber(String(info.whatsapp_number || ""));
        setSupportEmail(String(info.support_email || ""));
        setSupportPhone(String(info.support_phone || ""));
        setFlatShippingFee(String(info.flat_shipping_fee ?? 99));
        setFreeShippingThreshold(String(info.free_shipping_threshold ?? 1499));
        setAnnouncementText(String(info.announcement_text || ""));
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 403) {
          setError("Only super_admin can edit global store settings.");
        }
      });
  }, []);

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await updateAdminSetting("store_info", {
        brand_name: "FOSPA",
        whatsapp_number: whatsappNumber.trim(),
        support_email: supportEmail.trim(),
        support_phone: supportPhone.trim(),
        flat_shipping_fee: Number(flatShippingFee),
        free_shipping_threshold: Number(freeShippingThreshold),
        announcement_text: announcementText.trim(),
      });
      setFeedback("Store settings updated.");
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Failed to save store settings.");
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await changeAdminPassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setFeedback("Admin password updated.");
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Failed to update password.");
    }
  };

  return (
    <AdminShell>
      <div className="max-w-3xl space-y-8">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
            Store Configuration &amp; Account
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-normal mt-1">Settings</h1>
        </div>

        {error && (
          <p className="text-xs text-[var(--accent-danger)] bg-[#fdf2f2] border border-[#f5c2c2] p-3">
            {error}
          </p>
        )}
        {feedback && (
          <p className="text-xs border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
            {feedback}
          </p>
        )}

        {admin && (
          <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-2 text-sm">
            <h2 className="text-xs uppercase tracking-[0.16em] font-semibold pb-2 border-b border-[var(--border-hairline)]">
              Admin Profile
            </h2>
            <p>
              <strong>Name:</strong> {admin.fullName}
            </p>
            <p>
              <strong>Email:</strong> {admin.email}
            </p>
            <p>
              <strong>Role:</strong> {admin.role}
            </p>
          </section>
        )}

        <form
          onSubmit={handleSaveStore}
          className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4"
        >
          <h2 className="text-xs uppercase tracking-[0.16em] font-semibold pb-2 border-b border-[var(--border-hairline)]">
            Store &amp; WhatsApp Configuration
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                WhatsApp Business Number
              </label>
              <input
                type="text"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="919876543210"
                className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                Support Phone
              </label>
              <input
                type="text"
                value={supportPhone}
                onChange={(e) => setSupportPhone(e.target.value)}
                className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                Support Email
              </label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                Flat Shipping Fee (₹)
              </label>
              <input
                type="number"
                min="0"
                value={flatShippingFee}
                onChange={(e) => setFlatShippingFee(e.target.value)}
                className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                Free Shipping Threshold (₹)
              </label>
              <input
                type="number"
                min="0"
                value={freeShippingThreshold}
                onChange={(e) => setFreeShippingThreshold(e.target.value)}
                className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-[0.12em] mb-1">
              Announcement Bar Copy
            </label>
            <input
              type="text"
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.14em] font-semibold"
          >
            Save Store Settings
          </button>
        </form>

        <form
          onSubmit={handlePasswordChange}
          className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4"
        >
          <h2 className="text-xs uppercase tracking-[0.16em] font-semibold pb-2 border-b border-[var(--border-hairline)]">
            Change Password
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 border border-[var(--ink-primary)] text-xs uppercase tracking-[0.14em] font-semibold hover:bg-[var(--ink-primary)] hover:text-[var(--bg-canvas)] transition-colors"
          >
            Update Password
          </button>
        </form>
      </div>
    </AdminShell>
  );
}
