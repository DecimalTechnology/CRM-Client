const Lead = require("../../models/Lead");

// ==================== 20 RICH REALISTIC SEED LEADS ====================
const INITIAL_20_LEADS = [
  {
    salutation: "Mr.",
    firstName: "Midhun",
    lastName: "Vadavathi",
    name: "Midhun Vadavathi",
    company: "SADDLE",
    companyDesignation: "Managing Director",
    email: "midhun.v@saddle.ae",
    phone: "+971 4 398 7100",
    mobile: "+971 50 234 1823",
    industry: "Hospital Medical Center",
    leadSource: "Cold Call",
    leadStatus: "Not Reachable",
    rating: "Active",
    website: "https://saddle.ae",
    emailOptOut: false,
    description: "Follow-up required after initial cold call for enterprise CRM deployment across Dubai branches.",
    leadOwner: "Monisha Rahul",
    createdBy: "Super Admin",
  },
  {
    salutation: "Mr.",
    firstName: "Yaser",
    lastName: "Malik",
    name: "Yaser Malik",
    company: "Great Homes, Real estate One",
    companyDesignation: "Chief Commercial Officer",
    email: "yaser.malik@greathomes.com",
    phone: "+971 4 456 2201",
    mobile: "+971 55 892 1145",
    industry: "Real Estate",
    leadSource: "Web Download",
    leadStatus: "Not Reachable",
    rating: "Active",
    website: "https://greathomes.com",
    emailOptOut: false,
    description: "Inquired about multi-unit real estate lead tracking and property portal webhook sync.",
    leadOwner: "Monisha Rahul",
    createdBy: "Super Admin",
  },
  {
    salutation: "Mr.",
    firstName: "Azeem",
    lastName: "Ahmad",
    name: "Azeem Ahmad",
    company: "Alphaconic Contracting LLC",
    companyDesignation: "Procurement Head",
    email: "azeem.ahmad@alphaconic.ae",
    phone: "+971 4 883 4512",
    mobile: "+971 52 741 3369",
    industry: "Facilities Management",
    leadSource: "Trade Show",
    leadStatus: "Not Reachable",
    rating: "Active",
    website: "https://alphaconic.ae",
    emailOptOut: false,
    description: "Construction contracting division requesting tender automation and subcontractor pipeline.",
    leadOwner: "Monisha Rahul",
    createdBy: "Super Admin",
  },
  {
    salutation: "Mrs.",
    firstName: "Remaz",
    lastName: "Nawajaa",
    name: "Remaz Nawajaa",
    company: "DuPod",
    companyDesignation: "Modular Systems Director",
    email: "remaz.n@dupod.com",
    phone: "+971 4 219 9000",
    mobile: "+971 50 632 8841",
    industry: "Large Enterprise",
    leadSource: "Employee Referral",
    leadStatus: "Not Reachable",
    rating: "Active",
    website: "https://dupod.com",
    emailOptOut: false,
    description: "Prefab engineering company interested in workqueue automation and sales reporting.",
    leadOwner: "Monisha Rahul",
    createdBy: "Super Admin",
  },
  {
    salutation: "Mr.",
    firstName: "Siddharth",
    lastName: "Kandpile",
    name: "Siddharth Kandpile",
    company: "Evolve LLC FZ",
    companyDesignation: "Technology Lead",
    email: "siddharth@evolvefz.com",
    phone: "+971 4 551 7622",
    mobile: "+971 56 410 9852",
    industry: "ERP (Enterprise Resource Planning)",
    leadSource: "Advertisement",
    leadStatus: "Not Reachable",
    rating: "Active",
    website: "https://evolvefz.com",
    emailOptOut: false,
    description: "ERP integration evaluation for GCC client base. Needs API sync with custom backoffice.",
    leadOwner: "Monisha Rahul",
    createdBy: "Super Admin",
  },
  {
    salutation: "Mr.",
    firstName: "Raj",
    lastName: "Sahai",
    name: "Raj Sahai",
    company: "Luxury Retail",
    companyDesignation: "VP of Retail Operations",
    email: "raj.sahai@luxuryretail.ae",
    phone: "+971 4 331 4050",
    mobile: "+971 50 918 2736",
    industry: "Ecommerce",
    leadSource: "Online Store",
    leadStatus: "Not Reachable",
    rating: "Active",
    website: "https://luxuryretail.ae",
    emailOptOut: false,
    description: "Luxury brand omnichannel boutique pipeline management and VIP client onboarding.",
    leadOwner: "Monisha Rahul",
    createdBy: "Super Admin",
  },
  {
    salutation: "Dr.",
    firstName: "Sankar",
    lastName: "Viswanath",
    name: "Sankar Viswanath",
    company: "Swiss Corporation for Design & Technology LLC",
    companyDesignation: "Chief Research Officer",
    email: "sankar.v@swisscorptech.ch",
    phone: "+41 22 715 3000",
    mobile: "+971 54 382 9104",
    industry: "ASP (Application Service Provider)",
    leadSource: "External Referral",
    leadStatus: "Not Reachable",
    rating: "Active",
    website: "https://swisscorptech.ch",
    emailOptOut: false,
    description: "Swiss precision technology branch setup in Dubai Internet City looking for enterprise plan.",
    leadOwner: "Monisha Rahul",
    createdBy: "Super Admin",
  },
  {
    salutation: "Mr.",
    firstName: "Tom Fonti",
    lastName: "Grzelak",
    name: "Tom Fonti Grzelak",
    company: "Fashion Division Azadea Group",
    companyDesignation: "Regional Merchandising Manager",
    email: "tom.grzelak@azadea.com",
    phone: "+971 4 286 1100",
    mobile: "+971 52 119 4487",
    industry: "Small Medium Enterprise",
    leadSource: "Seminar Partner",
    leadStatus: "Not Reachable",
    rating: "Active",
    website: "https://azadeagroup.com",
    emailOptOut: false,
    description: "Apparel and retail concession management across mall outlets in Dubai and Abu Dhabi.",
    leadOwner: "Monisha Rahul",
    createdBy: "Super Admin",
  },
  {
    salutation: "Mr.",
    firstName: "Muhammad",
    lastName: "Ahmad",
    name: "Muhammad Ahmad",
    company: "Ideas Private Limited",
    companyDesignation: "Business Development VP",
    email: "m.ahmad@ideaspl.pk",
    phone: "+971 4 772 1930",
    mobile: "+971 55 301 8294",
    industry: "Business Setup Company",
    leadSource: "Sales Email",
    leadStatus: "Not Reachable",
    rating: "Active",
    website: "https://ideaspl.com",
    emailOptOut: false,
    description: "Corporate formation consultants looking for white-label client onboarding and tracking.",
    leadOwner: "Monisha Rahul",
    createdBy: "Super Admin",
  },
  {
    salutation: "Mr.",
    firstName: "Tariq",
    lastName: "Mansoor",
    name: "Tariq Mansoor",
    company: "Gulf Logistics Hub",
    companyDesignation: "Supply Chain Operations Lead",
    email: "tariq.m@gulflogisticshub.com",
    phone: "+971 4 602 9182",
    mobile: "+971 50 882 1928",
    industry: "Facilities Management",
    leadSource: "Cold Call",
    leadStatus: "Attempted to Contact",
    rating: "Active",
    website: "https://gulflogisticshub.com",
    emailOptOut: false,
    description: "Warehousing inventory and fleet delivery workflow tracker with automated client notifications.",
    leadOwner: "Super Admin",
    createdBy: "Monisha Rahul",
  },
  {
    salutation: "Ms.",
    firstName: "Elena",
    lastName: "Rostova",
    name: "Elena Rostova",
    company: "Nordic Retail Tech",
    companyDesignation: "Chief Operating Officer",
    email: "elena.r@nordicretailtech.se",
    phone: "+46 8 505 1200",
    mobile: "+971 58 221 4409",
    industry: "Ecommerce",
    leadSource: "Web Download",
    leadStatus: "Hot",
    rating: "Active",
    website: "https://nordicretailtech.se",
    emailOptOut: false,
    description: "Automated kiosk and POS payment reconciliation integration for Scandinavian chain expansion.",
    leadOwner: "Shishir Surendran",
    createdBy: "Super Admin",
  },
  {
    salutation: "Mr.",
    firstName: "Vikram",
    lastName: "Oberoi",
    name: "Vikram Oberoi",
    company: "Apex Hospitality Group",
    companyDesignation: "General Manager - Revenue",
    email: "vikram.o@apexhospitality.com",
    phone: "+971 4 366 8888",
    mobile: "+971 50 712 3456",
    industry: "Hospital Medical Center",
    leadSource: "Partner",
    leadStatus: "Qualified",
    rating: "Acquired",
    website: "https://apexhospitality.com",
    emailOptOut: false,
    description: "Luxury resort guest reservations and CRM loyalty program. Requesting 50 user licenses.",
    leadOwner: "Super Admin",
    createdBy: "Shishir Surendran",
  },
  {
    salutation: "Mrs.",
    firstName: "Sarah",
    lastName: "Jenkins",
    name: "Sarah Jenkins",
    company: "Horizon Media FZ",
    companyDesignation: "Managing Partner",
    email: "sarah.j@horizonmedia.ae",
    phone: "+971 4 430 8710",
    mobile: "+971 52 901 2345",
    industry: "ManagementISV",
    leadSource: "X (Twitter)",
    leadStatus: "Contacted",
    rating: "Active",
    website: "https://horizonmedia.ae",
    emailOptOut: false,
    description: "Digital media buying and campaign influencer ROI dashboard for regional ad agency.",
    leadOwner: "Monisha Rahul",
    createdBy: "Super Admin",
  },
  {
    salutation: "Mr.",
    firstName: "Carlos",
    lastName: "Mendez",
    name: "Carlos Mendez",
    company: "Zenith Automotive Systems",
    companyDesignation: "Regional Fleet Director",
    email: "carlos.m@zenithauto.es",
    phone: "+34 91 768 2000",
    mobile: "+971 55 456 7890",
    industry: "Automotive",
    leadSource: "Trade Show",
    leadStatus: "Contact in Future",
    rating: "-None-",
    website: "https://zenithauto.es",
    emailOptOut: false,
    description: "Commercial fleet leasing and EV charging network administration with telemetry integration.",
    leadOwner: "Shishir Surendran",
    createdBy: "Super Admin",
  },
  {
    salutation: "Dr.",
    firstName: "Priya",
    lastName: "Patel",
    name: "Priya Patel",
    company: "Nova Healthcare Network",
    companyDesignation: "Clinical Director",
    email: "priya.patel@novahealth.ae",
    phone: "+971 4 521 3400",
    mobile: "+971 50 334 5567",
    industry: "Hospital Medical Center",
    leadSource: "Public Relations",
    leadStatus: "Pre-Qualified",
    rating: "Active",
    website: "https://novahealth.ae",
    emailOptOut: false,
    description: "Multi-specialty outpatient clinic patient acquisition tracking and doctor schedule sync.",
    leadOwner: "Super Admin",
    createdBy: "Monisha Rahul",
  },
  {
    salutation: "Prof.",
    firstName: "Arthur",
    lastName: "Pendelton",
    name: "Arthur Pendelton",
    company: "Sterling Wealth Management",
    companyDesignation: "Senior Portfolio Partner",
    email: "a.pendelton@sterlingwealth.co.uk",
    phone: "+44 20 7946 0991",
    mobile: "+971 58 998 7766",
    industry: "Large Enterprise",
    leadSource: "Employee Referral",
    leadStatus: "Hot",
    rating: "Active",
    website: "https://sterlingwealth.co.uk",
    emailOptOut: false,
    description: "Private family office asset advisory and wealth reporting. High-touch client security required.",
    leadOwner: "Shishir Surendran",
    createdBy: "Super Admin",
  },
  {
    salutation: "Ms.",
    firstName: "Layla",
    lastName: "Al-Hashimi",
    name: "Layla Al-Hashimi",
    company: "Emirates EduLearn Academy",
    companyDesignation: "Academic Registrar",
    email: "layla.h@edulearn.ae",
    phone: "+971 2 441 5500",
    mobile: "+971 50 112 9988",
    industry: "Education Management",
    leadSource: "Web Download",
    leadStatus: "Contacted",
    rating: "Active",
    website: "https://edulearn.ae",
    emailOptOut: false,
    description: "K-12 international school student admissions and inquiry funnel with automated WhatsApp follow-ups.",
    leadOwner: "Monisha Rahul",
    createdBy: "Super Admin",
  },
  {
    salutation: "Mr.",
    firstName: "Kevin",
    lastName: "O'Connor",
    name: "Kevin O'Connor",
    company: "Emerald Cloud Solutions",
    companyDesignation: "Head of Infrastructure",
    email: "kevin.oc@emeraldcloud.ie",
    phone: "+353 1 496 0123",
    mobile: "+971 56 678 9012",
    industry: "ASP (Application Service Provider)",
    leadSource: "Chat",
    leadStatus: "Attempted to Contact",
    rating: "-None-",
    website: "https://emeraldcloud.ie",
    emailOptOut: false,
    description: "AWS and Azure cloud migration consulting practice looking for automated quote generators.",
    leadOwner: "Super Admin",
    createdBy: "Shishir Surendran",
  },
  {
    salutation: "Mrs.",
    firstName: "Fatima",
    lastName: "Zahra",
    name: "Fatima Zahra",
    company: "Oasis Business Formations",
    companyDesignation: "Senior Freezone Advisor",
    email: "fatima.z@oasisformations.ae",
    phone: "+971 4 290 8811",
    mobile: "+971 52 445 6677",
    industry: "Business Setup Company",
    leadSource: "Online Store",
    leadStatus: "Qualified",
    rating: "Active",
    website: "https://oasisformations.ae",
    emailOptOut: false,
    description: "Mainland and IFZA company registration automated paperwork with multi-currency invoice support.",
    leadOwner: "Monisha Rahul",
    createdBy: "Super Admin",
  },
  {
    salutation: "Mr.",
    firstName: "Daniel",
    lastName: "Craighead",
    name: "Daniel Craighead",
    company: "OmniTech Global Solutions",
    companyDesignation: "VP Strategic Partnerships",
    email: "daniel.c@omnitechglobal.com",
    phone: "+1 415 555 0198",
    mobile: "+971 50 889 0011",
    industry: "Large Enterprise",
    leadSource: "Web Research",
    leadStatus: "In Progress",
    rating: "Active",
    website: "https://omnitechglobal.com",
    emailOptOut: false,
    description: "Enterprise CRM and ERP synchronization for 500+ seat sales team across EMEA region.",
    leadOwner: "Super Admin",
    createdBy: "Super Admin",
  },
];

