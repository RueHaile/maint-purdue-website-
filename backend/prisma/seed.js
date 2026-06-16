const { PrismaClient, OperationStatus } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    await prisma.maintenanceLog.deleteMany({});
    await prisma.maintenanceConfig.deleteMany({});
    await prisma.equipment.deleteMany({});
    await prisma.lab.deleteMany({});

    const rapidProtoLab = await prisma.lab.create({
        data: {
            name: "Rapid Prototyping Lab",
            building: "Engineering Hall",
            campus: "Main Campus",
        },
    });

    const woodshopLab = await prisma.lab.create({
        data: {
            name: "Woodshop and Fabrication",
            building: "Innovation Center",
            campus: "Main Campus",
        },
    });

    const printer = await prisma.equipment.create({
        data: {
            equipmentName: "Ultimaker S5 3D Printer",
            overview: "Dual-extrusion FDM 3D printer for PLA, ABS, and Nylon prototyping.",
            operationStatus: OperationStatus.OPERATIONAL,
            dateAcquired: new Date("2024-03-15"),
            labId: rapidProtoLab.id,
        },
    });

    const laser = await prisma.equipment.create({
        data: {
            equipmentName: "Epilog Fusion Pro 48 Laser Cutter",
            overview: "120W CO2 laser cutter for acrylic, wood, and anodized aluminum.",
            operationStatus: OperationStatus.LIMITED,
            dateAcquired: new Date("2023-08-22"),
            labId: rapidProtoLab.id,
        },
    });

    const cncRouter = await prisma.equipment.create({
        data: {
            equipmentName: "ShopBot Alpha CNC Router",
            overview: "Large format router for wood, soft metals, and plastics.",
            operationStatus: OperationStatus.DOWN,
            dateAcquired: new Date("2022-11-05"),
            labId: woodshopLab.id,
        },
    });

    await prisma.maintenanceConfig.createMany({
        data: [
            {
                maintenanceTask: "Clean print bed and calibrate build plate",
                maintenanceInterval: 7,
                notes: "Use isopropyl alcohol for cleaning.",
                equipmentId: printer.id,
            },
            {
                maintenanceTask: "Lubricate linear rails",
                maintenanceInterval: 30,
                equipmentId: printer.id,
            },
            {
                maintenanceTask: "Clean laser optics and exhaust filter",
                maintenanceInterval: 3,
                notes: "Check mirror alignment after cleaning.",
                equipmentId: laser.id,
            },
            {
                maintenanceTask: "Collet and spindle inspection",
                maintenanceInterval: 14,
                notes: "Replace collet if signs of wear are present.",
                equipmentId: cncRouter.id,
            },
        ],
    });

    await prisma.maintenanceLog.createMany({
        data: [
            {
                description: "Replaced 0.4mm AA print core on Ultimaker.",
                equipmentId: printer.id,
            },
            {
                description: "Mirrors cleaned. Focused lens alignment is slightly off, causing minor power drop.",
                equipmentId: laser.id,
            },
            {
                description: "Emergency stop triggered during operation. Spindle motor axis binding detected. Awaiting technician repair.",
                equipmentId: cncRouter.id,
            },
        ],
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