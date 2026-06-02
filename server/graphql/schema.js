const { buildSchema } = require("graphql");
const service = require("../services/vehicleService");
const generator = require("../utils/generator");
const prisma = require("../prismaClient");

const bcrypt = require("bcrypt");
const { generateToken } = require("../utils/auth");
const resetCodes = new Map();

// ======================
// SCHEMA
// ======================
const schema = buildSchema(`
    type Vehicle {
        id: Int
        owner: String
        model: String
        plate: String
        problem: String
        status: String
        cost: Float
    }

    type VehiclePage {
        total: Int
        page: Int
        size: Int
        data: [Vehicle]
    }

    type Stats {
        Pending: Int
        InService: Int
        Completed: Int
    }

    type AuthPayload {
        token: String!
        user: User
    }

    type Log {
        id: Int
        userId: Int
        role: String
        action: String
        createdAt: String
    }

    type SuspiciousUser {
        id: Int
        userId: Int
        reason: String
        score: Int
        createdAt: String
        user: User
    }

    type User {
        id: Int
        email: String
        role: String
        permissions: [String]
    }

    input VehicleInput {
        owner: String!
        model: String!
        plate: String!
        problem: String!
        status: String!
        cost: Float!
    }

    type Query {
        vehicles(page: Int, size: Int): VehiclePage
        vehicle(id: Int!): Vehicle
        stats: Stats

        login(email: String!, password: String!): AuthPayload

        logs: [Log]
        suspiciousUsers: [SuspiciousUser]
        users: [User]
    }

    type Mutation {
        addVehicle(input: VehicleInput): Vehicle
        updateVehicle(id: Int!, input: VehicleInput): Vehicle
        deleteVehicle(id: Int!): String

        startGenerator: String
        stopGenerator: String

        register(email: String!, password: String!): AuthPayload
        
        requestPasswordReset(email: String!): String
        resetPassword(email: String!, code: String!, newPassword: String!): String
    }
`);

// ======================
// AUTH HELPERS
// ======================
function requireAuth(context) {
    if (!context?.user) {
        throw new Error("Not authenticated");
    }
}

function requireAdmin(context) {
    if (!context?.user || context.user.role.toLowerCase() !== "admin") {
        throw new Error("Unauthorized");
    }
}

function requirePermission(context, permission) {
    if (!context?.user) throw new Error("Not authenticated");

    const perms = context.user.permissions || [];

    if (!perms.includes(permission)) {
        throw new Error("Forbidden: missing permission");
    }
}

// ======================
// HELPERS
// ======================
function validate(vehicle) {
    const errors = [];

    if (!vehicle.owner) errors.push("Owner required");
    if (!vehicle.model) errors.push("Model required");
    if (!vehicle.plate) errors.push("Plate required");
    if (!vehicle.problem) errors.push("Problem required");

    const validStatuses = ["Pending", "In Service", "Completed"];
    if (!validStatuses.includes(vehicle.status)) {
        errors.push("Invalid status");
    }

    if (vehicle.cost < 0) {
        errors.push("Cost must be >= 0");
    }

    return errors;
}

// ======================
// LOGGING
// ======================
async function logAction(userId, role, action) {
    try {
        await prisma.log.create({
            data: {
                userId: userId ?? 0,
                role: role ?? "SYSTEM",
                action
            }
        });
    } catch (err) {
        console.error("LOG ERROR:", err.message);
    }
}

// ======================
// SUSPICIOUS DETECTION
// ======================
async function checkSuspicious(userId) {
    if (!userId) return;

    const windowStart = new Date(Date.now() - 30 * 60 * 1000);

    const logs = await prisma.log.findMany({
        where: {
            userId,
            createdAt: { gte: windowStart }
        }
    });

    const failed = logs.filter(l => l.action === "LOGIN_FAILED").length;
    const deletes = logs.filter(l => l.action === "DELETE_VEHICLE").length;
    const updates = logs.filter(l => l.action === "UPDATE_VEHICLE").length;

    const score = failed * 30 + deletes * 15 + updates * 5;

    if (score >= 50) {
        await prisma.suspiciousUser.upsert({
            where: { userId },
            update: {
                score,
                reason: "High-risk activity"
            },
            create: {
                userId,
                score,
                reason: "High-risk activity"
            }
        });
    } else {
        await prisma.suspiciousUser.deleteMany({
            where: { userId }
        });
    }
}

