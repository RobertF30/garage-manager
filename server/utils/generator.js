const { faker } = require("@faker-js/faker");

let interval = null;
let service = null;

// ----------------------
// VEHICLE GENERATION
// ----------------------
function generateVehicle() {
    const statuses = ["Pending", "In Service", "Completed"];

    return {
        owner: faker.name.fullName(),          // ✅ FIXED
        model: faker.vehicle.vehicle(),        // OK in v7
        plate: faker.vehicle.vrm(),           // OK
        problem: faker.lorem.words(3),
        status: faker.helpers.arrayElement(statuses),
        cost: faker.datatype.number({         // ❌ NOT number.int in v7
            min: 50,
            max: 2000
        })
    };
}

// ----------------------
// START GENERATOR
// ----------------------
function startGenerator(broadcast, injectedService) {
    if (interval) return false;

    service = injectedService;

    interval = setInterval(async () => {
        try {
            for (let i = 0; i < 3; i++) {
                const v = generateVehicle();
                await service.addVehicle(v);
            }

            broadcast({ type: "NEW_DATA" });

        } catch (err) {
            console.error("Generator error:", err.message);
        }
    }, 3000);

    return true;
}

// ----------------------
// STOP GENERATOR
// ----------------------
function stopGenerator() {
    if (!interval) return false;

    clearInterval(interval);
    interval = null;
    service = null;

    return true;
}

module.exports = {
    startGenerator,
    stopGenerator
};