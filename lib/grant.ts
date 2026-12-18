import { ACTIONS, type ActionRoute, type App } from "./one-actions";

/** The parts of One's connection we need to explain a grant. */
type Connection = {
  platform: string;
  access:
    | { policy: "full" }
    | { policy: "methods"; methods: string[]; access?: string[] }
    | { policy: "actions"; actions: { actionId: string }[] };
};

export type AppGrant = {
  app: App;
  connected: boolean;
  /** Each action we asked for, and whether the user allows it. */
  actions: { label: string; allowed: boolean }[];
};

export const APP_NAMES: Record<App, string> = {
  stripe: "Stripe",
  gmail: "Gmail",
};

const ACTION_LABELS: Record<string, string> = {
  listConnections: "Check what you allow",
  listDisputes: "See your cases",
  retrieveDispute: "Open a case",
  retrieveCharge: "See the payment",
  retrieveCustomer: "See the customer",
  updateDispute: "Add your proof to a case",
  listMessages: "Search your emails",
  getMessage: "Read an email",
  sendEmail: "Send an email",
};

export const actionLabel = (action: string) => ACTION_LABELS[action] ?? action;

function allows({ access }: Connection, route: ActionRoute): boolean {
  if (access.policy === "full") return true;
  if (access.policy === "actions") {
    return access.actions.some(({ actionId }) => actionId === route.actionId);
  }
  const level = route.method === "GET" ? "read" : "write";
  return access.access
    ? access.access.includes(level)
    : access.methods.includes(route.method ?? "");
}

/** What the user allows today, next to what Dispute Desk asked for. */
export function describeGrant(connections: Connection[]): AppGrant[] {
  return (Object.keys(ACTIONS) as App[]).map((app) => {
    const connection = connections.find(({ platform }) => platform === app);
    const requested = Object.entries<ActionRoute>(ACTIONS[app]).filter(
      ([action]) => action !== "sendEmail",
    );
    return {
      app,
      connected: connection !== undefined,
      actions: requested.map(([action, route]) => ({
        label: actionLabel(action),
        allowed: connection !== undefined && allows(connection, route),
      })),
    };
  });
}
