const assert = require("node:assert/strict");
const test = require("node:test");
const {
  isValidEmail,
  normalizeEmail,
  normalizeLoginIdentifier,
  normalizeMobileNumber,
} = require("../utils/authValidation");

test("normalizes email addresses for case-insensitive lookup", () => {
  assert.equal(normalizeEmail("  Jane.Doe@Example.com "), "jane.doe@example.com");
  assert.equal(isValidEmail("jane.doe@example.com"), true);
  assert.equal(isValidEmail("not-an-email"), false);
});

test("normalizes Indian mobile input to one unique E.164 value", () => {
  assert.equal(normalizeMobileNumber("98765 43210"), "+919876543210");
  assert.equal(normalizeMobileNumber("+91 98765-43210"), "+919876543210");
  assert.equal(normalizeMobileNumber("919876543210"), "+919876543210");
});

test("accepts valid international E.164 numbers and rejects invalid mobile input", () => {
  assert.equal(normalizeMobileNumber("+14155552671"), "+14155552671");
  assert.equal(normalizeMobileNumber("12345"), null);
  assert.equal(normalizeMobileNumber("0123456789"), null);
});

test("classifies login identifiers without confusing invalid values for emails", () => {
  assert.deepEqual(normalizeLoginIdentifier("JANE@example.com"), {
    type: "email",
    value: "jane@example.com",
  });
  assert.deepEqual(normalizeLoginIdentifier("9876543210"), {
    type: "mobile",
    value: "+919876543210",
  });
  assert.equal(normalizeLoginIdentifier("bad@"), null);
  assert.equal(normalizeLoginIdentifier(""), null);
});
