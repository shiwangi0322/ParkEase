const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function isValidEmail(value) {
  const email = normalizeEmail(value);
  return email.length <= 254 && EMAIL_PATTERN.test(email);
}

function normalizeMobileNumber(value) {
  if (typeof value !== "string") {
    return null;
  }

  const mobile = value.trim().replace(/[\s().-]/g, "");

  if (/^[6-9]\d{9}$/.test(mobile)) {
    return `+91${mobile}`;
  }

  if (/^91[6-9]\d{9}$/.test(mobile)) {
    return `+${mobile}`;
  }

  if (/^\+91[6-9]\d{9}$/.test(mobile)) {
    return mobile;
  }

  if (/^\+[1-9]\d{7,14}$/.test(mobile)) {
    return mobile;
  }

  return null;
}

function normalizeLoginIdentifier(value) {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  const identifier = value.trim();

  if (identifier.includes("@")) {
    const email = normalizeEmail(identifier);
    return isValidEmail(email) ? { type: "email", value: email } : null;
  }

  const mobileNumber = normalizeMobileNumber(identifier);
  return mobileNumber ? { type: "mobile", value: mobileNumber } : null;
}

module.exports = {
  isValidEmail,
  normalizeEmail,
  normalizeLoginIdentifier,
  normalizeMobileNumber,
};
