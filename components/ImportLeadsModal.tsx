"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Upload,
  Download,
  FileSpreadsheet,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  User,
  ArrowRight,
  FileCheck,
} from "lucide-react";
import { AdminAssignee, LEAD_STATUSES, importLeadsClient } from "../app/api/client/leads";
import { AuthUser } from "../app/utils/auth";
import {
  parseCsvText,
  mapCsvRowToLeadPayload,
  downloadCsvFile,
  SAMPLE_LEADS_CSV,
} from "../utils/csv";

interface ImportLeadsModalProps {
  isOpen: boolean;
  onClose: () => void;
  admins: AdminAssignee[];
  currentUser: AuthUser | null;
  onSuccess: (count: number) => void;
}

export default function ImportLeadsModal({
  isOpen,
  onClose,
  admins,
  currentUser,
  onSuccess,
}: ImportLeadsModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Parsed CSV state
  const [parsedHeaders, setParsedHeaders] = useState<string[]>([]);
  const [parsedRows, setParsedRows] = useState<Record<string, string>[]>([]);
  const [previewLeads, setPreviewLeads] = useState<any[]>([]);

  // Import options
  const defaultOwnerId =
    currentUser?.id ||
    currentUser?._id ||
    (admins.length > 0 ? admins[0].id : "");
  const [selectedOwnerId, setSelectedOwnerId] = useState<string>(defaultOwnerId);
  const [defaultStatus, setDefaultStatus] = useState<string>("Not Contacted");

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setFile(null);
      setParsedHeaders([]);
      setParsedRows([]);
      setPreviewLeads([]);
      setErrorMessage(null);
      setImporting(false);
      setSelectedOwnerId(
        currentUser?.id ||
          currentUser?._id ||
          (admins.length > 0 ? admins[0].id : "")
      );
    }
  }, [isOpen, currentUser, admins]);

  if (!isOpen) return null;

  // Process chosen CSV file
  const handleProcessFile = (selectedFile: File) => {
    if (!selectedFile.name.toLowerCase().endsWith(".csv")) {
      setErrorMessage("Please select a valid .csv file.");
      return;
    }

    setFile(selectedFile);
    setErrorMessage(null);
    setParsing(true);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        if (!text) {
          setErrorMessage("The selected file is empty.");
          setParsing(false);
          return;
        }

        const { headers, rows } = parseCsvText(text);
        if (headers.length === 0 || rows.length === 0) {
          setErrorMessage("No valid data rows found in the CSV file.");
          setParsing(false);
          return;
        }

        setParsedHeaders(headers);
        setParsedRows(rows);

        // Map first 5 rows for live preview
        const preview = rows.slice(0, 5).map((row) =>
          mapCsvRowToLeadPayload(row, selectedOwnerId)
        );
        setPreviewLeads(preview);
      } catch (err: any) {
        console.error("CSV parse error:", err);
        setErrorMessage("Failed to parse CSV file. Please check file format.");
      } finally {
        setParsing(false);
      }
    };

    reader.onerror = () => {
      setErrorMessage("Error reading file.");
      setParsing(false);
    };

    reader.readAsText(selectedFile);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleProcessFile(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  // Submit and Import
  const handleExecuteImport = async () => {
    if (parsedRows.length === 0) {
      setErrorMessage("No rows to import.");
      return;
    }

    setImporting(true);
    setErrorMessage(null);

    try {
      const allMapped = parsedRows.map((row) => {
        const mapped = mapCsvRowToLeadPayload(row, selectedOwnerId);
        if (!mapped.leadStatus || mapped.leadStatus === "Not Reachable" || mapped.leadStatus === "Not Contacted") {
          mapped.leadStatus = defaultStatus;
        }
        return mapped;
      });

      const res = await importLeadsClient(allMapped, selectedOwnerId);
      onSuccess(res.importedCount);
      onClose();
    } catch (err: any) {
      console.error("Import failed:", err);
      setErrorMessage(err.message || "Failed to import leads. Please verify fields and try again.");
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadTemplate = () => {
    downloadCsvFile("sample_leads_template.csv", SAMPLE_LEADS_CSV);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
        onClick={() => !importing && onClose()}
      />

      {/* Modal Dialog */}
      <div className="relative bg-white rounded-xl border border-slate-200 shadow-2xl max-w-2xl w-full p-5 sm:p-6 z-10 animate-scaleUp max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-[#1976d2] shrink-0 shadow-2xs">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-[15px] font-bold text-slate-800 leading-tight">
                Import Leads from CSV
              </h3>
              <p className="text-[12px] text-slate-500 mt-0.5">
                Upload your spreadsheet to create and assign multiple leads at once.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={importing}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sample Template Helper Banner */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3 mb-4 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-600 min-w-0">
            <FileCheck className="w-4 h-4 text-blue-600 shrink-0" />
            <span className="truncate">
              Need the recommended column headers?
            </span>
          </div>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="text-[#1976d2] hover:text-[#1565c0] font-medium flex items-center gap-1.5 shrink-0 hover:underline cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Sample CSV
          </button>
        </div>

        {/* Error Notification */}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="flex-1">{errorMessage}</span>
          </div>
        )}

        {/* File Dropzone */}
        {!file ? (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
              isDragOver
                ? "border-[#1976d2] bg-blue-50/30"
                : "border-slate-300 hover:border-[#1976d2] bg-white hover:bg-slate-50/50"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleProcessFile(e.target.files[0]);
                }
              }}
            />
            <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-500 mb-3">
              <Upload className="w-6 h-6 stroke-[1.75]" />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              Click to upload or drag & drop CSV file
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Supports .csv files with standard comma-separated fields
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* File info bar */}
            <div className="p-3 bg-white rounded-lg border border-slate-200 flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-200">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">
                    {file.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {(file.size / 1024).toFixed(1)} KB &bull;{" "}
                    <span className="font-semibold text-blue-700">
                      {parsedRows.length} records detected
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setParsedRows([]);
                  setPreviewLeads([]);
                }}
                disabled={importing}
                className="text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer px-2 py-1"
              >
                Change file
              </button>
            </div>

            {/* Options Row: Lead Owner & Default Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50/70 rounded-lg border border-slate-200">
              <div>
                <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">
                  Default Lead Owner
                </label>
                <select
                  value={selectedOwnerId}
                  onChange={(e) => setSelectedOwnerId(e.target.value)}
                  disabled={importing}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-[#1976d2] focus:ring-1 focus:ring-blue-100"
                >
                  {admins.map((adm) => (
                    <option key={adm.id} value={adm.id}>
                      {adm.label || adm.name}
                    </option>
                  ))}
                </select>
                <p className="text-[10.5px] text-slate-400 mt-0.5">
                  Assigned if CSV has no owner specified.
                </p>
              </div>

              <div>
                <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">
                  Default Lead Status
                </label>
                <select
                  value={defaultStatus}
                  onChange={(e) => setDefaultStatus(e.target.value)}
                  disabled={importing}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-[#1976d2] focus:ring-1 focus:ring-blue-100"
                >
                  {LEAD_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
                <p className="text-[10.5px] text-slate-400 mt-0.5">
                  Assigned if row status is empty or unknown.
                </p>
              </div>
            </div>

            {/* Live Data Preview */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11.5px] font-semibold text-slate-700">
                  Data Preview (First {Math.min(5, parsedRows.length)} rows)
                </span>
                <span className="text-[10.5px] text-slate-400">
                  Total {parsedRows.length} rows to import
                </span>
              </div>
              <div className="border border-slate-200 rounded-lg overflow-x-auto max-h-48 bg-white shadow-2xs">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Name</th>
                      <th className="px-3 py-2">Email</th>
                      <th className="px-3 py-2">Phone</th>
                      <th className="px-3 py-2">Company</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 text-[11.5px]">
                    {previewLeads.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="px-3 py-2 text-slate-400 font-mono text-[10px]">
                          {idx + 1}
                        </td>
                        <td className="px-3 py-2 font-medium text-slate-900">
                          {`${item.firstName || ""} ${item.lastName || ""}`.trim() || item.name || "—"}
                        </td>
                        <td className="px-3 py-2 text-slate-600">
                          {item.email || "—"}
                        </td>
                        <td className="px-3 py-2 text-slate-600">
                          {item.phoneNumber || item.phone || "—"}
                        </td>
                        <td className="px-3 py-2 text-slate-600">
                          {item.company || "—"}
                        </td>
                        <td className="px-3 py-2">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-700">
                            {item.leadStatus || defaultStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100 mt-5">
          <button
            type="button"
            onClick={onClose}
            disabled={importing}
            className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium rounded-md text-xs transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleExecuteImport}
            disabled={!file || parsedRows.length === 0 || importing || parsing}
            className="px-4 py-2 rounded-md bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {importing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Importing Leads...</span>
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {parsedRows.length > 0
                    ? `Import ${parsedRows.length} Leads`
                    : "Import Leads"}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
