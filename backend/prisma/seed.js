import { PrismaClient, OperationStatus } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    // Clear out existing data using a transaction to prevent foreign key constraint issues
    await prisma.$transaction([
        prisma.scheduledTask.deleteMany({}),
        prisma.maintenanceLog.deleteMany({}),
        prisma.maintenanceConfig.deleteMany({}),
        prisma.equipment.deleteMany({}),
        prisma.lab.deleteMany({}),
    ]);

    // 1. Rapid Prototyping Lab Zone
    await prisma.lab.create({
        data: {
            name: "Rapid Prototyping Lab Zone",
            userDefinedDataFields: { building: "Engineering Hall", campus: "Main Campus" },
            equipment: {
                create: [
                    {
                        equipmentName: "Ultimaker S5 3D Printer",
                        operationStatus: OperationStatus.OPERATIONAL,
                        userDefinedDataFields: { overview: "Dual extrusion FDM 3D printer for PLA" },
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Print Bed Calibration Alfa",
                                    maintenanceIntervalHours: 168,
                                    userDefinedDataFields: { notes: "Use isopropyl alcohol for cleaning" },
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Verify bed leveling metrics", completionStatus: "PENDING" },
                                            { maintenanceTask: "Scrape residual resin build up", completionStatus: "PENDING" },
                                            { maintenanceTask: "Run active self leveling script", completionStatus: "PENDING" }
                                        ]
                                    }
                                },
                                {
                                    configName: "Linear Rail Lubrication Alfa",
                                    maintenanceIntervalHours: 720,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Apply lithium grease to rails", completionStatus: "PENDING" },
                                            { maintenanceTask: "Wipe down guide rods with cloth", completionStatus: "PENDING" },
                                            { maintenanceTask: "Check stepper motor belt tension", completionStatus: "PENDING" }
                                        ]
                                    }
                                },
                                {
                                    configName: "Firmware Flash Assessment Alfa",
                                    maintenanceIntervalHours: 2160,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Download latest stable control software", completionStatus: "PENDING" },
                                            { maintenanceTask: "Backup user calibration data profiles", completionStatus: "PENDING" },
                                            { maintenanceTask: "Verify core network connectivity status", completionStatus: "PENDING" }
                                        ]
                                    }
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                { logName: "Replaced zero point four millimeter AA print core on Ultimaker", userDefinedDataFields: {} },
                                { logName: "Cleaned print nozzle assembly of residual plastics", userDefinedDataFields: {} },
                                { logName: "Tightened core housing structural fasteners during tuneup", userDefinedDataFields: {} }
                            ]
                        }
                    },
                    {
                        equipmentName: "Formlabs SLA Resin Printer",
                        operationStatus: OperationStatus.OPERATIONAL,
                        userDefinedDataFields: { overview: "High precision SLA liquid photopolymer resin setup" },
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Resin Tank Optical Audit Beta",
                                    maintenanceIntervalHours: 48,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Inspect flexible film layer for micro tears", completionStatus: "PENDING" },
                                            { maintenanceTask: "Filter cured particles out of resin pool", completionStatus: "PENDING" },
                                            { maintenanceTask: "Clean exterior window glass with optical wipes", completionStatus: "PENDING" }
                                        ]
                                    }
                                },
                                {
                                    configName: "Galvanometer Mirror Alignment Beta",
                                    maintenanceIntervalHours: 720,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Run test patterns using ultraviolet sensor", completionStatus: "PENDING" },
                                            { maintenanceTask: "Clean internal reflective paths using compressed air", completionStatus: "PENDING" },
                                            { maintenanceTask: "Verify exact beam focus points on baseplate", completionStatus: "PENDING" }
                                        ]
                                    }
                                },
                                {
                                    configName: "Heater Matrix Performance Test Beta",
                                    maintenanceIntervalHours: 1440,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Measure chamber temperatures under active load", completionStatus: "PENDING" },
                                            { maintenanceTask: "Verify resistive heating element electrical draw", completionStatus: "PENDING" },
                                            { maintenanceTask: "Calibrate thermistor sensor baseline read values", completionStatus: "PENDING" }
                                        ]
                                    }
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                { logName: "Replaced foggy resin container with new factory unit", userDefinedDataFields: {} },
                                { logName: "Updated system internal software build to newest revision", userDefinedDataFields: {} },
                                { logName: "Cleared resin spill from outer frame tray safely", userDefinedDataFields: {} }
                            ]
                        }
                    },
                    {
                        equipmentName: "Emblaser Desktop Laser Cutter",
                        operationStatus: OperationStatus.LIMITED,
                        userDefinedDataFields: { overview: "Diode laser cutter for thin stock and sheets" },
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Diode Focal Alignment Gamma",
                                    maintenanceIntervalHours: 120,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Adjust manual height lens ring assembly", completionStatus: "PENDING" },
                                            { maintenanceTask: "Clean protective outer window with clear fluid", completionStatus: "PENDING" },
                                            { maintenanceTask: "Test laser focus dot size on standard cardboard", completionStatus: "PENDING" }
                                        ]
                                    }
                                },
                                {
                                    configName: "Exhaust Line Smoke Clear Gamma",
                                    maintenanceIntervalHours: 360,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Check filter element pressure differential indicators", completionStatus: "PENDING" },
                                            { maintenanceTask: "Clear soot buildup from intake manifold port", completionStatus: "PENDING" },
                                            { maintenanceTask: "Verify exhaust fan rotor turns without binding", completionStatus: "PENDING" }
                                        ]
                                    }
                                },
                                {
                                    configName: "Honeycomb Bed Surface Restore Gamma",
                                    maintenanceIntervalHours: 1080,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Soak metal cutting grid in degreaser bath", completionStatus: "PENDING" },
                                            { maintenanceTask: "Scrape charcoal debris off vector table slats", completionStatus: "PENDING" },
                                            { maintenanceTask: "Confirm level profile across entire working area", completionStatus: "PENDING" }
                                        ]
                                    }
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                { logName: "Wiped down focus lenses following intense material burn", userDefinedDataFields: {} },
                                { logName: "Cleared internal scraps collection bin under cutting bed", userDefinedDataFields: {} },
                                { logName: "Adjusted limit switches to correct minor homing drift", userDefinedDataFields: {} }
                            ]
                        }
                    }
                ]
            }
        }
    });

    // 2. Woodshop and Fabrication Shop
    await prisma.lab.create({
        data: {
            name: "Woodshop and Fabrication Shop",
            userDefinedDataFields: { building: "Innovation Center", campus: "Main Campus" },
            equipment: {
                create: [
                    {
                        equipmentName: "SawStop Safety Table Saw",
                        operationStatus: OperationStatus.OPERATIONAL,
                        userDefinedDataFields: { overview: "Industrial table saw with active skin sensing brake" },
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Brake Cartridge Continuity Audit Delta",
                                    maintenanceIntervalHours: 24,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Read internal computer self diagnostic code arrays", completionStatus: "PENDING" },
                                            { maintenanceTask: "Verify red green status indicator lights sequence", completionStatus: "PENDING" },
                                            { maintenanceTask: "Inspect clearance gap between blade and brake block", completionStatus: "PENDING" }
                                        ]
                                    }
                                },
                                {
                                    configName: "Arbor Shaft Mechanical Alignment Delta",
                                    maintenanceIntervalHours: 500,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Measure blade parallel variance against miter slots", completionStatus: "PENDING" },
                                            { maintenanceTask: "Check trunnion assembly mounting bolt torque values", completionStatus: "PENDING" },
                                            { maintenanceTask: "Lubricate elevation worm gears with dry Teflon spray", completionStatus: "PENDING" }
                                        ]
                                    }
                                },
                                {
                                    configName: "Riving Knife Safe Spacing Delta",
                                    maintenanceIntervalHours: 1000,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Verify splitter align line matching blade path center", completionStatus: "PENDING" },
                                            { maintenanceTask: "Measure height differential to top tooth tip points", completionStatus: "PENDING" },
                                            { maintenanceTask: "Check quick release lever locking pressure thresholds", completionStatus: "PENDING" }
                                        ]
                                    }
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                { logName: "Installed brand new general purpose forty tooth blade", userDefinedDataFields: {} },
                                { logName: "Emptied compressed fine wood dust from inner cabinet", userDefinedDataFields: {} },
                                { logName: "Replaced worn zero clearance table insert plate unit", userDefinedDataFields: {} }
                            ]
                        }
                    },
                    {
                        equipmentName: "Laguna Precision Band Saw",
                        operationStatus: OperationStatus.OPERATIONAL,
                        userDefinedDataFields: { overview: "Heavy duty band saw for resawing and contour shapes" },
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Ceramic Blade Guide Calibration Epsilon",
                                    maintenanceIntervalHours: 100,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Set lateral thrust block space using dollar bill index", completionStatus: "PENDING" },
                                            { maintenanceTask: "Align rear backup ceramic supports behind blade gullets", completionStatus: "PENDING" },
                                            { maintenanceTask: "Clear packed pitch deposits off active ceramic inserts", completionStatus: "PENDING" }
                                        ]
                                    }
                                },
                                {
                                    configName: "Wheel Tire Clean Integrity Check Epsilon",
                                    maintenanceIntervalHours: 600,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Scrape compact sawdust off upper urethane tire band", completionStatus: "PENDING" },
                                            { maintenanceTask: "Check lower drive wheel tire tracking crown balance", completionStatus: "PENDING" },
                                            { maintenanceTask: "Inspect rubber surfaces for deep grooves or cracks", completionStatus: "PENDING" }
                                        ]
                                    }
                                },
                                {
                                    configName: "Drive Belt Tension Tuning Epsilon",
                                    maintenanceIntervalHours: 1200,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Verify motor pulley alignment using straightedge bars", completionStatus: "PENDING" },
                                            { maintenanceTask: "Check v belt deflection depth using finger force", completionStatus: "PENDING" },
                                            { maintenanceTask: "Inspect motor pivot mount links for vibrational cracks", completionStatus: "PENDING" }
                                        ]
                                    }
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                { logName: "Tensioned new half inch three TPI carbon steel blade", userDefinedDataFields: {} },
                                { logName: "Vacuumed fine tracking wheel chamber of packed pine resin", userDefinedDataFields: {} },
                                { logName: "Adjusted cast iron table stop bolt to true ninety degrees", userDefinedDataFields: {} }
                            ]
                        }
                    },
                    {
                        equipmentName: "ShopBot Large CNC Router",
                        operationStatus: OperationStatus.DOWN,
                        userDefinedDataFields: { overview: "Gantry routing machine platform for large sheet wood flatwork" },
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Rack Pinion Gear Mesh Backlash Zeta",
                                    maintenanceIntervalHours: 150,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Clean steel rack tracks with stiff wire brushes", completionStatus: "PENDING" },
                                            { maintenanceTask: "Apply specialized grease compound to spur gears directly", completionStatus: "PENDING" },
                                            { maintenanceTask: "Adjust spring loaded motor plates for tight engagement", completionStatus: "PENDING" }
                                        ]
                                    }
                                },
                                {
                                    configName: "Spindle Fan Dust Filter Service Zeta",
                                    maintenanceIntervalHours: 450,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Remove protective cowl from liquid cooled spindle housing", completionStatus: "PENDING" },
                                            { maintenanceTask: "Blow out radiator fin spaces using low pressure air", completionStatus: "PENDING" },
                                            { maintenanceTask: "Check coolant fluid reservoir levels and mix ratios", completionStatus: "PENDING" }
                                        ]
                                    }
                                },
                                {
                                    configName: "Emergency Stop Circuit Relay Test Zeta",
                                    maintenanceIntervalHours: 900,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Trigger mushroom buttons sequentially during dummy cycle runs", completionStatus: "PENDING" },
                                            { maintenanceTask: "Verify computer controller drops motor line power instantly", completionStatus: "PENDING" },
                                            { maintenanceTask: "Inspect yellow interconnect cables for outer shielding damage", completionStatus: "PENDING" }
                                        ]
                                    }
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                { logName: "Surfaced MDF spoilboard layer using two inch flycutter tool", userDefinedDataFields: {} },
                                { logName: "Replaced faulty x axis proximity limit switch mechanism", userDefinedDataFields: {} },
                                { logName: "Tightened slipping stepper motor shaft coupling hex screws", userDefinedDataFields: {} }
                            ]
                        }
                    }
                ]
            }
        }
    });

    // 3. Electronics and Soldering Bench
    await prisma.lab.create({
        data: {
            name: "Electronics and Soldering Bench",
            userDefinedDataFields: { building: "Science Center", campus: "North Campus" },
            equipment: {
                create: [
                    {
                        equipmentName: "Hakka Digital Soldering Station",
                        operationStatus: OperationStatus.OPERATIONAL,
                        userDefinedDataFields: { overview: "Temperature controlled station for circuit assembly tasks" },
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Heating Tip Resistance Check Eta",
                                    maintenanceIntervalHours: 200,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Measure electrical resistance across element pins using meter", completionStatus: "PENDING" },
                                            { maintenanceTask: "Check leakage voltage path from tip to common ground", completionStatus: "PENDING" },
                                            { maintenanceTask: "File oxidation scale layers off heavy copper core bits", completionStatus: "PENDING" }
                                        ]
                                    }
                                },
                                {
                                    configName: "Chassis Temperature Readout Validation Eta",
                                    maintenanceIntervalHours: 800,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Contact external thermocouple probe directly to hot tip surface", completionStatus: "PENDING" },
                                            { maintenanceTask: "Cross reference digital panel display against gauge measurements", completionStatus: "PENDING" },
                                            { maintenanceTask: "Adjust internal trim pot values to match true values", completionStatus: "PENDING" }
                                        ]
                                    }
                                },
                                {
                                    configName: "Iron Cord Strain Relief Audit Eta",
                                    maintenanceIntervalHours: 1600,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Flex silicone cable ends to identify broken copper strands", completionStatus: "PENDING" },
                                            { maintenanceTask: "Inspect plastic locking connector nuts for thread fractures", completionStatus: "PENDING" },
                                            { maintenanceTask: "Verify integrity of heat shielding wrap layers on handle", completionStatus: "PENDING" }
                                        ]
                                    }
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                { logName: "Tinned iron heating tips with fresh rosin core solder wire", userDefinedDataFields: {} },
                                { logName: "Replaced burned cellulose cleaning sponges inside iron holders", userDefinedDataFields: {} },
                                { logName: "Cleaned flux paste spatters off front interface control face", userDefinedDataFields: {} }
                            ]
                        }
                    },
                    {
                        equipmentName: "Rigol Digital Oscilloscope",
                        operationStatus: OperationStatus.OPERATIONAL,
                        userDefinedDataFields: { overview: "Four channel digital storage oscilloscope for hardware signal debug" },
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Internal Self Compensation Routine Theta",
                                    maintenanceIntervalHours: 300,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Connect probe tips to internal zero point five volt square wave terminal", completionStatus: "PENDING" },
                                            { maintenanceTask: "Adjust probe capacitance trimming screw until square wave is flat", completionStatus: "PENDING" },
                                            { maintenanceTask: "Execute onboard automated calibration routines from system menus", completionStatus: "PENDING" }
                                        ]
                                    }
                                },
                                {
                                    configName: "BNC Port Mechanical Integrity Sweep Theta",
                                    maintenanceIntervalHours: 1200,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Inspect outer grounding rings on coaxial inputs for deformation", completionStatus: "PENDING" },
                                            { maintenanceTask: "Clean internal signal pin receptacles with contact cleaner aerosol", completionStatus: "PENDING" },
                                            { maintenanceTask: "Verify secure bayonet lock feel when rotating standard probe connectors", completionStatus: "PENDING" }
                                        ]
                                    }
                                },
                                {
                                    configName: "Power Supply Voltage Rail Test Theta",
                                    maintenanceIntervalHours: 2400,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Measure internal low voltage test pads with calibrated meter pins", completionStatus: "PENDING" },
                                            { maintenanceTask: "Check cooling fan air current flow for blockage conditions", completionStatus: "PENDING" },
                                            { maintenanceTask: "Confirm main fuse link rating values match factory sticker marks", completionStatus: "PENDING" }
                                        ]
                                    }
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                { logName: "Passed comprehensive built in device system diagnostic checks", userDefinedDataFields: {} },
                                { logName: "Wiped dust coat from LCD protective clear screen panel", userDefinedDataFields: {} },
                                { logName: "Replaced damaged ground lead clip assembly on channel two probe", userDefinedDataFields: {} }
                            ]
                        }
                    },
                    {
                        equipmentName: "Benchtop Adjustable Power Supply",
                        operationStatus: OperationStatus.MAINTENANCE_REQUIRED,
                        userDefinedDataFields: { overview: "Triple output variable DC power station with current limit protection" },
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Current Limit Trip Point Verification Iota",
                                    maintenanceIntervalHours: 250,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Connect high power power resistors across positive output terminals", completionStatus: "PENDING" },
                                            { maintenanceTask: "Slowly dial down current maximum ceilings until foldback clicks occur", completionStatus: "PENDING" },
                                            { maintenanceTask: "Verify front warning alert lamps illuminate during overcurrent events", completionStatus: "PENDING" }
                                        ]
                                    }
                                },
                                {
                                    configName: "Output Ripple Voltage Measurement Iota",
                                    maintenanceIntervalHours: 1000,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Hook scope probes up across binding post pairs under heavy loads", completionStatus: "PENDING" },
                                            { maintenanceTask: "Analyze root mean square noise levels on alternating current scales", completionStatus: "PENDING" },
                                            { maintenanceTask: "Confirm high frequency switcher noise rests below threshold millivolts", completionStatus: "PENDING" }
                                        ]
                                    }
                                },
                                {
                                    configName: "Binding Post Screw Contact Service Iota",
                                    maintenanceIntervalHours: 2000,
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            { maintenanceTask: "Disassemble clear plastic thumb wheels from brass terminal shafts", completionStatus: "PENDING" },
                                            { maintenanceTask: "Clean internal banana plug holes of carbon and grease tracks", completionStatus: "PENDING" },
                                            { maintenanceTask: "Tighten rear enclosure lock nuts holding terminals to frame wall", completionStatus: "PENDING" }
                                        ]
                                    }
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                { logName: "Calibrated voltage display using independent digital reference multimeter", userDefinedDataFields: {} },
                                { logName: "Replaced missing red terminal post screw cap with identical replacement parts", userDefinedDataFields: {} },
                                { logName: "Blew accumulated lint out from rear heatsink cooling fins structure", userDefinedDataFields: {} }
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