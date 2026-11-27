"use client";

import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  Search,
  Trash2,
  Edit,
  CheckCircle,
  XCircle,
  Loader2,
  AlertCircle,
  X,
  Users,
  Lock,
  Mail,
  User,
  Plus,
  Filter,
  CheckSquare,
  Square,
  ChevronDown,
} from "lucide-react";
import DashboardShell from "./DashboardShell";
import {
  createSubAdmin,
  updateSubAdmin,
  deleteSubAdmin,
  changeSubAdminStatus,
  changeSubAdminAccess,
  getSubAdminsClient,
  SubAdminData,
} from "../app/api/client/admin";
import { getCurrentUser, isGlobalAdmin, AuthUser } from "../app/utils/auth";

interface SubAdminsClientProps {
  initialSubAdmins?: any[];
}

export default function SubAdminsClient({
  initialSubAdmins = [],
}: SubAdminsClientProps) {
  const [subAdmins, setSubAdmins] = useState<any[]>(initialSubAdmins);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [selectedAdminId, setSelectedAdminId] = useState<string | null>(null);

  // Delete Confirm Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [adminToDelete, setAdminToDelete] = useState<any | null>(null);

  // Form State (Zoho CRM layout fields)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    status: "active",
    permissions: {
      manageLeads: true,
      viewReports: true,
      manageStages: false,
      exportData: false,
    },
  });

  useEffect(() => {
    setCurrentUser(getCurrentUser());
  }, []);

  const refreshList = async () => {
    try {
      setLoading(true);
      const res = await getSubAdminsClient();
      const list = Array.isArray(res)
        ? res
        : res?.subAdmins || res?.data || res?.users || [];
      setSubAdmins(list);
    } catch (err: any) {
      console.error("Failed to refresh sub-admins:", err);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (type: "success" | "error", message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleOpenCreate = () => {
    setModalMode("create");
    setSelectedAdminId(null);
    setFormData({
      name: "",
      email: "",
      password: "",
      phone: "",
      status: "active",
      permissions: {
        manageLeads: true,
        viewReports: true,
        manageStages: false,
        exportData: false,
      },
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (admin: any) => {
    setModalMode("edit");
    const id = admin._id || admin.id;
    setSelectedAdminId(id);
    setFormData({
      name: admin.name || "",
      email: admin.email || "",
      password: "",
      phone: admin.phone || "",
      status: admin.status || "active",
      permissions: {
        manageLeads: admin.permissions?.manageLeads ?? true,
        viewReports: admin.permissions?.viewReports ?? true,
        manageStages: admin.permissions?.manageStages ?? false,
        exportData: admin.permissions?.exportData ?? false,
      },
    });
    setIsModalOpen(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      showToast("error", "Name and email are required fields.");
      return;
    }

    if (modalMode === "create" && !formData.password.trim()) {
      showToast("error", "Password is required for new sub-admin.");
      return;
    }

    try {
      setActionLoading(true);

      if (modalMode === "create") {
        await createSubAdmin(formData as SubAdminData);
        showToast("success", `Sub-Admin ${formData.name} created successfully!`);
      } else if (selectedAdminId) {
        const payload: any = {
          name: formData.name,
          email: formData.email,
          status: formData.status,
          phone: formData.phone,
          permissions: formData.permissions,
        };
        if (formData.password.trim()) {
          payload.password = formData.password.trim();
        }
        await updateSubAdmin(selectedAdminId, payload);
        try {
          await changeSubAdminAccess(selectedAdminId, formData.permissions);
        } catch {
          // Handled if already updated
        }
        showToast("success", "Sub-Admin updated successfully!");
      }

      setIsModalOpen(false);
      await refreshList();
    } catch (err: any) {
      showToast("error", err.message || "Operation failed.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleStatus = async (admin: any) => {
    const id = admin._id || admin.id;
    const nextStatus = admin.status === "active" ? "inactive" : "active";

    try {
      await changeSubAdminStatus(id, nextStatus);
      showToast("success", `Status updated to ${nextStatus}.`);
      await refreshList();
    } catch (err: any) {
      showToast("error", err.message || "Failed to update status.");
    }
  };

  const handleOpenDelete = (admin: any) => {
    setAdminToDelete(admin);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!adminToDelete) return;
    const id = adminToDelete._id || adminToDelete.id;

    try {
      setActionLoading(true);
      await deleteSubAdmin(id);
      showToast("success", "Sub-Admin record deleted successfully.");
      setDeleteModalOpen(false);
      setAdminToDelete(null);
      await refreshList();
    } catch (err: any) {
      showToast("error", err.message || "Failed to delete sub-admin.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSelectAll = () => {
    if (selectedIds.length === filteredAdmins.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredAdmins.map((a) => a._id || a.id));
    }
  };

  const handleToggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredAdmins = subAdmins.filter((item) => {
    const matchesSearch =
      (item.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.email || "").toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalCount = subAdmins.length;
  const activeCount = subAdmins.filter((a) => a.status === "active").length;
  const isAdmin = isGlobalAdmin(currentUser);

  // If not Global Admin, restrict access
  if (currentUser && !isAdmin) {
    return (
      <DashboardShell title="Access Restricted">
        <div className="bg-white rounded border border-slate-200 p-8 text-center max-w-md mx-auto shadow-xs">
          <ShieldCheck className="w-10 h-10 text-amber-500 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-800">
            Permission Required
          </h2>
          <p className="text-xs text-slate-500 mt-2">
            You need Global Administrator permissions to manage User Admins.
          </p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="User Admins">
      <div className="p-4 space-y-3 font-sans text-xs">
        
        {/* Toast Notification */}
        {notification && (
          <div
            className={`p-3 rounded border flex items-center justify-between text-xs shadow-xs animate-fadeIn ${
              notification.type === "success"
                ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                : "bg-rose-50 border-rose-300 text-rose-800"
            }`}
          >
            <div className="flex items-center gap-2">
              {notification.type === "success" ? (
                <CheckCircle className="w-4 h-4 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600" />
              )}
              <span className="font-medium">{notification.message}</span>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Zoho CRM Top Action Bar */}
        <div className="bg-white rounded-md border border-slate-200 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <h2 className="text-[15px] font-bold text-slate-800 tracking-tight flex items-center gap-2">
              <span>All User Admins</span>
              <span className="text-[12px] font-normal text-slate-500">
                ({totalCount} records • {activeCount} active)
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            {/* Search Box */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search sub-admins..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded text-[13px] pl-8 pr-3 py-1.5 text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-none transition-colors w-44 sm:w-56"
              />
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white border border-slate-300 rounded text-[13px] px-2.5 py-1.5 text-slate-700 focus:outline-none focus:border-blue-600 cursor-pointer"
            >
              <option value="all">Status: All</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>

            {/* Zoho Blue "Create Sub-Admin" Button */}
            <button
              onClick={handleOpenCreate}
              className="px-4 py-1.5 rounded-md bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium text-[13.5px] shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Create Sub-Admin</span>
            </button>
          </div>
        </div>

        {/* Zoho CRM Data Table */}
        <div className="bg-white rounded-md border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto min-w-0">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-[#f8f9fb] border-b border-slate-200 text-[12.5px] font-semibold text-slate-700">
                  <th className="py-3 px-3.5 w-10">
                    <button
                      onClick={handleSelectAll}
                      className="text-slate-400 hover:text-slate-700 cursor-pointer flex items-center"
                    >
                      {selectedIds.length > 0 &&
                      selectedIds.length === filteredAdmins.length ? (
                        <CheckSquare className="w-4.5 h-4.5 text-blue-600" />
                      ) : (
                        <Square className="w-4.5 h-4.5" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-3.5">Sub-Admin Name</th>
                  <th className="py-3 px-3.5">Email Address</th>
                  <th className="py-3 px-3.5">Role</th>
                  <th className="py-3 px-3.5">Status</th>
                  <th className="py-3 px-3.5">Permissions</th>
                  <th className="py-3 px-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13.5px] text-slate-700">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-14 text-center text-slate-400">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />
                      <span className="text-[13px]">Loading sub-admins...</span>
                    </td>
                  </tr>
                ) : filteredAdmins.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-14 text-center text-slate-400">
                      <Users className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      <p className="font-semibold text-slate-700 text-[14px]">No sub-admin records found</p>
                      <p className="text-[12px] text-slate-400 mt-1">
                        Click "Create Sub-Admin" above to add a new administrator.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredAdmins.map((admin) => {
                    const id = admin._id || admin.id;
                    const isActive = admin.status === "active";
                    const isSelected = selectedIds.includes(id);

                    return (
                      <tr
                        key={id}
                        className={`hover:bg-[#f8fafc] transition-colors ${
                          isSelected ? "bg-blue-50/40" : ""
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-3 px-3.5">
                          <button
                            onClick={() => handleToggleSelectRow(id)}
                            className="text-slate-400 hover:text-slate-700 cursor-pointer flex items-center"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-4.5 h-4.5 text-blue-600" />
                            ) : (
                              <Square className="w-4.5 h-4.5" />
                            )}
                          </button>
                        </td>

                        {/* Name (Zoho CRM Blue Link) */}
                        <td className="py-3 px-3.5">
                          <span
                            onClick={() => handleOpenEdit(admin)}
                            className="text-blue-600 hover:text-blue-800 font-semibold hover:underline cursor-pointer text-[14px]"
                          >
                            {admin.name}
                          </span>
                        </td>

                        {/* Email */}
                        <td className="py-3 px-3.5 text-slate-600">
                          {admin.email}
                        </td>

                        {/* Role */}
                        <td className="py-3 px-3.5">
                          <span className="inline-block px-2.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[11.5px] font-medium border border-slate-200">
                            Sub-Admin
                          </span>
                        </td>

                        {/* Status Toggle */}
                        <td className="py-3 px-3.5">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(admin)}
                            title="Click to toggle status"
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                              isActive
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                                : "bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isActive ? "bg-emerald-500" : "bg-slate-400"
                              }`}
                            />
                            <span>{isActive ? "Active" : "Inactive"}</span>
                          </button>
                        </td>

                        {/* Permissions */}
                        <td className="py-2.5 px-3">
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {admin.permissions?.manageLeads && (
                              <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] border border-blue-200 font-medium">
                                Leads
                              </span>
                            )}
                            {admin.permissions?.viewReports && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] border border-slate-200">
                                Reports
                              </span>
                            )}
                            {admin.permissions?.manageStages && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] border border-slate-200">
                                Stages
                              </span>
                            )}
                            {admin.permissions?.exportData && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] border border-slate-200">
                                Export
                              </span>
                            )}
                            {!admin.permissions && (
                              <span className="text-slate-400 text-[10px]">Standard</span>
                            )}
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenEdit(admin)}
                              title="Edit Record"
                              className="p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors cursor-pointer"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleOpenDelete(admin)}
                              title="Delete Record"
                              className="p-1 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* ==================== ZOHO CRM CREATE / EDIT MODAL (REPLICA OF USER SCREENSHOT) ==================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => !actionLoading && setIsModalOpen(false)}
          />

          <div className="relative bg-white rounded-lg border border-slate-300 shadow-2xl max-w-4xl w-full z-10 animate-scaleUp overflow-hidden my-auto font-sans">
            
            {/* Zoho CRM Modal Header & Actions (Matching user screenshot top bar) */}
            <div className="px-6 py-3.5 border-b border-slate-200 flex items-center justify-between bg-white sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-800">
                  {modalMode === "create" ? "Create Sub-Admin" : "Edit Sub-Admin"}
                </h3>
                <span className="text-blue-600 text-xs hover:underline cursor-pointer">
                  Edit Page Layout
                </span>
              </div>

              {/* Zoho Top Right Buttons: Cancel, Save and New, Save */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={actionLoading}
                  className="px-3.5 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-normal rounded text-xs cursor-pointer transition-colors shadow-2xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmitForm}
                  disabled={actionLoading}
                  className="px-3.5 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-normal rounded text-xs cursor-pointer transition-colors shadow-2xs"
                >
                  Save and New
                </button>
                <button
                  type="button"
                  onClick={handleSubmitForm}
                  disabled={actionLoading}
                  className="px-4 py-1.5 rounded bg-[#1055eb] hover:bg-[#0c4ad1] text-white font-medium text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-75"
                >
                  {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save</span>
                </button>
              </div>
            </div>

            {/* Zoho CRM Form Body (2-Column Grid with Red Left Line for required fields) */}
            <form onSubmit={handleSubmitForm} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto text-xs">
              
              {/* Section 1: Sub-Admin Information */}
              <div>
                <h4 className="font-bold text-slate-800 text-xs mb-4 uppercase tracking-wider text-[11px] pb-1 border-b border-slate-100">
                  Sub-Admin Information
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 items-center">
                  
                  {/* Name (Required -> Red Left Border in Zoho CRM!) */}
                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-right text-slate-600 font-medium">
                      Full Name
                    </label>
                    <div className="col-span-2">
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                        placeholder="e.g. Vijay Sharma"
                        className="w-full bg-white border border-slate-300 border-l-[3px] border-l-red-500 rounded px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  {/* Email (Required -> Red Left Border) */}
                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-right text-slate-600 font-medium">
                      Email
                    </label>
                    <div className="col-span-2">
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) =>
                          setFormData({ ...formData, email: e.target.value })
                        }
                        placeholder="vijay@company.com"
                        className="w-full bg-white border border-slate-300 border-l-[3px] border-l-red-500 rounded px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  {/* Password (Required on create -> Red Left Border) */}
                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-right text-slate-600 font-medium">
                      Password
                    </label>
                    <div className="col-span-2">
                      <input
                        type="password"
                        required={modalMode === "create"}
                        value={formData.password}
                        onChange={(e) =>
                          setFormData({ ...formData, password: e.target.value })
                        }
                        placeholder={
                          modalMode === "create"
                            ? "Set password"
                            : "(Leave blank to keep current)"
                        }
                        className={`w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-600 ${
                          modalMode === "create"
                            ? "border-l-[3px] border-l-red-500"
                            : ""
                        }`}
                      />
                    </div>
                  </div>

                  {/* Status Dropdown (Zoho Style) */}
                  <div className="grid grid-cols-3 items-center gap-2">
                    <label className="text-right text-slate-600 font-medium">
                      Account Status
                    </label>
                    <div className="col-span-2 relative">
                      <select
                        value={formData.status}
                        onChange={(e) =>
                          setFormData({ ...formData, status: e.target.value })
                        }
                        className="w-full bg-white border border-slate-300 border-l-[3px] border-l-red-500 rounded px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer appearance-none"
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                </div>
              </div>

              {/* Section 2: Permissions & Role Assignment */}
              <div className="pt-2">
                <h4 className="font-bold text-slate-800 text-xs mb-4 uppercase tracking-wider text-[11px] pb-1 border-b border-slate-100">
                  Permissions & Access Control
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#f8f9fb] p-4 rounded border border-slate-200">
                  
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formData.permissions.manageLeads}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          permissions: {
                            ...formData.permissions,
                            manageLeads: e.target.checked,
                          },
                        })
                      }
                      className="accent-blue-600 w-4 h-4 rounded cursor-pointer"
                    />
                    <div>
                      <span className="font-semibold text-slate-800 block">
                        Manage Leads & Pipeline
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Create, view, and update customer leads and enquiries.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formData.permissions.viewReports}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          permissions: {
                            ...formData.permissions,
                            viewReports: e.target.checked,
                          },
                        })
                      }
                      className="accent-blue-600 w-4 h-4 rounded cursor-pointer"
                    />
                    <div>
                      <span className="font-semibold text-slate-800 block">
                        View Reports & Forecasts
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Access monthly targets, performance graphs, and metrics.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formData.permissions.manageStages}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          permissions: {
                            ...formData.permissions,
                            manageStages: e.target.checked,
                          },
                        })
                      }
                      className="accent-blue-600 w-4 h-4 rounded cursor-pointer"
                    />
                    <div>
                      <span className="font-semibold text-slate-800 block">
                        Manage Stages & Workqueues
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Reassign leads across proposals, won, and lost stages.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formData.permissions.exportData}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          permissions: {
                            ...formData.permissions,
                            exportData: e.target.checked,
                          },
                        })
                      }
                      className="accent-blue-600 w-4 h-4 rounded cursor-pointer"
                    />
                    <div>
                      <span className="font-semibold text-slate-800 block">
                        Export Data & CSV
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Download CRM reports and export lead lists.
                      </span>
                    </div>
                  </label>

                </div>
              </div>

              {/* Form Bottom Save Actions */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={actionLoading}
                  className="px-3.5 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-normal rounded text-xs cursor-pointer transition-colors shadow-2xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmitForm}
                  disabled={actionLoading}
                  className="px-3.5 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-normal rounded text-xs cursor-pointer transition-colors shadow-2xs"
                >
                  Save and New
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-1.5 rounded bg-[#1055eb] hover:bg-[#0c4ad1] text-white font-medium text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-75"
                >
                  {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ==================== DELETE CONFIRMATION MODAL ==================== */}
      {deleteModalOpen && adminToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => !actionLoading && setDeleteModalOpen(false)}
          />

          <div className="relative bg-white rounded-lg border border-slate-300 shadow-2xl max-w-sm w-full p-5 z-10 animate-scaleUp text-center space-y-3 font-sans">
            <Trash2 className="w-8 h-8 text-rose-500 mx-auto" />

            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Delete Sub-Admin Record?
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to delete{" "}
                <strong className="text-slate-700">{adminToDelete.name}</strong>?
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                disabled={actionLoading}
                className="px-4 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={actionLoading}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-75"
              >
                {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </DashboardShell>
  );
}
