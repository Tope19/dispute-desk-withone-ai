/**
 * One's actions, from `one actions find`. Naming the method and path saves the
 * SDK a lookup on every call.
 */
export const ACTIONS = {
  stripe: {
    listDisputes: {
      actionId: "conn_mod_def::GJ7KsRfrJ8A::KISShve_QdOt-I_-uip5Fg",
      method: "GET",
      path: "/disputes",
    },
    retrieveDispute: {
      actionId: "conn_mod_def::GJ7KxuKUi1M::j3Hh5cavS0a97_zAyK-BwA",
      method: "GET",
      path: "/disputes/{{dispute}}",
    },
    retrieveCharge: {
      actionId: "conn_mod_def::GJ7KxOJBq2U::IhwXfAAfSMKmxKgHD2Kx7A",
      method: "GET",
      path: "/charges/{{charge}}",
    },
    retrieveCustomer: {
      actionId: "conn_mod_def::GJ7KxewcUaA::6QfvWQD8QSOAFd_QzJo_GQ",
      method: "GET",
      path: "/customers/{{customer}}",
    },
    /** Stripe files the evidence unless `submit` is explicitly false. */
    updateDispute: {
      actionId: "conn_mod_def::GJ7K7i6fj2o::Kma1UNhmSpCr7hgkKgopww",
      method: "POST",
      path: "/disputes/{{dispute}}",
    },
  },
  gmail: {
    listMessages: {
      actionId: "conn_mod_def::GJ3odOE-fdw::ijLww5s-SCSplLQtLpxkrw",
      method: "GET",
      path: "/gmail/v1/users/{{userId}}/messages",
    },
    getMessage: {
      actionId: "conn_mod_def::GJ3ocvMGOS8::D__3BgQSSzWtDUoOqLuX2A",
      method: "GET",
      path: "/gmail/v1/users/{{userId}}/messages/{{id}}",
    },
    /** Never requested. Only used to show that One blocks it. */
    sendEmail: { actionId: "conn_mod_def::GGXAjWkZO8U::uMc1LQIHTTKzeMm3rLL5gQ" },
  },
} as const;

export type App = keyof typeof ACTIONS;
export type Action<A extends App> = keyof (typeof ACTIONS)[A] & string;
export type ActionRoute = { actionId: string; method?: string; path?: string };
