// ============================================================
// Business facts — single source of truth for sitewide claims.
// Derek has been licensed and installing systems since 1992
// (the experience metric); the COMPANY was founded in 2010.
// Do NOT hardcode "X years" or review counts in pages.
// ============================================================

/** Start of Derek's licensed installation experience (experience metric). */
export const LICENSE_YEAR = 1992;

/** Year You Need L.E.D. was founded (company tenure metric). */
export const FOUNDED_YEAR = 2010;

export const YEARS_EXPERIENCE = new Date().getFullYear() - LICENSE_YEAR;

/** e.g. "34+ Years" — for headings, badges, titles */
export const YEARS_EXPERIENCE_LABEL = `${YEARS_EXPERIENCE}+ Years`;

/** e.g. "34+ years" — for body copy and meta descriptions */
export const YEARS_EXPERIENCE_TEXT = `${YEARS_EXPERIENCE}+ years`;

/** Company tenure since founding — e.g. 16 in 2026 */
export const YEARS_IN_BUSINESS = new Date().getFullYear() - FOUNDED_YEAR;

export const CLIENT_COUNT_LABEL = "500+ Satisfied Clients";

export const GOOGLE_REVIEW_COUNT = 36;

export const GOOGLE_RATING = "5.0";

export const GOOGLE_REVIEWS_TEXT = `${GOOGLE_REVIEW_COUNT} verified Google reviews`;

export const HOURS = {
  weekdays: "Monday - Friday: 8:00 AM - 6:00 PM",
  saturday: "Saturday: 9:00 AM - 2:00 PM",
  sunday: "Sunday: Closed",
};
