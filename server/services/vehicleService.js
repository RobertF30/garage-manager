const prisma = require("../prismaClient");

// ----------------------
// CREATE
// ----------------------
async function addVehicle(vehicle) {
    return await prisma.vehicle.create({
        data: {
            owner: vehicle.owner,
            model: vehicle.model,
            plate: vehicle.plate,
            problem: vehicle.problem,
            status: vehicle.status,
            cost: Number(vehicle.cost)
        }
    });
}

// ----------------------
// READ ALL (pagination)
// ----------------------
async function getVehicles(page, size) {
    page = Math.max(1, page);
    size = Math.max(1, size);

    const skip = (page - 1) * size;

    const [data, total] = await Promise.all([
        prisma.vehicle.findMany({
            skip,
            take: size,
            orderBy: { id: "asc" }
        }),
        prisma.vehicle.count()
    ]);

    return {
        total,
        page,
        size,
        data
    };
}

// ----------------------
// READ ONE
// ----------------------
async function getVehicleById(id) {
    return await prisma.vehicle.findUnique({
        where: { id: Number(id) }
    });
}

// ----------------------
// UPDATE
// ----------------------
async function updateVehicle(id, updated) {
    try {
        return await prisma.vehicle.update({
            where: { id: Number(id) },
            data: {
                owner: updated.owner,
                model: updated.model,
                plate: updated.plate,
                problem: updated.problem,
                status: updated.status,
                cost: Number(updated.cost)
            }
        });
    } catch (err) {
        return null;
    }
}

// ----------------------
// DELETE
// ----------------------
async function deleteVehicle(id) {
    try {
        await prisma.vehicle.delete({
            where: { id: Number(id) }
        });
        return true;
    } catch (err) {
        return false;
    }
}

// ----------------------
// STATS
// ----------------------
async function getStats() {
    const grouped = await prisma.vehicle.groupBy({
        by: ["status"],
        _count: {
            status: true
        }
    });

    const stats = {
        Pending: 0,
        "In Service": 0,
        Completed: 0
    };

    grouped.forEach(g => {
        stats[g.status] = g._count.status;
    });

    return stats;
}

// ----------------------
// RESET (for testing)
// ----------------------
async function reset() {
    await prisma.vehicle.deleteMany();
}

module.exports = {
    addVehicle,
    getVehicles,
    getVehicleById,
    updateVehicle,
    deleteVehicle,
    getStats,
    reset
};