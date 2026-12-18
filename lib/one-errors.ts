/** The call is outside what the user granted. One never ran it. */
export class BlockedByGrantError extends Error {
  override name = "BlockedByGrantError";
  constructor(
    readonly app: string,
    readonly action: string,
    readonly requestId: string,
  ) {
    super(`One blocked ${app} ${action}: outside the grant`);
  }
}

/** The user revoked access, removed this app, or never connected. */
export class GrantRevokedError extends Error {
  override name = "GrantRevokedError";
  constructor(readonly app: string) {
    super(`No live grant for ${app}`);
  }
}

/** Anything else: One or the provider answered with an error. */
export class OneCallError extends Error {
  override name = "OneCallError";
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}
