export const EVENTS = [
  "OTP", "WELCOME", "ORDER_CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED",
  "REFUND_ISSUED", "RETURN_UPDATES", "ABANDONED_CART", "AI_RESULTS_READY",
  "RE_SCAN_REMINDER",
];

export const CHANNELS = ["EMAIL", "SMS", "WHATSAPP"];

export const eventLabels = {
  OTP: "OTP",
  WELCOME: "Welcome",
  ORDER_CONFIRMED: "Order Confirmed",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUND_ISSUED: "Refund Issued",
  RETURN_UPDATES: "Return Updates",
  ABANDONED_CART: "Abandoned Cart",
  AI_RESULTS_READY: "AI Results Ready",
  RE_SCAN_REMINDER: "Re-scan Reminder",
};

export const channelLabels = {
  EMAIL: "Email",
  SMS: "SMS",
  WHATSAPP: "WhatsApp",
};

export const initialForm = {
  event: "WELCOME",
  channel: "EMAIL",
  name: "",
  subject: "",
  body: "",
  active: true,
  providerTemplateName: "",
  providerTemplateId: "",
  language: "en",
};
