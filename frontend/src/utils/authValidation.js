const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_MOBILE_PATTERN = /^(?:[6-9]\d{9}|91[6-9]\d{9}|\+91[6-9]\d{9})$/;
const INTERNATIONAL_MOBILE_PATTERN = /^\+[1-9]\d{7,14}$/;

export function isValidEmail(value) {
  const email = typeof value === "string" ? value.trim() : "";
  return email.length <= 254 && EMAIL_PATTERN.test(email);
}

export function isValidMobileNumber(value) {
  if (typeof value !== "string") return false;
  const mobile = value.trim().replace(/[\s().-]/g, "");
  return INDIAN_MOBILE_PATTERN.test(mobile) || INTERNATIONAL_MOBILE_PATTERN.test(mobile);
}
