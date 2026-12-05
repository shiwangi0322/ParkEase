const assert = require("node:assert/strict");
const Module = require("node:module");
const test = require("node:test");

const insertedVehicles = [];
const poolStub = {
  async connect() {
    return {
      async query(sql, values = []) {
        const statement = sql.replace(/\s+/g, " ").trim().toLowerCase();

        if (statement.startsWith("select id from vehicles")) {
          return { rows: [] };
        }

        if (statement.startsWith("insert into vehicles")) {
          const [
            user_id,
            vehicle_type,
            vehicle_number,
            brand,
            model,
            color,
            is_default,
            verification_status,
            verification_source,
            verified_at,
          ] = values;
          const vehicle = {
            id: insertedVehicles.length + 1,
            user_id,
            vehicle_type,
            vehicle_number,
            brand,
            model,
            color,
            is_default,
            verification_status,
            verification_source,
            verified_at,
          };
          insertedVehicles.push(vehicle);
          return { rows: [vehicle] };
        }

        return { rows: [] };
      },
      release() {},
    };
  },
};

const dbPath = require.resolve("../db");
const dbModule = new Module(dbPath);
dbModule.filename = dbPath;
dbModule.loaded = true;
dbModule.exports = poolStub;
require.cache[dbPath] = dbModule;

const { createVehicle } = require("../controllers/vehicleController");

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("manual car, bike, and scooter registrations are saved as unverified", async () => {
  insertedVehicles.length = 0;

  for (const [index, vehicle_type] of ["car", "bike", "scooter"].entries()) {
    const res = createResponse();

    await createVehicle(
      {
        user: { id: 7 },
        body: {
          vehicle_type,
          vehicle_number: `MH01AB${String(index + 1).padStart(4, "0")}`,
          brand: "Manual",
          verification_status: "verified",
          verification_source: "untrusted client",
          verified_at: new Date().toISOString(),
        },
      },
      res
    );

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.vehicle.vehicle_type, vehicle_type);
    assert.equal(res.body.vehicle.verification_status, "unverified");
    assert.equal(res.body.vehicle.verification_source, null);
    assert.equal(res.body.vehicle.verified_at, null);
  }

  assert.equal(insertedVehicles.length, 3);
});
