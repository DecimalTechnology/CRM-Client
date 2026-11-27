"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Search, Loader2, X, User, ChevronDown, Check, Building2, Phone, Mail } from "lucide-react";
import { getLeadsClient, Lead } from "../app/api/client/leads";
import { getContactsClient, Contact } from "../app/api/client/contacts";
import { getDeals, Deal } from "../app/api/client/salesForecast";

export interface SelectedEntityData {
  id: string;
  name: string;
  company?: string;
  email?: string;
  phone?: string;
  status?: string;
  raw?: any;
}

interface ZohoRelatedEntitySearchProps {
  entityType: "Lead" | "Contact" | "Deal" | "Others" | "Account" | "General" | "None" | string;
  value: string;
  selectedId?: string | null;
  onChange: (name: string, id?: string, extra?: SelectedEntityData) => void;
  placeholder?: string;
  disabled?: boolean;
}

export default function ZohoRelatedEntitySearch({
  entityType,
  value,
  selectedId,
  onChange,
  placeholder,
  disabled = false,
}: ZohoRelatedEntitySearchProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState(value || "");
  const [isLoading, setIsLoading] = useState(false);

  // Loaded items cache
  const [leads, setLeads] = useState<Lead[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync internal searchTerm when external value changes
  useEffect(() => {
    setSearchTerm(value || "");
  }, [value]);

  // Initial load when entityType changes or component mounts
  useEffect(() => {
    const norm = (entityType || "").toLowerCase();
    let isCancelled = false;

    if (norm === "lead") {
      setIsLoading(true);
      getLeadsClient({ page: 1, limit: 150 })
        .then((res) => {
          if (!isCancelled && res?.leads) {
            setLeads(res.leads);
          }
        })
        .catch((err) => console.error("Failed to load leads for selector:", err))
        .finally(() => {
          if (!isCancelled) setIsLoading(false);
        });
    } else if (norm === "contact") {
      setIsLoading(true);
      getContactsClient({ page: 1, limit: 150 })
        .then((res) => {
          if (!isCancelled && res?.contacts) {
            setContacts(res.contacts);
          }
        })
        .catch((err) => console.error("Failed to load contacts for selector:", err))
        .finally(() => {
          if (!isCancelled) setIsLoading(false);
        });
    } else if (norm === "deal") {
      setIsLoading(true);
      getDeals({ page: 1, limit: 150 })
        .then((res) => {
          if (!isCancelled && res?.deals) {
            setDeals(res.deals);
          }
        })
        .catch((err) => console.error("Failed to load deals for selector:", err))
        .finally(() => {
          if (!isCancelled) setIsLoading(false);
        });
    }

    return () => {
      isCancelled = true;
    };
  }, [entityType]);

  // Debounced live backend search if query has 2+ characters
  useEffect(() => {
    const norm = (entityType || "").toLowerCase();
    const q = (searchTerm || "").trim();
    if (!q || q.length < 2) return;

    const timer = setTimeout(() => {
      if (norm === "lead") {
        getLeadsClient({ page: 1, limit: 50, search: q })
          .then((res) => {
            if (res?.leads && res.leads.length > 0) {
              setLeads((prev) => {
                const existing = new Set(prev.map((x) => x.id || (x as any)._id));
                const additions = res.leads.filter((x) => !existing.has(x.id || (x as any)._id));
                return additions.length > 0 ? [...prev, ...additions] : prev;
              });
            }
          })
          .catch(() => {});
      } else if (norm === "contact") {
        getContactsClient({ page: 1, limit: 50, search: q })
          .then((res) => {
            if (res?.contacts && res.contacts.length > 0) {
              setContacts((prev) => {
                const existing = new Set(prev.map((x) => x.id || (x as any)._id));
                const additions = res.contacts.filter((x) => !existing.has(x.id || (x as any)._id));
                return additions.length > 0 ? [...prev, ...additions] : prev;
              });
            }
          })
          .catch(() => {});
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm, entityType]);

  // Handle outside click to close dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Filtered Results
  const filteredResults = useMemo<SelectedEntityData[]>(() => {
    const norm = (entityType || "").toLowerCase();
    const q = (searchTerm || "").toLowerCase().trim();

    if (norm === "lead") {
      return leads
        .filter((l) => {
          if (!q) return true;
          const nameStr = (l.name || `${l.firstName || ""} ${l.lastName || ""}`).trim();
          const fullName = nameStr.toLowerCase();
          const comp = (l.company || "").toLowerCase();
          const em = (l.email || "").toLowerCase();
          const ph = (l.phoneNumber || l.phone || l.mobile || "").toLowerCase();
          return (
            fullName.includes(q) ||
            comp.includes(q) ||
            em.includes(q) ||
            ph.includes(q)
          );
        })
        .map((l) => {
          const nameStr =
            (l.name || `${l.firstName || ""} ${l.lastName || ""}`).trim() ||
            l.email ||
            l.company ||
            "Lead";
          return {
            id: l.id || (l as any)._id,
            name: nameStr,
            company: l.company || "",
            email: l.email || "",
            phone: l.phoneNumber || l.phone || l.mobile || "",
            status: (l as any).leadStatus || (l as any).status,
            raw: l,
          };
        });
    }

    if (norm === "contact") {
      return contacts
        .filter((c) => {
          if (!q) return true;
          const nameStr = (c.name || `${c.firstName || ""} ${c.lastName || ""}`).trim();
          const fullName = nameStr.toLowerCase();
          const comp = (c.company || "").toLowerCase();
          const em = (c.email || "").toLowerCase();
          const ph = (c.phoneNumber || c.phone || c.mobile || "").toLowerCase();
          return (
            fullName.includes(q) ||
            comp.includes(q) ||
            em.includes(q) ||
            ph.includes(q)
          );
        })
        .map((c) => {
          const nameStr =
            (c.name || `${c.firstName || ""} ${c.lastName || ""}`).trim() ||
            c.email ||
            c.company ||
            "Contact";
          return {
            id: c.id || (c as any)._id,
            name: nameStr,
            company: c.company || "",
            email: c.email || "",
            phone: c.phoneNumber || c.phone || c.mobile || "",
            status: (c as any).contactType,
            raw: c,
          };
        });
    }

    if (norm === "deal") {
      return deals
        .filter((d) => {
          if (!q) return true;
          const title = (d.title || "").toLowerCase();
          const srv = (d.service || "").toLowerCase();
          return title.includes(q) || srv.includes(q);
        })
        .map((d) => ({
          id: d.id || (d as any)._id,
          name: d.title || "Deal",
          company: d.service ? `${d.service} - AED ${(d.dealValue || 0).toLocaleString()}` : "",
          status: d.stage,
          raw: d,
        }));
    }

    return [];
  }, [entityType, searchTerm, leads, contacts, deals]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchTerm(val);
    setIsOpen(true);
    onChange(val, undefined);
  };

  const handleSelect = (item: SelectedEntityData) => {
    setSearchTerm(item.name);
    setIsOpen(false);
    onChange(item.name, item.id, item);
  };

  const defaultPlaceholder =
    placeholder || `Search or select ${entityType}...`;

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Input Field with Zoho Dropdown Styling */}
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          type="text"
          disabled={disabled}
          placeholder={defaultPlaceholder}
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          onClick={() => setIsOpen(true)}
          className="w-full pr-14 py-1.5 border-b border-slate-300 text-[12.5px] text-slate-800 bg-transparent focus:outline-none focus:border-[#1976d2] disabled:opacity-60 cursor-pointer placeholder:text-slate-400"
        />

        <div className="absolute right-1 top-2.5 flex items-center gap-1">
          {isLoading && (
            <Loader2 className="w-3.5 h-3.5 text-[#1976d2] animate-spin" />
          )}

          {searchTerm && !disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSearchTerm("");
                onChange("", undefined);
                setIsOpen(true);
                inputRef.current?.focus();
              }}
              className="text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer rounded hover:bg-slate-100"
              title="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen((prev) => !prev);
              inputRef.current?.focus();
            }}
            className="text-slate-500 hover:text-[#1976d2] p-0.5 cursor-pointer rounded hover:bg-slate-100 flex items-center"
            title="Toggle dropdown"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-150 ${
                isOpen ? "rotate-180 text-[#1976d2]" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {/* Dropdown Menu of Leads/Contacts */}
      {isOpen && (
        <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-md shadow-2xl max-h-72 overflow-y-auto animate-in fade-in slide-in-from-top-1 duration-100">
          <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-500 uppercase tracking-wider sticky top-0 z-10">
            <span>
              Available {entityType}s ({filteredResults.length})
            </span>
            {isLoading && <span className="text-blue-600 font-normal normal-case">Searching...</span>}
          </div>

          {isLoading && filteredResults.length === 0 ? (
            <div className="p-4 text-center text-slate-500 text-[12px] flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#1976d2]" />
              <span>Loading {entityType}s from database...</span>
            </div>
          ) : filteredResults.length === 0 ? (
            <div className="p-3 text-center text-slate-500 text-[12px]">
              <p>No matching {entityType}s found for &quot;{searchTerm}&quot;</p>
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="mt-1.5 text-[11.5px] text-[#1976d2] hover:underline font-medium block mx-auto cursor-pointer"
                >
                  Use &quot;{searchTerm}&quot; as custom name
                </button>
              )}
            </div>
          ) : (
            <div className="py-1 divide-y divide-slate-50">
              {filteredResults.map((item) => {
                const isSelected = selectedId === item.id || value === item.name;

                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelect(item)}
                    className={`px-3 py-2.5 flex items-center justify-between hover:bg-blue-50/70 transition-colors cursor-pointer group ${
                      isSelected ? "bg-blue-50/50" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-[11px] flex-shrink-0">
                        {item.name ? item.name.charAt(0).toUpperCase() : <User className="w-3.5 h-3.5" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-medium text-slate-800 truncate group-hover:text-blue-700">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-2 truncate mt-0.5">
                          {item.company && (
                            <span className="flex items-center gap-1">
                              <Building2 className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                              <span className="truncate max-w-[120px]">{item.company}</span>
                            </span>
                          )}
                          {item.phone && (
                            <span className="flex items-center gap-1">
                              <Phone className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                              <span>{item.phone}</span>
                            </span>
                          )}
                          {item.email && !item.phone && (
                            <span className="flex items-center gap-1">
                              <Mail className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                              <span className="truncate max-w-[140px]">{item.email}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">
                      {item.status && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold bg-slate-100 text-slate-600">
                          {item.status}
                        </span>
                      )}
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#1976d2]" />}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
