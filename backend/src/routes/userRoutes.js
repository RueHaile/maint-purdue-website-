import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { getUsers, getUserById } from "../controllers/userController.js";

const router = Router();

router.use(authMiddleware);

router.get("/", requireRole("ADMIN"), getUsers);
router.get("/:id", getUserById);

export default router;
