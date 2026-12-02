import * as SecureStore from "expo-secure-store";
import {
  getRandomBytes, AESEncryptionKey, AESSealedData,
  aesEncryptAsync, aesDecryptAsync,
} from "expo-crypto";
import { Directory, File, Paths } from "expo-file-system";
import { pbkdf2Async } from "@noble/hashes/pbkdf2.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { getCards } from "./cardStore";
import { getOtherCards } from "./otherStore";

// Higher = harder to brute-force but slower on the phone (stored in the file,
// so old backups keep working if you change this later).
const ITERATIONS = 100000;
const MAGIC = [0x43, 0x57, 0x42, 0x31]; // "CWB1"
const HEADER = 4 + 4 + 16;              // magic + iterations + salt

/* ---------- small helpers ---------- */

function utf8Encode(str) {
  const out = [];
  for (let i = 0; i < str.length; i++) {
    const c = str.codePointAt(i);
    if (c > 0xffff) i++;
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return Uint8Array.from(out);
}

function utf8Decode(bytes) {
  let out = "", i = 0;
  while (i < bytes.length) {
    const b = bytes[i++];
    let cp;
    if (b < 0x80) cp = b;
    else if (b < 0xe0) cp = ((b & 31) << 6) | (bytes[i++] & 63);
    else if (b < 0xf0) cp = ((b & 15) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63);
    else cp = ((b & 7) << 18) | ((bytes[i++] & 63) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63);
    out += String.fromCodePoint(cp);
  }
  return out;
}

function concat(parts) {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

function u32(n) {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, n);
  return b;
}

const str = (v) => (typeof v === "string" ? v : "");
const validId = (id) => typeof id === "string" && /^[A-Za-z0-9-]{8,64}$/.test(id);

async function deriveKey(password, salt, iterations) {
  const raw = await pbkdf2Async(sha256, utf8Encode(password), salt, {
    c: iterations,
    dkLen: 32,
  });
  return AESEncryptionKey.import(raw);
}

/* ---------- EXPORT ---------- */

export async function createBackup(password) {
  const bank = await getCards();
  const others = await getOtherCards();

  const photos = [];
  const otherMeta = [];
  let skipped = 0;

  for (const c of others) {
    try {
      const f = new File(Paths.document, "other_cards", c.frontFile);
      const b = new File(Paths.document, "other_cards", c.backFile);
      if (!f.exists || !b.exists) { skipped++; continue; }
      const fb = await f.bytes();
      const bb = await b.bytes();
      photos.push(fb, bb);
      otherMeta.push({
        id: c.id, name: c.name, createdAt: c.createdAt,
        frontLen: fb.length, backLen: bb.length,
      });
    } catch {
      skipped++;
    }
  }

  const manifest = utf8Encode(
    JSON.stringify({ v: 1, createdAt: Date.now(), bank, other: otherMeta })
  );
  const plain = concat([u32(manifest.length), manifest, ...photos]);

  const salt = getRandomBytes(16);
  const key = await deriveKey(password, salt, ITERATIONS);
  const sealed = await aesEncryptAsync(plain, key);
  const combined = await sealed.combined(); // iv + ciphertext + auth tag

  const out = concat([Uint8Array.from(MAGIC), u32(ITERATIONS), salt, combined]);

  const name = `CardWallet-backup-${new Date().toISOString().slice(0, 10)}.cwbackup`;
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(out);

  return { uri: file.uri, bankCount: bank.length, otherCount: otherMeta.length, skipped };
}

/* ---------- IMPORT ---------- */

export async function restoreBackup(bytes, password) {
  if (bytes.length < HEADER + 40 || !MAGIC.every((m, i) => bytes[i] === m)) {
    throw new Error("This is not a Card Wallet backup file.");
  }

  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const iterations = dv.getUint32(4);
  if (iterations < 10000 || iterations > 2000000) {
    throw new Error("The backup file is damaged.");
  }
  const salt = bytes.slice(8, 24);
  const combined = bytes.slice(24);

  const key = await deriveKey(password, salt, iterations);

  let plain;
  try {
    plain = await aesDecryptAsync(AESSealedData.fromCombined(combined), key);
  } catch {
    throw new Error("Wrong password, or the backup file is damaged.");
  }

  const pdv = new DataView(plain.buffer, plain.byteOffset, plain.byteLength);
  const mLen = pdv.getUint32(0);
  if (4 + mLen > plain.length) throw new Error("The backup file is damaged.");

  let manifest;
  try {
    manifest = JSON.parse(utf8Decode(plain.subarray(4, 4 + mLen)));
  } catch {
    throw new Error("The backup file is damaged.");
  }
  let offset = 4 + mLen;

  let addedBank = 0, addedOther = 0, skippedExisting = 0;

  // ----- bank cards (merge: never overwrites a card already on this phone)
  const ids = JSON.parse((await SecureStore.getItemAsync("card_ids")) || "[]");
  for (const raw of manifest.bank || []) {
    if (!validId(raw?.id)) continue;
    if (ids.includes(raw.id)) { skippedExisting++; continue; }
    const card = {
      id: raw.id,
      name: str(raw.name),
      holder: str(raw.holder),
      cardType: str(raw.cardType),
      color: /^#[0-9a-fA-F]{6}$/.test(raw.color) ? raw.color : undefined,
      number: str(raw.number).replace(/\D/g, ""),
      expiry: str(raw.expiry),
      cvv: str(raw.cvv),
      notes: str(raw.notes),
    };
    await SecureStore.setItemAsync(`card_${card.id}`, JSON.stringify(card));
    ids.push(card.id);
    addedBank++;
  }
  await SecureStore.setItemAsync("card_ids", JSON.stringify(ids));

  // ----- other cards (photos)
  const oids = JSON.parse((await SecureStore.getItemAsync("other_card_ids")) || "[]");
  const dir = new Directory(Paths.document, "other_cards");
  if (!dir.exists) dir.create();

  for (const m of manifest.other || []) {
    const fl = Number(m?.frontLen);
    const bl = Number(m?.backLen);
    if (
      !Number.isInteger(fl) || !Number.isInteger(bl) || fl < 0 || bl < 0 ||
      offset + fl + bl > plain.length
    ) {
      throw new Error("The backup file is damaged.");
    }
    const front = plain.slice(offset, offset + fl);
    const back = plain.slice(offset + fl, offset + fl + bl);
    offset += fl + bl;

    if (!validId(m.id)) continue;
    if (oids.includes(m.id)) { skippedExisting++; continue; }

    const frontFile = `${m.id}_front.jpg`;
    const backFile = `${m.id}_back.jpg`;
    for (const [fname, data] of [[frontFile, front], [backFile, back]]) {
      const f = new File(dir, fname);
      f.create({ overwrite: true });
      await f.write(data);
    }

    const card = {
      id: m.id,
      name: str(m.name) || "Card",
      frontFile, backFile,
      createdAt: Number(m.createdAt) || Date.now(),
    };
    await SecureStore.setItemAsync(`other_${card.id}`, JSON.stringify(card));
    oids.push(card.id);
    addedOther++;
  }
  await SecureStore.setItemAsync("other_card_ids", JSON.stringify(oids));

  return { addedBank, addedOther, skippedExisting };
}