"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { storeConfig } from "@/lib/config";
import {
  type AdminUser,
  changeAdminPassword,
  fetchAdminMe,
  fetchAdminSettings,
  updateAdminProfile,
  updateAdminSetting,
} from "@/services/admin";
import { ApiError } from "@/services/api-client";

export default function AdminSettingsPage() {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");

  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [supportEmail, setSupportEmail] = useState("");
  const [supportPhone, setSupportPhone] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [instagramHandle, setInstagramHandle] = useState("");
  const [flatShippingFee, setFlatShippingFee] = useState("99");
  const [freeShippingThreshold, setFreeShippingThreshold] = useState("1499");
  const [announcementText, setAnnouncementText] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminMe()
      .then((me) => {
        setAdmin(me);
        setAdminName(me.fullName || "");
        setAdminEmail(me.email || "");
      })
      .catch(() => {});

    fetchAdminSettings()
      .then((all) => {
        const info = all.store_info || {};
        setWhatsappNumber(String(info.whatsapp_number || storeConfig.whatsappNumber));
        setSupportEmail(String(info.support_email || storeConfig.supportEmail));
        setSupportPhone(String(info.support_phone || storeConfig.supportPhone));
        setBusinessAddress(String(info.business_address || storeConfig.businessAddress));
        setInstagramHandle(String(info.instagram_handle || storeConfig.instagramHandle));
        setFlatShippingFee(String(info.flat_shipping_fee ?? storeConfig.shipping.flatFee));
        setFreeShippingThreshold(
          String(info.free_shipping_threshold ?? storeConfig.shipping.freeThreshold)
        );
        setAnnouncementText(String(info.announcement_text || ""));
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 403) {
          setError("Only super_admin can edit global store settings.");
        }
      });
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      const updated = await updateAdminProfile({
        email: adminEmail.trim(),
        fullName: adminName.trim(),
      });
      setAdmin(updated);
      setFeedback("Admin profile & login email updated.");
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Failed to update admin profile.");
    }
  };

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
        business_address: businessAddress.trim(),
        instagram_handle: instagramHandle.trim(),
        flat_shipping_fee: Number(flatShippingFee),
        free_shipping_threshold: Number(freeShippingThreshold),
        announcement_text: announcementText.trim(),
      });
      setFeedback("Store contact, WhatsApp, address & shipping settings saved.");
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
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#141414]">
            Settings
          </h1>
          <p className="text-xs sm:text-sm text-[#6b7280] mt-0.5">
            Manage store contact details, WhatsApp, address, and admin credentials
          </p>
        </div>

        {error && (
          <p className="text-xs text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-lg p-3">
            {error}
          </p>
        )}
        {feedback && (
          <p className="text-xs text-[#15803d] bg-[#f0fdf4] border border-[#bbf7d0] rounded-lg p-3">
            {feedback}
          </p>
        )}

        {/* Store Contact, Address & WhatsApp Configuration */}
        <form
          onSubmit={handleSaveStore}
          className="bg-white border border-[#e5e7eb] rounded-xl p-6 space-y-4"
        >
          <h2 className="text-sm font-semibold text-[#141414] pb-2 border-b border-[#e5e7eb]">
            Store Contact, Address &amp; WhatsApp
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#4b5563] mb-1">
                WhatsApp Number (for Orders)
              </label>
              <input
                type="text"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="6383387473"
                className="w-full border border-[#e5e7eb] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#4b5563] mb-1">
                Display Support Phone
              </label>
              <input
                type="text"
                value={supportPhone}
                onChange={(e) => setSupportPhone(e.target.value)}
                placeholder="63833 87473"
                className="w-full border border-[#e5e7eb] rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#4b5563] mb-1">
                Store Support Email / Gmail
              </label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="w-full border border-[#e5e7eb] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#4b5563] mb-1">
                Instagram Handle
              </label>
              <input
                type="text"
                value={instagramHandle}
                onChange={(e) => setInstagramHandle(e.target.value)}
                placeholder="@fospa.official"
                className="w-full border border-[#e5e7eb] rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#4b5563] mb-1">
              Business / Atelier Address
            </label>
            <textarea
              rows={2}
              value={businessAddress}
              onChange={(e) => setBusinessAddress(e.target.value)}
              placeholder="Street, City, State - Pincode, India"
              className="w-full border border-[#e5e7eb] rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#4b5563] mb-1">
                Flat Shipping Fee (₹)
              </label>
              <input
                type="number"
                min="0"
                value={flatShippingFee}
                onChange={(e) => setFlatShippingFee(e.target.value)}
                className="w-full border border-[#e5e7eb] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#4b5563] mb-1">
                Free Shipping Threshold (₹)
              </label>
              <input
                type="number"
                min="0"
                value={freeShippingThreshold}
                onChange={(e) => setFreeShippingThreshold(e.target.value)}
                className="w-full border border-[#e5e7eb] rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#4b5563] mb-1">
              Announcement Bar Copy
            </label>
            <input
              type="text"
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              className="w-full border border-[#e5e7eb] rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-[#f97316] text-white text-xs font-semibold hover:bg-[#ea580c] transition-colors"
          >
            Save Store Settings
          </button>
        </form>

        {/* Admin Profile & Login Email */}
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-[#e5e7eb] rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-2 border-b border-[#e5e7eb]">
            <h2 className="text-sm font-semibold text-[#141414]">
              Admin Account &amp; Login Gmail
            </h2>
            {admin && (
              <span className="text-[11px] text-[#6b7280] uppercase">
                Role: {admin.role}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#4b5563] mb-1">
                Admin Full Name
              </label>
              <input
                type="text"
                required
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                className="w-full border border-[#e5e7eb] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#4b5563] mb-1">
                Admin Login Email / Gmail
              </label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                className="w-full border border-[#e5e7eb] rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-[#141414] text-white text-xs font-semibold hover:opacity-90"
          >
            Update Admin Profile
          </button>
        </form>

        {/* Change Password */}
        <form
          onSubmit={handlePasswordChange}
          className="bg-white border border-[#e5e7eb] rounded-xl p-6 space-y-4"
        >
          <h2 className="text-sm font-semibold text-[#141414] pb-2 border-b border-[#e5e7eb]">
            Change Admin Password
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#4b5563] mb-1">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full border border-[#e5e7eb] rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#4b5563] mb-1">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full border border-[#e5e7eb] rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg border border-[#141414] text-xs font-semibold hover:bg-[#141414] hover:text-white transition-colors"
          >
            Update Password
          </button>
        </form>
      </div>
    </AdminShell>
  );
}
