export const termsEffectiveDate = "2026-12-09";
export const privacyEffectiveDate = "2026-12-09";

// Bump this version when changes require existing users to agree again.
export const requiredAgreementVersion = "2026-12-09";

export const signupAgreement = 'I’m 18 or older, and I’m a parent, guardian, or authorized adult creating this account. I agree to the <a href="/terms">Terms</a> and <a href="/privacy">Privacy note</a>.';

export const agreementSummary = [
  "Stories are for personal, non-commercial use with a child in your care.",
  "You can print and keep your stories for personal use. StoryPal owns its templates.",
  "Keep stories safe and leave out details that identify a child.",
  "Read and review stories before using them, and supervise your child.",
  "StoryPal does not provide therapy or medical advice.",
];

export function formatEffectiveDate(date) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" })
    .format(new Date(date));
}
