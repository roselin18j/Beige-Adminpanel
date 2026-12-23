// Turns stored keys such as PICKUP_SCHEDULED or SKIN_AI into words for the screen.
const special = {
  SKIN_AI: "SkinAI", LOOK_AI: "LookAI", AI_SAFETY: "AI safety rules", AI_SCAN_LOGS: "AI scan logs",
  AI_DERM_AUDIT: "Dermatologist audit", CMS: "Content management", SKINAI_PROMO: "SkinAI promotion",
  LOOKAI_PROMO: "LookAI promotion",
};

export const readableLabel = (value) => {
  const key = String(value || "");
  const words = key.replace(/_/g, " ").toLowerCase();
  return special[key] || words.charAt(0).toUpperCase() + words.slice(1);
};
