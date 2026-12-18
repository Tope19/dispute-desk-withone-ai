import { defineConnectApp } from "@withone/connect/config";

export default defineConnectApp({
  name: "Dispute Desk",
  redirectUris: ["http://localhost:3000/api/one/callback"],
  reason:
    "Builds chargeback evidence from emails you choose; you approve before anything is filed",
  ask: {
    stripe: {
      access: "custom",
      actions: [
        "listDisputes",
        "retrieveADispute",
        "retrieveACharge",
        "retrieveACustomer",
        "updateADispute", // save or file evidence, only after a click
      ],
    },
    // Search returns ids only; each message is then read on its own.
    gmail: {
      access: "custom",
      actions: ["listAUserSGmailMessages", "getAUserSGmailMessage"],
    },
  },
});
