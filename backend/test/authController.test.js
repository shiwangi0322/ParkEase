const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const Module = require("node:module");
const jwt = require("jsonwebtoken");
const test = require("node:test");

const users = [];
const poolStub = {
  async query(sql, values = []) {
    const statement = sql.replace(/\s+/g, " ").toLowerCase();

    if (statement.includes("select email, mobile_number from users")) {
      return {
        rows: users.filter(
          (user) =>
            user.email.toLowerCase() === values[0] ||
            user.mobile_number === values[1]
        ).slice(0, 1),
      };
    }

    if (statement.includes("insert into users")) {
      const [name, email, mobileNumber, password] = values;
      const existingEmail = users.find((user) => user.email === email);
      if (existingEmail) {
        throw Object.assign(new Error("duplicate email"), {
          code: "23505",
          constraint: "users_email_key",
        });
      }

      const existingMobile = users.find((user) => user.mobile_number === mobileNumber);
      if (existingMobile) {
        throw Object.assign(new Error("duplicate mobile"), {
          code: "23505",
          constraint: "users_mobile_number_unique_idx",
        });
      }

      const user = {
        id: users.length + 1,
        name,
        email,
        mobile_number: mobileNumber,
        password,
      };
      users.push(user);
      return {
        rows: [{
          id: user.id,
          name: user.name,
          email: user.email,
          mobile_number: user.mobile_number,
        }],
      };
    }

    if (statement.includes("where lower(email) = $1")) {
      return {
        rows: users.filter((user) => user.email.toLowerCase() === values[0]).slice(0, 1),
      };
    }

    if (statement.includes("where mobile_number = $1")) {
      return {
        rows: users.filter((user) => user.mobile_number === values[0]).slice(0, 1),
      };
    }

    throw new Error(`Unexpected SQL in auth test: ${statement}`);
  },
};

const dbPath = require.resolve("../db");
const dbModule = new Module(dbPath);
dbModule.filename = dbPath;
dbModule.loaded = true;
dbModule.exports = poolStub;
require.cache[dbPath] = dbModule;

process.env.JWT_SECRET = crypto.randomBytes(32).toString("hex");
const { login, register } = require("../controllers/authController");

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

async function seedExistingUser() {
  users.length = 0;
  users.push({
    id: 1,
    name: "Existing User",
    email: "existing@example.com",
    mobile_number: null,
    password: await bcrypt.hash("correct-password", 10),
  });
}

test.beforeEach(seedExistingUser);

test("legacy users with no mobile number can still sign in by email", async () => {
  const res = createResponse();

  await login(
    { body: { identifier: " Existing@Example.com ", password: "correct-password" } },
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(typeof res.body.token, "string");
  assert.equal(jwt.verify(res.body.token, process.env.JWT_SECRET).id, 1);
  assert.equal(res.body.user.email, "existing@example.com");
});

test("registration stores a normalized mobile number and supports email and mobile login", async () => {
  const registerResponse = createResponse();

  await register({
    body: {
      name: "New User",
      email: "New.User@Example.com",
      mobile_number: "98765 43210",
      password: "secure-password",
    },
  }, registerResponse);

  assert.equal(registerResponse.statusCode, 201);
  assert.equal(registerResponse.body.user.email, "new.user@example.com");
  assert.equal(registerResponse.body.user.mobile_number, "+919876543210");
  assert.notEqual(users[1].password, "secure-password");

  const emailLoginResponse = createResponse();
  await login({
    body: { identifier: "new.user@example.com", password: "secure-password" },
  }, emailLoginResponse);
  assert.equal(emailLoginResponse.statusCode, 200);

  const mobileLoginResponse = createResponse();
  await login({
    body: { identifier: "+91 98765-43210", password: "secure-password" },
  }, mobileLoginResponse);
  assert.equal(mobileLoginResponse.statusCode, 200);
});

test("registration rejects duplicate email and mobile numbers", async () => {
  users[0].mobile_number = "+919876543210";

  const duplicateEmailResponse = createResponse();
  await register({
    body: {
      name: "Duplicate Email",
      email: "EXISTING@example.com",
      mobile_number: "9876543211",
      password: "secure-password",
    },
  }, duplicateEmailResponse);
  assert.equal(duplicateEmailResponse.statusCode, 409);
  assert.match(duplicateEmailResponse.body.message, /email already registered/i);

  const duplicateMobileResponse = createResponse();
  await register({
    body: {
      name: "Duplicate Mobile",
      email: "new@example.com",
      mobile_number: "+91 98765 43210",
      password: "secure-password",
    },
  }, duplicateMobileResponse);
  assert.equal(duplicateMobileResponse.statusCode, 409);
  assert.match(duplicateMobileResponse.body.message, /mobile number already registered/i);
});

test("invalid identifiers and passwords return validation and credential errors", async () => {
  const invalidIdentifierResponse = createResponse();
  await login({
    body: { identifier: "not-an-email-or-mobile", password: "secure-password" },
  }, invalidIdentifierResponse);
  assert.equal(invalidIdentifierResponse.statusCode, 400);

  const incorrectPasswordResponse = createResponse();
  await login({
    body: { email: "existing@example.com", password: "incorrect-password" },
  }, incorrectPasswordResponse);
  assert.equal(incorrectPasswordResponse.statusCode, 401);
  assert.match(incorrectPasswordResponse.body.message, /invalid email\/mobile number or password/i);
});
