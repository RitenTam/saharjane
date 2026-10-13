export function normalizePhone(value: string) {
  return value.replace(/[\s()-]/g, "");
}

export function isValidNepalMobile(value: string) {
  const phone = normalizePhone(value);
  return /^9[78]\d{8,}$/.test(phone);
}

export const NEPAL_MOBILE_HINT = "Use a Nepal mobile number starting with 97 or 98 (at least 10 digits).";
