// The local demo now uses a durable SQLite backend with server-enforced
// authentication and authorization. Supabase remains available as a future
// production backend, but it is not required to run this build.
export const demoMode = true;

export const demoPatientId = "demo-patient";
export const demoProviderId = "demo-provider";
export const demoInstitutionId = "demo-institution";
export const demoAdminId = "demo-admin";

export const modeLabel = "Secure local backend · SQLite demo data";