// ==================== 1. SEED 20 LEADS INTO DB ====================
// POST /api/v1/leads/seed
exports.seedLeads = async (req, res) => {
  try {
    const force = req.query.force === "true";

    if (!force) {
      const existingCount = await Lead.countDocuments();
      if (existingCount >= 20) {
        const leads = await Lead.find().sort({ createdAt: -1 }).limit(20);
        return res.status(200).json({
          success: true,
          message: "Database already contains seeded leads",
          totalRecords: existingCount,
          leads,
        });
      }
    }

    if (force) {
      await Lead.deleteMany({});
    }

    const inserted = await Lead.insertMany(INITIAL_20_LEADS);

    return res.status(201).json({
      success: true,
      message: `Successfully seeded ${inserted.length} leads into the database`,
      count: inserted.length,
      leads: inserted,
    });
  } catch (error) {
    console.error("Error seeding leads:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to seed leads into database",
      error: error.message,
    });
  }
};

// ==================== 2. GET LEADS WITH FILTERS & PAGINATION ====================
// GET /api/v1/leads
// Supports: search, status, leadOwner, leadSource, industry, tab, page, limit
exports.getLeads = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search = "",
      status = "all",
      leadStatus = "",
      leadOwner = "all",
      owner = "",
      leadSource = "all",
      source = "",
      industry = "all",
      tab = "all",
      sortBy = "createdAt",
      sortOrder = "desc",
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 20);
    const skip = (pageNum - 1) * limitNum;

    // Build Mongoose Filter Query
    const query = {};

    // 1. Text Search across name, company, email, phone, mobile
    const searchQuery = (search || "").trim();
    if (searchQuery) {
      const regex = new RegExp(searchQuery, "i");
      query.$or = [
        { name: regex },
        { firstName: regex },
        { lastName: regex },
        { company: regex },
        { email: regex },
        { phone: regex },
        { mobile: regex },
        { leadOwner: regex },
      ];
    }

    // 2. Status Filter
    const targetStatus = leadStatus || status;
    if (targetStatus && targetStatus !== "all" && targetStatus !== "-None-") {
      query.leadStatus = targetStatus;
    }

    // 3. Lead Owner Filter (Super Admin or Sub-Admins)
    const targetOwner = owner || leadOwner;
    if (targetOwner && targetOwner !== "all") {
      query.leadOwner = targetOwner;
    }

    // 4. Lead Source Filter
    const targetSource = source || leadSource;
    if (targetSource && targetSource !== "all" && targetSource !== "-None-") {
      query.leadSource = targetSource;
    }

    // 5. Industry Filter
    if (industry && industry !== "all" && industry !== "-None-") {
      query.industry = industry;
    }

    // 6. View Tabs Filter
    if (tab === "converted") {
      query.leadStatus = "Qualified";
    } else if (tab === "junk") {
      query.leadStatus = { $in: ["Junk Lead", "Lost Lead"] };
    }

    // Auto-seed if database is currently empty
    const totalExisting = await Lead.countDocuments();
    if (totalExisting === 0) {
      await Lead.insertMany(INITIAL_20_LEADS);
    }

    // Execute queries in parallel: documents and count
    const [totalRecords, leads] = await Promise.all([
      Lead.countDocuments(query),
      Lead.find(query)
        .sort({ [sortBy]: sortOrder === "asc" ? 1 : -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
    ]);

    const totalPages = Math.ceil(totalRecords / limitNum) || 1;

    return res.status(200).json({
      success: true,
      totalRecords,
      totalPages,
      currentPage: pageNum,
      limit: limitNum,
      leads,
    });
  } catch (error) {
    console.error("Error fetching leads:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch leads",
      error: error.message,
    });
  }
};

