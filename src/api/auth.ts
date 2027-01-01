/**
 * Headers for endpoints that need to know who is calling. API Gateway's
 * Cognito authorizer checks the token, and takes it without a "Bearer" prefix.
 */
export const authorize = (idToken: string | undefined) => ({ Authorization: idToken ?? '' });
