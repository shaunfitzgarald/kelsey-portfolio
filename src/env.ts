// REACT_APP_ names are carried over from the old site.
const e = import.meta.env;

export const env = {
  apiKey: e.REACT_APP_FIREBASE_API_KEY as string | undefined,
  authDomain: e.REACT_APP_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: e.REACT_APP_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: e.REACT_APP_FIREBASE_STORAGE_BUCKET as string | undefined,
  senderId: e.REACT_APP_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: e.REACT_APP_FIREBASE_APP_ID as string | undefined,
  appCheckKey: e.VITE_RECAPTCHA_ENTERPRISE_KEY as string | undefined,
  emulators: e.DEV && e.VITE_USE_EMULATORS === 'true',
};

/** Google rejects AI requests without App Check, so do not try until it is set up. */
export const assistantReady = Boolean(env.apiKey && env.appId && env.appCheckKey);
