// Public site settings. Never include service keys, staff credentials or private contacts.
window.VJ_CONFIG = Object.freeze({
  launchEnabled: false,
  supabaseUrl: "",
  publishableKey: "",
  whatsappNumber: "27733129398", // Approved admissions line e.g. 27 followed by 9 digits
  phone: "073 312 9398",
  email: "VandJstudentacc8@gmail.com",
  // Leave address blank until the public entrance has been confirmed.
  area: "Bloemfontein Central",
  address: "12 President Brand Street, Bloemfontein Central, Bloemfontein",
  transport: "",
  rates: {
    // Monthly per student, deposit per student (rand). null = awaiting confirmation.
    // Set e.g. confirmedFor to the applicable intake, and inclusions to approved text.
    single: { monthly: null, deposit: null, inclusions: "", confirmedFor: "" },
    shared: { monthly: null, deposit: null, inclusions: "", confirmedFor: "" }
  },
  // Show an approved statement only with its scope, source and expiry.
  accreditation: { statement: "", scope: "", evidenceUrl: "", validUntil: "" },
  security: ""
});
