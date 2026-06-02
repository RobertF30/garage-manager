const service = require('../services/vehicleService');
const prisma = require("../prismaClient");

let backupVehicles = [];

describe('Vehicle Service - Prisma Integration Tests', () => {

    beforeAll(async () => {
        backupVehicles = await prisma.vehicle.findMany();
    });

    beforeEach(async () => {
        await service.reset();
    });

    afterAll(async () => {
        await service.reset();

        if(backupVehicles.length > 0){
            await prisma.vehicle.createMany({
                data: backupVehicles.map(v => ({
                    owner: v.owner,
                    model: v.model,
                    plate: v.plate,
                    problem: v.problem,
                    status: v.status,
                    cost: Number(v.cost)
                }))
            });
        }
    })

    // -------------------
    // ADD
    // -------------------
    test('addVehicle should create vehicle', async () => {
        const v = await service.addVehicle({
            owner: 'John Doe',
            model: 'BMW',
            plate: 'CJ-01-AAA',
            status: 'Pending',
            problem: 'engine failure',
            cost: 500
        });

        expect(v).toHaveProperty('id');
        expect(v.owner).toBe('John Doe');
    });

    // -------------------
    // GET ALL
    // -------------------
    test('getVehicles should paginate correctly', async () => {
        await service.addVehicle({ owner: 'A', model: 'X', plate: '1', status: 'Pending', problem: 'a', cost: 100 });
        await service.addVehicle({ owner: 'B', model: 'Y', plate: '2', status: 'Completed', problem: 'b', cost: 200 });
        await service.addVehicle({ owner: 'C', model: 'Z', plate: '3', status: 'Pending', problem: 'c', cost: 300 });

        const result = await service.getVehicles(1, 2);

        expect(result.data.length).toBe(2);
        expect(result.total).toBe(3);
    });

    // -------------------
    // GET BY ID
    // -------------------
    test('getVehicleById returns correct vehicle', async () => {
        const v = await service.addVehicle({
            owner: 'Test',
            model: 'Audi',
            plate: 'CJ-99-XYZ',
            status: 'Pending',
            problem: 'flat tire',
            cost: 100
        });

        const found = await service.getVehicleById(v.id);

        expect(found).not.toBeNull();
        expect(found.owner).toBe('Test');
    });

    test('getVehicleById returns null if not found', async () => {
        const found = await service.getVehicleById(99999);
        expect(found).toBeNull();
    });

    // -------------------
    // UPDATE
    // -------------------
    test('updateVehicle updates correctly', async () => {
        const v = await service.addVehicle({
            owner: 'Test',
            model: 'BMW',
            plate: 'CJ-UPDATE',
            status: 'Pending',
            problem: 'oil',
            cost: 100
        });

        const updated = await service.updateVehicle(v.id, {
            owner: 'Test',
            model: 'BMW',
            plate: 'CJ-UPDATE',
            status: 'Completed',
            problem: 'oil',
            cost: 100
        });

        expect(updated.status).toBe('Completed');
    });

    test('updateVehicle returns null if invalid id', async () => {
        const result = await service.updateVehicle(99999, {
            owner: 'X',
            model: 'Y',
            plate: 'Z',
            status: 'Completed',
            problem: 'none',
            cost: 100
        });

        expect(result).toBeNull();
    });

    // -------------------
    // DELETE
    // -------------------
    test('deleteVehicle removes vehicle', async () => {
        const v = await service.addVehicle({
            owner: 'Delete',
            model: 'BMW',
            plate: 'CJ-DEL',
            status: 'Pending',
            problem: 'break',
            cost: 100
        });

        const result = await service.deleteVehicle(v.id);

        expect(result).toBe(true);

        const found = await service.getVehicleById(v.id);
        expect(found).toBeNull();
    });

    test('deleteVehicle returns false for invalid id', async () => {
        const result = await service.deleteVehicle(99999);
        expect(result).toBe(false);
    });

    // -------------------
    // STATS
    // -------------------
    test('getStats returns correct counts', async () => {
        await service.addVehicle({ owner: 'A', model: 'X', plate: '1', status: 'Pending', problem: 'a', cost: 100 });
        await service.addVehicle({ owner: 'B', model: 'Y', plate: '2', status: 'Completed', problem: 'b', cost: 200 });
        await service.addVehicle({ owner: 'C', model: 'Z', plate: '3', status: 'Completed', problem: 'c', cost: 300 });

        const stats = await service.getStats();

        expect(stats.Pending).toBe(1);
        expect(stats.Completed).toBe(2);
    });

    // -------------------
    // RESET
    // -------------------
    test('reset clears database', async () => {
        await service.addVehicle({
            owner: 'A',
            model: 'X',
            plate: '1',
            status: 'Pending',
            problem: 'a',
            cost: 100
        });

        await service.reset();

        const result = await service.getVehicles(1, 10);

        expect(result.total).toBe(0);
    });

});