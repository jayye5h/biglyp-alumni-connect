/**
 * Content safety — flag messages that may indicate
 * self-harm, ragging or other sensitive content.
 *
 * Returns null if safe, or a reason string if flagged.
 */

const HARM_PATTERNS = [
  /\b(sui?cid|self[- ]?harm|end\s+(my|it\s+all)|kill\s+my\s?self)\b/i,
  /\b(ragg?ing|hazing|bully|threaten)\b/i,
  /\b(assault|abuse|harass)\b/i,
];

export function checkContent(text: string): string | null {
  for (const pattern of HARM_PATTERNS) {
    if (pattern.test(text)) {
      return "sensitive_content_flagged";
    }
  }
  return null;
}

/**
 * Check if a user is under 18 based on date of birth.
 * Returns true if parental consent is required.
 */
export function requiresParentalConsent(dob: Date): boolean {
  const today = new Date();
  const age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    return age - 1 < 18;
  }
  return age < 18;
}
