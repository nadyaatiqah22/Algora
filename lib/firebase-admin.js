// lib/firebase-admin.js
import admin from "firebase-admin";
import fs from "fs";
import path from "path";

// Inisialisasi Firebase Admin jika credential disediakan
let firestoreDb = null;
let isRealFirebase = false;

if (!admin.apps.length) {
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const databaseURL = process.env.FIREBASE_DATABASE_URL || process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL;

  if (clientEmail && privateKey) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey,
      }),
      ...(databaseURL ? { databaseURL } : {}),
    });
    firestoreDb = admin.firestore();
    isRealFirebase = true;
  }
} else {
  firestoreDb = admin.firestore();
  isRealFirebase = true;
}

// Fallback Local JSON Store untuk Developer Experience tanpa setup rumit
// Jika Firebase credentials belum diisi di .env, sistem otomatis menyimpan ke database.json
const LOCAL_DB_PATH = path.join(process.cwd(), "database.json");

function readLocalDb() {
  if (!fs.existsSync(LOCAL_DB_PATH)) {
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify({
      users: [],
      classes: [],
      questions: [],
      rooms: [],
      attempts: [],
      attempt_questions: [],
      hint_logs: [],
      ai_analyses: [],
    }, null, 2));
  }
  return JSON.parse(fs.readFileSync(LOCAL_DB_PATH, "utf-8"));
}

function writeLocalDb(data) {
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2));
}

export const dbService = {
  // Collection querying & manipulation
  async getCollection(collectionName) {
    if (isRealFirebase && firestoreDb) {
      const snap = await firestoreDb.collection(collectionName).get();
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
    const db = readLocalDb();
    return db[collectionName] || [];
  },

  async getDoc(collectionName, id) {
    if (isRealFirebase && firestoreDb) {
      const snap = await firestoreDb.collection(collectionName).doc(id).get();
      if (!snap.exists) return null;
      return { id: snap.id, ...snap.data() };
    }
    const db = readLocalDb();
    const items = db[collectionName] || [];
    return items.find(item => item.id === id) || null;
  },

  async setDoc(collectionName, id, data) {
    const timestamp = new Date().toISOString();
    const docData = { ...data, id, updatedAt: timestamp };
    if (isRealFirebase && firestoreDb) {
      await firestoreDb.collection(collectionName).doc(id).set(docData, { merge: true });
      return docData;
    }
    const db = readLocalDb();
    if (!db[collectionName]) db[collectionName] = [];
    const index = db[collectionName].findIndex(i => i.id === id);
    if (index >= 0) {
      db[collectionName][index] = { ...db[collectionName][index], ...docData };
    } else {
      db[collectionName].push({ ...docData, createdAt: timestamp });
    }
    writeLocalDb(db);
    return docData;
  },

  async addDoc(collectionName, data) {
    const id = data.id || `doc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    return this.setDoc(collectionName, id, data);
  },

  async updateDoc(collectionName, id, data) {
    return this.setDoc(collectionName, id, data);
  },

  async deleteDoc(collectionName, id) {
    if (isRealFirebase && firestoreDb) {
      await firestoreDb.collection(collectionName).doc(id).delete();
      return true;
    }
    const db = readLocalDb();
    if (!db[collectionName]) return false;
    db[collectionName] = db[collectionName].filter(i => i.id !== id);
    writeLocalDb(db);
    return true;
  },

  async findWhere(collectionName, field, value) {
    const items = await this.getCollection(collectionName);
    return items.filter(item => item[field] === value);
  }
};

export async function syncRealtimeState(rtdbPath, payload) {
  try {
    const databaseURL = process.env.FIREBASE_DATABASE_URL || process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL;
    if (!isRealFirebase || !databaseURL || !admin.apps.length) return;
    await admin.database().ref(rtdbPath).update({
      ...payload,
      updated_at: Date.now(),
    });
  } catch (err) {
    console.warn("RTDB sync skipped:", err?.message || err);
  }
}
