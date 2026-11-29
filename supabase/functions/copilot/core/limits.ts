// Registry of things the data CANNOT answer. Matched deterministically before the model runs, then also exposed as a tool.
export interface Limit { id: string; patterns: RegExp[]; topic: string; why: string; can_say_instead: string }
export const LIMITS: Limit[] = [
  { id: "occupancy", patterns: [/occupan/i, /capacit/i, /venue (size|limit)/i, /concurrent/i, /at once/i, /crowd (density|size)/i, /how many (people )?(were )?(inside|on site)/i],
    topic: "Concurrent venue occupancy / capacity", why: "Historical check-ins record admissions but no exit events, so occupancy cannot be derived. The plan's 3,500 limit and 7,000 ceiling are unverified assumptions.",
    can_say_instead: "Distinct verified attendees per day and arrivals per hour (arrivals, not occupancy)." },
  { id: "demographics", patterns: [/\bage(d|s)?\b/i, /demograph/i, /gender/i, /\bmale|female\b/i, /which college/i, /institution of/i],
    topic: "Attendee age, gender or institution (historical)", why: "The 2025 dataset has no age, gender or institution fields. Age bands in the plan are assumptions, not observations.",
    can_say_instead: "Attendance by campaign, registration status and day." },
  { id: "causality", patterns: [/\bcaus(e|ed|al|ality)\b/i, /incremental/i, /because of/i, /led to/i, /responsible for/i, /driv(e|en|ing) (the )?(lift|attendance)/i],
    topic: "Causal or incremental impact", why: "Attribution is first-touch and there is no experiment design in the 2025 data, so causal or incremental claims are unsupported.",
    can_say_instead: "Which campaign first touched each attendee, and cost per attributed attendee, labelled as first-touch." },
  { id: "unique_reach", patterns: [/unique (reach|people|persons|individuals|users)/i, /(reach|reached).*unique/i, /reached.*(people|individuals)/i, /how many people (saw|reached)/i],
    topic: "Unique people reached", why: "Reported reach is anonymous platform counts; summing it does not give unique people.",
    can_say_instead: "Identified external people (person-level records) and registrations." },
  { id: "revenue", patterns: [/ticket (price|sales)/i, /revenue/i, /profit/i, /margin/i, /\bROI\b/],
    topic: "Ticket price, revenue, profit", why: "Neither dataset contains ticket prices, revenue or event costs other than marketing spend.", can_say_instead: "Marketing spend and cost per attendee." },
  { id: "geography", patterns: [/\bcity\b/i, /geograph/i, /pin ?code/i, /which area/i, /neighbou?rhood/i],
    topic: "Geography", why: "Neither dataset records where people live or study.", can_say_instead: "Nothing on location is available." },
  { id: "individuals", patterns: [/who (is|was|are)\b/i, /list (the )?(names|attendees|people)/i, /name of (the )?(attendee|person|registrant)/i, /show me .*(attendee|person)/i],
    topic: "Individual person records", why: "The app exposes aggregates only; person-level records are private by design.", can_say_instead: "Counts and rates." },
  { id: "sponsors", patterns: [/sponsor(ship)? (cash|payment|pipeline|revenue)/i],
    topic: "Sponsor pipeline or cash", why: "Sponsorship data is not part of this app's dataset (Challenge A only).", can_say_instead: "Whether the plan's national-star idea has sponsor approval recorded (planning mode)." },
  { id: "future_actuals", patterns: [/(actual|observed|real) (result|lift|attendance) (for|of) (the )?(2026|2027|next|new delhi)/i],
    topic: "Observed results for the next edition", why: "Observation tables start empty; plan values are forecasts. Until observations are entered, results are 'awaiting data'.", can_say_instead: "The planned gates and what data is still missing." },
];
export function matchLimits(text: string): Limit[] { return LIMITS.filter(l => l.patterns.some(p => p.test(text))); }
export function limitsHint(text: string): string | null {
  const m = matchLimits(text); if (!m.length) return null;
  return "SYSTEM NOTE (deterministic check): this question touches known data limits:\n" + m.map(l => `- ${l.topic}: ${l.why} Offer instead: ${l.can_say_instead}`).join("\n") + "\nDo not answer the limited part from memory; say plainly that the data cannot support it, then offer the alternative.";
}
