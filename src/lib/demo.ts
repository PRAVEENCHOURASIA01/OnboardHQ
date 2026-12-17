import "server-only";

export interface DemoLogin {
  email: string;
  password: string;
}

/**
 * Public-demo mode. When both DEMO_LOGIN_EMAIL and DEMO_LOGIN_PASSWORD are set,
 * the login page offers a one-click demo sign-in and the app shows a banner
 * saying the data is shared and reset nightly.
 *
 * These are deliberately *public* credentials for a sample-data deployment.
 * Never set them on a deployment that holds real client data.
 */
export function getDemoLogin(): DemoLogin | null {
  const email = process.env.DEMO_LOGIN_EMAIL?.trim();
  const password = process.env.DEMO_LOGIN_PASSWORD;
  return email && password ? { email, password } : null;
}
