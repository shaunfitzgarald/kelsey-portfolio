import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { connectFunctionsEmulator, getFunctions } from 'firebase/functions';
import { env } from './env';

// Loaded on demand, the first time someone asks a question or opens the scheduler.
export const app = initializeApp({
  apiKey: env.apiKey || 'demo',
  authDomain: env.authDomain,
  projectId: env.emulators ? 'demo-kelsey' : env.projectId,
  storageBucket: env.storageBucket,
  messagingSenderId: env.senderId,
  appId: env.appId || 'demo',
});

if (env.appCheckKey) {
  if (import.meta.env.DEV) {
    // Prints a debug token to register in the Firebase console (Security > App Check).
    (self as unknown as Record<string, unknown>).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(env.appCheckKey),
    isTokenAutoRefreshEnabled: true,
  });
}

export const functions = getFunctions(app, 'us-west2');
if (env.emulators) connectFunctionsEmulator(functions, 'localhost', 5001);