// ==================== 3. GET SINGLE LEAD BY ID ====================
// GET /api/v1/leads/:id
exports.getLeadById = async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }
    return res.status(200).json({
      success: true,
      lead,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch lead",
      error: error.message,
    });
  }
};

// ==================== 4. CREATE LEAD ====================
// POST /api/v1/leads
// createdBy: recorded from authenticated user
// leadOwner: recipient becomes lead owner
exports.createLead = async (req, res) => {
  try {
    const {
      salutation = "-None-",
      firstName = "",
      lastName,
      company,
      companyDesignation = "",
      email = "",
      phone = "",
      mobile = "",
      industry = "-None-",
      leadSource = "-None-",
      leadStatus = "Not Contacted",
      rating = "-None-",
      website = "",
      emailOptOut = false,
      description = "",
      socialLeadId = "",
      leadOwner, // Chosen assigned recipient
      leadOwnerId,
    } = req.body;

    if (!lastName || !company) {
      return res.status(400).json({
        success: false,
        message: "Last Name and Company are required fields",
      });
    }

    // Determine createdBy from authenticated session or payload
    const creatorName =
      req.user?.name ||
      req.body.createdBy ||
      "Super Admin";
    const creatorId = req.user?._id || req.body.createdById;

    // Recipient admin becomes the lead owner
    const assignedOwner = leadOwner || creatorName;

    const salPrefix = salutation && salutation !== "-None-" ? `${salutation} ` : "";
    const firstPrefix = firstName ? `${firstName.trim()} ` : "";
    const fullName = `${salPrefix}${firstPrefix}${lastName.trim()}`.trim();

    const newLead = new Lead({
      salutation,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      name: fullName,
      company: company.trim(),
      companyDesignation: companyDesignation.trim(),
      email: email.trim(),
      phone: phone.trim(),
      mobile: mobile.trim(),
      industry,
      leadSource,
      leadStatus,
      rating,
      website: website.trim(),
      emailOptOut: Boolean(emailOptOut),
      description: description.trim(),
      socialLeadId: socialLeadId.trim(),
      leadOwner: assignedOwner, // Recipient is lead owner
      leadOwnerId,
      createdBy: creatorName, // Creator recorded
      createdById: creatorId,
    });

    const savedLead = await newLead.save();

    return res.status(201).json({
      success: true,
      message: `Lead created and assigned to ${assignedOwner}`,
      lead: savedLead,
    });
  } catch (error) {
    console.error("Error creating lead:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create lead",
      error: error.message,
    });
  }
};

