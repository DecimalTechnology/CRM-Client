/**
 * Robust CSV utilities for importing and exporting leads in Decimal CRM
 */

// Escape a single cell for CSV formatting
export function escapeCsvCell(val: any): string {
  if (val === null || val === undefined) return "";
  const str = String(val);
  // If string contains comma, quote, or newline, escape quotes and wrap in quotes
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// Convert an array of objects to a CSV string
export function generateCsvString<T extends Record<string, any>>(
  rows: T[],
  columns: { key: keyof T | string; label: string; format?: (val: any, row: T) => string }[]
): string {
  const headerLine = columns.map((col) => escapeCsvCell(col.label)).join(",");
  const dataLines = rows.map((row) =>
    columns
      .map((col) => {
        const rawVal = (row as any)[col.key];
        const formatted = col.format ? col.format(rawVal, row) : rawVal;
        return escapeCsvCell(formatted);
      })
      .join(",")
  );

  return [headerLine, ...dataLines].join("\r\n");
}

// Trigger a browser download of a CSV file with UTF-8 BOM
export function downloadCsvFile(filename: string, csvContent: string): void {
  if (typeof window === "undefined") return;

  // Prepend UTF-8 BOM so Excel and other programs display UTF-8 characters correctly
  const bom = "\uFEFF";
  const blob = new Blob([bom + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename.endsWith(".csv") ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Robust CSV parser that handles quoted cells, commas inside quotes, escaped quotes (""), and newlines
export function parseCsvText(csvText: string): { headers: string[]; rows: Record<string, string>[] } {
  const cleanText = csvText.replace(/^\uFEFF/, "").trim(); // Remove BOM if present
  if (!cleanText) return { headers: [], rows: [] };

  const parsedLines: string[][] = [];
  let currentLine: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          // Escaped quote: "" -> "
          currentField += '"';
          i++;
        } else {
          // End of quoted field
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        currentLine.push(currentField.trim());
        currentField = "";
      } else if (char === "\r") {
        if (nextChar === "\n") i++; // handle \r\n
        currentLine.push(currentField.trim());
        parsedLines.push(currentLine);
        currentLine = [];
        currentField = "";
      } else if (char === "\n") {
        currentLine.push(currentField.trim());
        parsedLines.push(currentLine);
        currentLine = [];
        currentField = "";
      } else {
        currentField += char;
      }
    }
  }

  // Push final field/line
  if (currentField.length > 0 || currentLine.length > 0) {
    currentLine.push(currentField.trim());
    parsedLines.push(currentLine);
  }

  if (parsedLines.length === 0) return { headers: [], rows: [] };

  const rawHeaders = parsedLines[0].map((h) => h.trim());
  const rows: Record<string, string>[] = [];

  for (let r = 1; r < parsedLines.length; r++) {
    const line = parsedLines[r];
    // Skip empty lines
    if (line.length === 1 && !line[0]) continue;

    const rowObj: Record<string, string> = {};
    for (let c = 0; c < rawHeaders.length; c++) {
      const header = rawHeaders[c];
      if (header) {
        rowObj[header] = line[c] !== undefined ? line[c].trim() : "";
      }
    }
    rows.push(rowObj);
  }

  return { headers: rawHeaders, rows };
}

// Normalized mapper from parsed CSV row to Lead payload
export function mapCsvRowToLeadPayload(row: Record<string, string>, defaultOwnerId?: string) {
  // Normalize row keys to lowercase without underscores or spaces
  const normalizedRow: Record<string, string> = {};
  for (const [k, v] of Object.entries(row)) {
    const cleanKey = k.toLowerCase().replace(/[\s_-]+/g, "");
    normalizedRow[cleanKey] = v;
  }

  const getVal = (...keys: string[]): string => {
    for (const key of keys) {
      const cleanKey = key.toLowerCase().replace(/[\s_-]+/g, "");
      if (normalizedRow[cleanKey] !== undefined && normalizedRow[cleanKey] !== "") {
        return normalizedRow[cleanKey];
      }
    }
    return "";
  };

  let firstName = getVal("firstName", "first", "fname");
  let lastName = getVal("lastName", "last", "lname");
  const fullName = getVal("name", "leadName", "contactName");

  if (!firstName && fullName) {
    const parts = fullName.split(" ");
    firstName = parts[0] || "Lead";
    lastName = parts.slice(1).join(" ") || "";
  }

  const email = getVal("email", "emailAddress", "mail");
  const phone = getVal("phoneNumber", "phone", "mobile", "mobileNumber", "telephone");
  const company = getVal("company", "organization", "accountName", "business");
  const companyDesignation = getVal("companyDesignation", "designation", "title", "jobTitle");
  const industry = getVal("industry", "sector");
  const leadSource = getVal("leadSource", "source", "origin");
  const leadStatus = getVal("leadStatus", "status") || "Not Reachable";
  const leadStage = getVal("leadStage", "stage") || "New Lead";
  const leadOwner = getVal("leadOwner", "owner", "assignedTo");
  const street = getVal("street", "address", "addressLine1");
  const city = getVal("city");
  const state = getVal("state", "province");
  const country = getVal("country");
  const zipCode = getVal("zipCode", "zip", "postalCode", "pincode");
  const notes = getVal("notes", "description", "comments", "remarks");

  return {
    firstName: firstName || "Lead",
    lastName: lastName,
    email: email,
    phoneNumber: phone,
    company: company || undefined,
    companyDesignation: companyDesignation || undefined,
    industry: industry || undefined,
    leadSource: leadSource || undefined,
    leadStatus: leadStatus,
    leadStage: leadStage,
    leadOwner: leadOwner || undefined,
    leadOwnerId: defaultOwnerId,
    street: street || undefined,
    city: city || undefined,
    state: state || undefined,
    country: country || undefined,
    zipCode: zipCode || undefined,
    notes: notes || undefined,
    description: notes || undefined,
  };
}

// Sample CSV template string for downloading
export const SAMPLE_LEADS_CSV = [
  "First Name,Last Name,Email,Phone Number,Company,Industry,Lead Source,Lead Status,Lead Owner,City,Country,Notes",
  "Michael,Scott,m.scott@dundermifflin.com,+1 570 555 0123,Dunder Mifflin,Paper & Office Supplies,Referral,Qualified,Super Admin,Scranton,United States,Interested in enterprise paper supplies contract.",
  "Pam,Beesly,p.beesly@dundermifflin.com,+1 570 555 0124,Dunder Mifflin,Paper & Office Supplies,Cold Call,Contacted,Adarsh,Scranton,United States,Requested corporate quotation and demo schedule.",
  "Jim,Halpert,j.halpert@dundermifflin.com,+1 570 555 0125,Athlead,Sports Marketing,Website,Follow up,Shishir Surendran,Philadelphia,United States,Looking for multi-seat CRM integration.",
].join("\r\n");
