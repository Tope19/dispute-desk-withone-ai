/** One's action ids, from `one actions find`. */
export const ACTIONS = {
  stripe: {
    listDisputes: "conn_mod_def::GJ7KsRfrJ8A::KISShve_QdOt-I_-uip5Fg",
    retrieveDispute: "conn_mod_def::GJ7KxuKUi1M::j3Hh5cavS0a97_zAyK-BwA",
    retrieveCharge: "conn_mod_def::GJ7KxOJBq2U::IhwXfAAfSMKmxKgHD2Kx7A",
    retrieveCustomer: "conn_mod_def::GJ7KxewcUaA::6QfvWQD8QSOAFd_QzJo_GQ",
    /** Stripe files the evidence unless `submit` is explicitly false. */
    updateDispute: "conn_mod_def::GJ7K7i6fj2o::Kma1UNhmSpCr7hgkKgopww",
  },
  gmail: {
    listMessages: "conn_mod_def::GJ3odOE-fdw::ijLww5s-SCSplLQtLpxkrw",
    getMessage: "conn_mod_def::GJ3ocvMGOS8::D__3BgQSSzWtDUoOqLuX2A",
    /** Never requested. Only used to show that One blocks it. */
    sendEmail: "conn_mod_def::GGXAjWkZO8U::uMc1LQIHTTKzeMm3rLL5gQ",
  },
} as const;

export type App = keyof typeof ACTIONS;
export type Action<A extends App> = keyof (typeof ACTIONS)[A] & string;
