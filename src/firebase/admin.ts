import { initializeApp, getApps, cert, App } from "firebase-admin/app";
import { getAuth, Auth } from "firebase-admin/auth";
import { getFirestore, Firestore } from "firebase-admin/firestore"; // ✅ use firebase-admin

const credentialsString = process.env.FIREBASE_CREDENTIALS;
if (!credentialsString) {
  throw new Error("Missing FIREBASE_CREDENTIALS in environment");
}

let credentialsObj;
try {
  credentialsObj = JSON.parse(credentialsString);
} catch (err) {
  throw new Error("Invalid JSON in FIREBASE_CREDENTIALS", {
    cause: err,
  });
}

const projectId = credentialsObj.project_id;
const clientEmail = credentialsObj.client_email;
const privateKey = credentialsObj.private_key.replace(/\\n/g, "\n");

function initializeFirebaseAdmin(): {
  appAdmin: App;
  authAdmin: Auth;
  dbAdmin: Firestore;
} {
  const config = {
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  };

  const appAdmin =
    getApps().length === 0 ? initializeApp(config) : getApps()[0];
  const authAdmin = getAuth(appAdmin);
  const dbAdmin = getFirestore(appAdmin); // ✅ Admin Firestore

  return { appAdmin, authAdmin, dbAdmin };
}

const { appAdmin, authAdmin, dbAdmin } = initializeFirebaseAdmin();

export { appAdmin, authAdmin, dbAdmin };
export default authAdmin;
