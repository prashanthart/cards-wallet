import * as SecureStore from "expo-secure-store";
import * as Crypto from "expo-crypto";
import { Directory, File, Paths } from "expo-file-system";

const INDEX_KEY = "other_card_ids";
const readIds = async () =>
  JSON.parse((await SecureStore.getItemAsync(INDEX_KEY)) || "[]");

// photos live in the app's private storage, in their own folder
const photoDir = () => {
  const d = new Directory(Paths.document, "other_cards");
  if (!d.exists) d.create();
  return d;
};

// Only the file name is saved; the full path is rebuilt each time,
// because the app folder path can change between launches or updates.
const photoUri = (fileName) =>
  new File(Paths.document, "other_cards", fileName).uri;

async function savePhoto(tempUri, fileName) {
  const src = new File(tempUri);
  const dest = new File(photoDir(), fileName);
  if (dest.exists) await dest.delete();

  await src.copy(dest); // wait for the copy to finish before touching the source

  if (!dest.exists) throw new Error("Photo could not be saved");
  try { await src.delete(); } catch {} // remove the temporary camera copy
}

export async function getOtherCards() {
  const ids = await readIds();
  const cards = await Promise.all(
    ids.map(async (id) => {
      const raw = await SecureStore.getItemAsync(`other_${id}`);
      if (!raw) return null;
      const c = JSON.parse(raw);
      return { ...c, frontUri: photoUri(c.frontFile), backUri: photoUri(c.backFile) };
    })
  );
  return cards.filter(Boolean);
}

export async function addOtherCard({ name, frontTemp, backTemp }) {
  const id = Crypto.randomUUID();
  const frontFile = `${id}_front.jpg`;
  const backFile = `${id}_back.jpg`;

  await savePhoto(frontTemp, frontFile);
  await savePhoto(backTemp, backFile);

  const card = { id, name, frontFile, backFile, createdAt: Date.now() };
  await SecureStore.setItemAsync(`other_${id}`, JSON.stringify(card));
  await SecureStore.setItemAsync(INDEX_KEY, JSON.stringify([...(await readIds()), id]));
  return card;
}

export async function removeOtherCard(id) {
  const raw = await SecureStore.getItemAsync(`other_${id}`);
  if (raw) {
    const c = JSON.parse(raw);
    for (const f of [c.frontFile, c.backFile]) {
      try {
        const file = new File(Paths.document, "other_cards", f);
        if (file.exists) await file.delete();
      } catch {}
    }
  }
  await SecureStore.deleteItemAsync(`other_${id}`);
  const ids = await readIds();
  await SecureStore.setItemAsync(INDEX_KEY, JSON.stringify(ids.filter((x) => x !== id)));
}