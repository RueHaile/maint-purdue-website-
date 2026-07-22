import { prisma } from "../config/db.js";

const equipmentSelect = { id: true, equipmentName: true, labId: true };

const getUsers = async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                _count: {
                    select: {
                        maintenanceLogs: true,
                        incidentReportsReported: true,
                        incidentReportsResolved: true,
                        statusHistories: true,
                    },
                },
            },
            orderBy: { name: "asc" },
        });

        return res.status(200).json({ users });
    } catch (error) {
        console.error("Error in GET /users:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

const getUserById = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            return res.status(400).json({ error: "Invalid user id" });
        }

        const isSelf = req.user.id === id;
        if (req.user.role !== "ADMIN" && !isSelf) {
            return res.status(403).json({ error: "Not authorized to view this user" });
        }

        const user = await prisma.user.findUnique({
            where: { id },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                maintenanceLogs: {
                    select: {
                        id: true,
                        title: true,
                        maintenanceDate: true,
                        notes: true,
                        partsUsed: true,
                        equipment: { select: equipmentSelect },
                    },
                    orderBy: { maintenanceDate: "desc" },
                },
                incidentReportsReported: {
                    select: {
                        id: true,
                        issueDescription: true,
                        reportedDate: true,
                        status: true,
                        equipment: { select: equipmentSelect },
                    },
                    orderBy: { reportedDate: "desc" },
                },
                incidentReportsResolved: {
                    select: {
                        id: true,
                        issueDescription: true,
                        resolvedAt: true,
                        equipment: { select: equipmentSelect },
                    },
                    orderBy: { resolvedAt: "desc" },
                },
                statusHistories: {
                    select: {
                        id: true,
                        oldStatus: true,
                        newStatus: true,
                        reason: true,
                        statusDate: true,
                        equipment: { select: equipmentSelect },
                    },
                    orderBy: { statusDate: "desc" },
                },
            },
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        return res.status(200).json({ user });
    } catch (error) {
        console.error("Error in GET /users/:id:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

export { getUsers, getUserById };
