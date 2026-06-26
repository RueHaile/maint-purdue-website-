import { PrismaClient, OperationStatus } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    // Clear out existing data using a transaction to prevent foreign key constraint issues
    await prisma.$transaction([
        prisma.maintenanceLog.deleteMany({}),
        prisma.maintenanceConfig.deleteMany({}),
        prisma.equipment.deleteMany({}),
        prisma.lab.deleteMany({}),
    ]);

    // 1. Rapid Prototyping Lab
    await prisma.lab.create({
        data: {
            name: "Rapid Prototyping Lab",
            userDefinedDataFields: { building: "Engineering Hall", campus: "Main Campus" },
            equipment: {
                create: [
                    {
                        equipmentName: "Ultimaker S5 3D Printer",
                        userDefinedDataFields: {
                            overview: "Dual-extrusion FDM 3D printer for PLA, ABS, and Nylon prototyping.",
                            dateAcquired: "2024-03-15" // Moved here since it's not in the Prisma schema
                        },
                        operationStatus: OperationStatus.OPERATIONAL,
                        maintenanceConfigs: {
                            create: [
                                {
                                    maintenanceTask: "Clean print bed and calibrate build plate",
                                    userDefinedDataFields: { notes: "Use isopropyl alcohol for cleaning.", maintenanceInterval: 7 },
                                    scheduledTask: new Date("2026-06-25"),
                                },
                                {
                                    maintenanceTask: "Lubricate linear rails",
                                    userDefinedDataFields: { maintenanceInterval: 30 },
                                    scheduledTask: new Date("2026-07-15"),
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                {
                                    logName: "Replaced 0.4mm AA print core on Ultimaker.",
                                    userDefinedDataFields: {}
                                }
                            ]
                        }
                    },
                    {
                        equipmentName: "Epilog Fusion Pro 48 Laser Cutter",
                        userDefinedDataFields: {
                            overview: "120W CO2 laser cutter for acrylic, wood, and anodized aluminum.",
                            dateAcquired: "2023-08-22"
                        },
                        operationStatus: OperationStatus.LIMITED,
                        maintenanceConfigs: {
                            create: [
                                {
                                    maintenanceTask: "Clean laser optics and exhaust filter",
                                    userDefinedDataFields: { notes: "Check mirror alignment after cleaning.", maintenanceInterval: 3 },
                                    scheduledTask: new Date("2026-06-23"),
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                {
                                    logName: "Mirrors cleaned.",
                                    userDefinedDataFields: { notes: "Focused lens alignment is slightly off, causing minor power drop." }
                                }
                            ]
                        }
                    }
                ]
            }
        }
    });

    // 2. Woodshop and Fabrication Lab
    await prisma.lab.create({
        data: {
            name: "Woodshop and Fabrication",
            userDefinedDataFields: { building: "Innovation Center", campus: "Main Campus" },
            equipment: {
                create: [
                    {
                        equipmentName: "ShopBot Alpha CNC Router",
                        userDefinedDataFields: {
                            overview: "Large format router for wood, soft metals, and plastics.",
                            dateAcquired: "2022-11-05"
                        },
                        operationStatus: OperationStatus.DOWN,
                        maintenanceConfigs: {
                            create: [
                                {
                                    maintenanceTask: "Collet and spindle inspection",
                                    userDefinedDataFields: { notes: "Replace collet if signs of wear are present.", maintenanceInterval: 14 },
                                    scheduledTask: new Date("2026-07-01"),
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                {
                                    logName: "Emergency stop triggered during operation.",
                                    userDefinedDataFields: { details: "Spindle motor axis binding detected. Awaiting technician repair." }
                                }
                            ]
                        }
                    }
                ]
            }
        }
    });

    // 3. Analytical Chemistry Lab
    await prisma.lab.create({
        data: {
            name: "Analytical Chemistry Lab",
            userDefinedDataFields: { building: "Science Center", campus: "North Campus" },
            equipment: {
                create: [
                    {
                        equipmentName: "Agilent GC/MS System",
                        userDefinedDataFields: {
                            overview: "Gas chromatograph mass spectrometer for organic compound analysis.",
                            dateAcquired: "2021-05-19"
                        },
                        operationStatus: OperationStatus.MAINTENANCE_REQUIRED,
                        maintenanceConfigs: {
                            create: [
                                {
                                    maintenanceTask: "Ion source cleaning and filament swap",
                                    userDefinedDataFields: { notes: "Requires high-vacuum pump-down cycle afterward.", maintenanceInterval: 90 },
                                    scheduledTask: new Date("2026-08-15"),
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                {
                                    logName: "Background noise calibration failure detected.",
                                    userDefinedDataFields: { recommendation: "Filament 1 burnt out; switching to Backup Filament 2 recommended." }
                                }
                            ]
                        }
                    },
                    {
                        equipmentName: "Fume Hood 04",
                        userDefinedDataFields: {
                            overview: "Constant air volume chemical exhaust hood with digital sash monitoring.",
                            dateAcquired: "2020-01-10"
                        },
                        operationStatus: OperationStatus.OPERATIONAL,
                        maintenanceConfigs: {
                            create: [
                                {
                                    maintenanceTask: "Face velocity calibration test",
                                    userDefinedDataFields: { notes: "Must maintain minimum 100 FPM at standard sash opening.", maintenanceInterval: 365 },
                                    scheduledTask: new Date("2027-01-10"),
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                {
                                    logName: "Annual sash safety certification passed.",
                                    userDefinedDataFields: { notes: "Sticker applied." }
                                }
                            ]
                        }
                    }
                ]
            }
        }
    });
}

main()
    .then(async () => {
        await prisma.$disconnect();
    })
    .catch(async (e) => {
        console.error(e);
        await prisma.$disconnect();
        process.exit(1);
    });