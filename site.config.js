/* Site configuration: the only file the Chamber should need to edit.
   Text tokens left as "" are simply not shown. */
window.NVC_CONFIG = {
  // Where the weekly data export lives. Relative ("data") when the data is
  // deployed next to the page; or an absolute URL such as
  // "https://<owner>.github.io/nvc-dc-data/data" if hosted separately (that host must allow CORS).
  DATA_BASE_URL: "data",

  // Analyst "Potential impact" label on policy items (Restrictive / Supportive / ...). Hidden by default.
  SHOW_POTENTIAL_IMPACT: false,

  // Default region for the stories feed: "nova" or "all".
  DEFAULT_FEED_REGION: "nova",

  // Show an "update pending" note if the data is older than this many days.
  STALE_AFTER_DAYS: 14,

  // Text tokens
  CHAMBER_NAME: "Northern Virginia Chamber",
  CHAMBER_URL: "https://nvcbusiness.org",

  // Social links shown in the footer (from the NVC Brand Guidelines 2026). Remove a line to hide it.
  SOCIAL: [
    { network: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/company/northern-virginia-chamber-of-commerce" },
    { network: "facebook", label: "Facebook", url: "https://www.facebook.com/NorthernVirginiaChamber" },
    { network: "youtube", label: "YouTube", url: "https://www.youtube.com/@Northern-Virginia-Chamber" }
  ],
  PAGE_TITLE: "Data Centers in Northern Virginia",
  INTRO_COPY: "What data centers contribute to Northern Virginia communities, with sources, and the public decisions ahead.",
  FEED_HEADING: "Community impact stories",
  POLICY_HEADING: "Northern Virginia data center policy tracker",
  CONTACT_EMAIL: "",          // e.g. "policy@nvcbusiness.org"
  LEGAL_NOTICE: "",           // Chamber legal / disclaimer line
  TASK_FORCE_CREDIT: ""       // e.g. "Research compiled for the NVC Data Center Task Force"
};