// ======================
// ROOT RESOLVER
// ======================
const root = {

    // ADMIN
    logs: async (args, context) => {
        requireAdmin(context);

        return prisma.log.findMany({
            orderBy: { createdAt: "desc" },
            take: 100
        });
    },

    suspiciousUsers: async (args, context) => {
        requireAdmin(context);

        return prisma.suspiciousUser.findMany({
            orderBy: { createdAt: "desc" },
            include: { user: true }
        });
    },
    users: async (args, context) => {
        requireAdmin(context);

        const users = await prisma.user.findMany({
            include: {
                role: {
                    include: {
                        permissions: { include: { permission: true } }
                    }
                }
            }
        });

        return users.map(u => ({
            id: u.id,
            email: u.email,
            role: u.role.name.toLowerCase(),
            permissions: u.role.permissions.map(p => p.permission.name)
        }));
    },

    // VEHICLES
    vehicles: async ({ page = 1, size = 10 }, context) => {
        requireAuth(context);
        return service.getVehicles(page, size);
    },

    vehicle: async ({ id }, context) => {
        requireAuth(context);
        return service.getVehicleById(id);
    },

    stats: async (args, context) => {
        requireAuth(context);
        const s = await service.getStats();

        return {
            Pending: s["Pending"],
            InService: s["In Service"],
            Completed: s["Completed"]
        };
    },

    // LOGIN
    login: async ({ email, password }) => {
        const user = await prisma.user.findUnique({
            where: { email },
            include: {
                role: {
                    include: {
                        permissions: { include: { permission: true } }
                    }
                }
            }
        });

        if (!user) {
            return null;
        }
        const valid = await bcrypt.compare(password, user.password);

        if (!valid) {
            await logAction(user.id, user.role.name, "LOGIN_FAILED");
            return null;
        }

        await logAction(user.id, user.role.name, "LOGIN_SUCCESS");

        return {
            token: generateToken(user),
            user: {
                id: user.id,
                email: user.email,
                role: user.role.name.toLowerCase(),
                permissions: user.role.permissions.map(p => p.permission.name)
            }
        };
    },

    // VEHICLE ACTIONS
    addVehicle: async ({ input }, context) => {
        requireAuth(context);
        requirePermission(context, "CREATE");

        const result = await service.addVehicle(input);

        await logAction(context.user.id, context.user.role, "ADD_VEHICLE");
        await checkSuspicious(context.user.id);

        return result;
    },

    updateVehicle: async ({ id, input }, context) => {
        requireAuth(context);
        requirePermission(context, "UPDATE")

        const existing = await service.getVehicleById(id);
        if (!existing) throw new Error("Not found");

        const merged = { ...existing, ...input };
        const errors = validate(merged);
        if (errors.length) throw new Error(errors.join(", "));

        const result = await service.updateVehicle(id, input);

        await logAction(context.user.id, context.user.role, "UPDATE_VEHICLE");
        await checkSuspicious(context.user.id);

        return result;
    },

    deleteVehicle: async ({ id }, context) => {
        requireAuth(context);
        requirePermission(context, "DELETE");

        const ok = await service.deleteVehicle(id);
        if (!ok) throw new Error("Not found");

        await logAction(context.user.id, context.user.role, "DELETE_VEHICLE");
        await checkSuspicious(context.user.id);

        return "Deleted";
    },

    // REGISTER
    register: async ({ email, password }) => {
        const role = await prisma.role.findUnique({
            where: { name: "user" }
        });

        const hashed = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: {
                email,
                password: hashed,
                roleId: role.id
            },
            include: {
                role: {
                    include: {
                        permissions: {
                            include: { permission: true }
                        }
                    }
                }
            }
        });

        await logAction(user.id, "user", "REGISTER");

        return {
            token: generateToken(user),
            user: {
                id: user.id,
                email: user.email,
                role: user.role.name.toLowerCase(),
                permissions: user.role.permissions.map(p => p.permission.name)
            }
        };
    },

    // GENERATOR
    startGenerator: (args, context) => {
        requireAuth(context);

        const ok = generator.startGenerator(context.broadcast, service);
        if (!ok) throw new Error("Already running");

        checkSuspicious(context.user.id);
        return "Started";
    },

    stopGenerator: (args, context) => {
        requireAuth(context);

        const ok = generator.stopGenerator();
        if (!ok) throw new Error("Not running");

        checkSuspicious(context.user.id);
        return "Stopped";
    },
    requestPasswordReset: async ({ email }) => {
        const user = await prisma.user.findUnique({ where: { email } });

        if (!user) return "If email exists, reset code sent";

        const code = Math.floor(100000 + Math.random() * 900000);

        resetCodes.set(email, {
            code,
            expires: Date.now() + 10 * 60 * 1000
        });

        console.log("🔐 RESET CODE for", email, ":", code);

        return "If email exists, reset code sent";
    },
    resetPassword: async ({ email, code, newPassword }) => {
        const record = resetCodes.get(email);

        if (!record) throw new Error("No reset request found");

        if (Date.now() > record.expires) {
            resetCodes.delete(email);
            throw new Error("Code expired");
        }

        if (record.code !== parseInt(code)) {
            throw new Error("Invalid code");
        }

        const hashed = await bcrypt.hash(newPassword, 10);

        await prisma.user.updateMany({
            where: { email },
            data: { password: hashed }
        });

        resetCodes.delete(email);

        return "Password successfully updated";
    }
};

module.exports = { schema, root };