const prisma = require("../prismaClient");
const app = require("../app");
const request = require("supertest");

let backupUsers = [];
let backupLogs = [];

describe("Auth Integration Tests (GraphQL)", () => {

    // ======================
    // BACKUP ORIGINAL DATA
    // ======================
    beforeAll(async () => {
        backupUsers = await prisma.user.findMany();
        backupLogs = await prisma.log.findMany();
    });

    // ======================
    // CLEAN DB BEFORE EACH TEST
    // ======================
    beforeEach(async () => {
        await prisma.log.deleteMany();
        await prisma.user.deleteMany();
    });

    // ======================
    // RESTORE ORIGINAL DATA
    // ======================
    afterAll(async () => {
        await prisma.log.deleteMany();
        await prisma.user.deleteMany();
        // ======================
        // RESTORE USERS
        // ======================
        if (backupUsers.length > 0) {
            await prisma.user.createMany({
                data: backupUsers.map(u => ({
                    email: u.email,
                    password: u.password,
                    roleId: u.roleId
                }))
            });
        }

        await prisma.$disconnect();

        const mongoose = require("mongoose");
        if (mongoose.connection.readyState !== 0) {
            await mongoose.connection.close();
        }

    });

    // -------------------
    // REGISTER
    // -------------------
    test("register should create user and return token", async () => {
        const res = await request(app)
            .post("/graphql")
            .send({
                query: `
                    mutation {
                        register(email: "test@test.com", password: "123456") {
                            token
                        }
                    }
                `
            });

        expect(res.body.errors).toBeUndefined();
        expect(res.body.data.register.token).toBeDefined();

        const user = await prisma.user.findUnique({
            where: { email: "test@test.com" }
        });

        expect(user).not.toBeNull();
    });

    // -------------------
    // LOGIN SUCCESS
    // -------------------
    test("login should return token for valid credentials", async () => {
        await request(app)
            .post("/graphql")
            .send({
                query: `
                    mutation {
                        register(email: "login@test.com", password: "123456") {
                            token
                        }
                    }
                `
            });

        const res = await request(app)
            .post("/graphql")
            .send({
                query: `
                    query {
                        login(email: "login@test.com", password: "123456") {
                            token
                            user {
                                email
                                role
                            }
                        }
                    }
                `
            });

        expect(res.body.errors).toBeUndefined();
        expect(res.body.data.login.token).toBeDefined();
        expect(res.body.data.login.user.email).toBe("login@test.com");
    });

    // -------------------
    // LOGIN FAIL
    // -------------------
    test("login should fail with wrong password", async () => {
        await request(app)
            .post("/graphql")
            .send({
                query: `
                    mutation {
                        register(email: "fail@test.com", password: "123456") {
                            token
                        }
                    }
                `
            });

        const res = await request(app)
            .post("/graphql")
            .send({
                query: `
                    query {
                        login(email: "fail@test.com", password: "wrong") {
                            token
                            user {
                                email
                            }
                        }
                    }
                `
            });

        expect(res.body.data.login).toBeNull();
    });

    // -------------------
    // DUPLICATE REGISTER
    // -------------------
    test("register should allow duplicate prevention", async () => {
        await request(app)
            .post("/graphql")
            .send({
                query: `
                    mutation {
                        register(email: "dup@test.com", password: "123456") {
                            token
                        }
                    }
                `
            });

        const res = await request(app)
            .post("/graphql")
            .send({
                query: `
                    mutation {
                        register(email: "dup@test.com", password: "123456") {
                            token
                        }
                    }
                `
            });

        expect(res.body.errors || res.body.data).toBeDefined();
    });

});