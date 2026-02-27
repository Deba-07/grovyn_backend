const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../src/app");
const User = require("../src/models/user.model");

let mongoServer;
let token;
let adminToken;

beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    process.env.JWT_SECRET = "testsecret";
});

afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
});

describe("Auth & Payment Flow", () => {
    test("Register user", async () => {
        const res = await request(app).post("/api/auth/register").send({
            name: "Test",
            email: "test@test.com",
            password: "123456"
        });

        expect(res.statusCode).toBe(201);
    });

    test("Login user", async () => {
        const res = await request(app).post("/api/auth/login").send({
            email: "test@test.com",
            password: "123456"
        });

        token = res.body.data.accessToken;
        expect(res.statusCode).toBe(200);
    });

    test("Create payment", async () => {
        const res = await request(app)
            .post("/api/payments/create")
            .set("Authorization", `Bearer ${token}`);

        expect(res.statusCode).toBe(201);
    });

    test("Promote user to admin", async () => {
        const user = await User.findOne({ email: "test@test.com" });
        user.role = "ADMIN";
        await user.save();

        const res = await request(app)
            .post("/api/auth/login")
            .send({
                email: "test@test.com",
                password: "123456"
            });

        adminToken = res.body.data.accessToken;

        expect(res.statusCode).toBe(200);
    });

    test("Admin fetch users", async () => {
        const res = await request(app)
            .get("/api/admin/users")
            .set("Authorization", `Bearer ${adminToken}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
    });

    test("Non-admin cannot access admin route", async () => {
        const res = await request(app)
            .get("/api/admin/users")
            .set("Authorization", `Bearer invalidtoken`);

        expect(res.statusCode).toBe(401);
    });
});