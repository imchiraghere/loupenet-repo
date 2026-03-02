import admin from "firebase-admin";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// const firebasePath = path.join(
//   __dirname,
//   "../circolink-ca838-firebase-adminsdk-fbsvc-459e25dbca.json"
// );
// const firebaseFile = JSON.parse(fs.readFileSync(firebasePath, "utf8"));

// if (!admin.apps.length) {
//   admin.initializeApp({
//     credential: admin.credential.cert(firebaseFile),
//   });

//   console.log("🔥 Firebase Admin Initialized");
// }

export default admin;