// ==================== 5. UPDATE LEAD ====================
// PUT /api/v1/leads/:id
exports.updateLead = async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    // Update fields
    const updatableFields = [
      "salutation",
      "firstName",
      "lastName",
      "company",
      "companyDesignation",
      "email",
      "phone",
      "mobile",
      "industry",
      "leadSource",
      "leadStatus",
      "rating",
      "website",
      "emailOptOut",
      "description",
      "socialLeadId",
      "leadOwner", // Reassignment: recipient becomes new lead owner
      "leadOwnerId",
    ];

    updatableFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        lead[field] = req.body[field];
      }
    });

    // Recompute name if first/last name changed
    const sal = lead.salutation && lead.salutation !== "-None-" ? `${lead.salutation} ` : "";
    const first = lead.firstName ? `${lead.firstName.trim()} ` : "";
    lead.name = `${sal}${first}${lead.lastName}`.trim();

    // createdBy remains permanent and is NOT overwritten
    const updatedLead = await lead.save();

    return res.status(200).json({
      success: true,
      message: "Lead updated successfully",
      lead: updatedLead,
    });
  } catch (error) {
    console.error("Error updating lead:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update lead",
      error: error.message,
    });
  }
};

// ==================== 6. REASSIGN LEAD OWNER ====================
// PATCH /api/v1/leads/:id/reassign
// Explicitly reassigns the lead to a new admin recipient
exports.reassignLead = async (req, res) => {
  try {
    const { leadOwner, leadOwnerId } = req.body;
    if (!leadOwner) {
      return res.status(400).json({
        success: false,
        message: "leadOwner (recipient name) is required",
      });
    }

    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    lead.leadOwner = leadOwner;
    if (leadOwnerId) lead.leadOwnerId = leadOwnerId;

    const saved = await lead.save();

    return res.status(200).json({
      success: true,
      message: `Lead reassigned to ${leadOwner}. ${leadOwner} is now the lead owner.`,
      lead: saved,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to reassign lead",
      error: error.message,
    });
  }
};

// ==================== 7. DELETE LEAD ====================
// DELETE /api/v1/leads/:id
exports.deleteLead = async (req, res) => {
  try {
    const lead = await Lead.findByIdAndDelete(req.params.id);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Lead deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete lead",
      error: error.message,
    });
  }
};
