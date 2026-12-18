import {
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = timestamp("created_at", { withTimezone: true })
  .notNull()
  .defaultNow();

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  /** One's `cu_…` reference: an identifier, not a secret. */
  oneReference: text("one_reference"),
  connectedAt: timestamp("connected_at", { withTimezone: true }),
  createdAt,
});

const userId = text("user_id")
  .notNull()
  .references(() => users.id, { onDelete: "cascade" });

export const cases = pgTable(
  "cases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId,
    disputeId: text("dispute_id").notNull(),
    chargeId: text("charge_id").notNull(),
    /** In the currency's smallest unit, as Stripe sends it. */
    amount: integer("amount").notNull(),
    currency: text("currency").notNull(),
    reason: text("reason").notNull(),
    status: text("status").notNull(),
    customerName: text("customer_name"),
    customerEmail: text("customer_email"),
    description: text("description"),
    chargedAt: timestamp("charged_at", { withTimezone: true }),
    /** How many emails may help. Only the count: the emails stay in Gmail. */
    suggestionCount: integer("suggestion_count"),
    /** The user's draft. Reaches Stripe only when they save or file it. */
    rebuttal: text("rebuttal"),
    /** Last saved to Stripe without submitting. */
    savedAt: timestamp("saved_at", { withTimezone: true }),
    filedAt: timestamp("filed_at", { withTimezone: true }),
    dueBy: timestamp("due_by", { withTimezone: true }),
    createdAt,
  },
  (table) => [unique().on(table.userId, table.disputeId)],
);

/** Only emails the user ticked. Never a full body, only the excerpt. */
export const evidenceItems = pgTable(
  "evidence_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    gmailMessageId: text("gmail_message_id").notNull(),
    evidenceField: text("evidence_field").notNull(),
    /** Cleared once the evidence is filed. */
    excerpt: text("excerpt"),
    approvedAt: timestamp("approved_at", { withTimezone: true }).notNull(),
  },
  (table) => [unique().on(table.caseId, table.gmailMessageId)],
);

export const callOutcome = pgEnum("call_outcome", ["ok", "blocked", "error"]);

/** Every call to One. Never payloads or email content. */
export const activityLog = pgTable(
  "activity_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId,
    app: text("app").notNull(),
    action: text("action").notNull(),
    outcome: callOutcome("outcome").notNull(),
    /** Sent to One as x-request-id. */
    requestId: text("request_id"),
    message: text("message").notNull(),
    createdAt,
  },
  (table) => [index().on(table.userId, table.createdAt)],
);

/** Event ids already handled, so a repeated delivery does nothing. */
export const relayEvents = pgTable("relay_events", {
  id: text("id").primaryKey(),
  eventType: text("event_type").notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
