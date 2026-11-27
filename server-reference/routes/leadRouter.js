const express = require("express");
const router = express.Router();
const leadController = require("../controllers/lead/leadController");

// Note: If you have an auth middleware (e.g., authMiddleware, protect, verifyToken),
// you can import and pass it here: router.use(protect);

// 1. Seed 20 Leads into database
router.post("/seed", leadController.seedLeads);

// 2. Get all leads with pagination & server-side filters
// Query params: ?page=1&limit=20&search=...&status=...&leadOwner=...&leadSource=...&industry=...
router.get("/", leadController.getLeads);

// 3. Create a new lead (createdBy will be logged in user, leadOwner will be assigned recipient)
router.post("/", leadController.createLead);

// 4. Get single lead by ID
router.get("/:id", leadController.getLeadById);

// 5. Update lead by ID
router.put("/:id", leadController.updateLead);

// 6. Dedicated Reassign Lead Owner endpoint
router.patch("/:id/reassign", leadController.reassignLead);

// 7. Delete lead by ID
router.delete("/:id", leadController.deleteLead);

module.exports = router;
