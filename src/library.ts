import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FS from "expo-file-system/legacy";
import data from "../assets/catalogue.json";
export type Cue = {
  id: string;
  page: number;
  title: string;
  text: string;
  voice: string;
  name: string;
  duration: number;
  audio: string;
};
export type Book = {
  artworkUrl?: string;
  readerReady?: boolean;
  kind?: string;
  art?: number;
  id: string;
  title: string;
  classSlug: string;
  classLabel: string;
  subject: string;
  author: string;
  description: string;
  cover: string;
  pdf: string;
  pages: string[];
  cues: Cue[];
};
export type Progress = {
  cue: number;
  seconds: number;
  completed: string[];
  updatedAt?: number;
};
export const books = data.books as Book[];
export const server = (
  process.env.EXPO_PUBLIC_CONTENT_URL || "http://127.0.0.1:8765"
).replace(/\/$/, "");
export async function loadProgress(id: string): Promise<Progress> {
  try {
    const p = JSON.parse(
      (await AsyncStorage.getItem("progress:" + id)) || "null",
    );
    return p && Number.isInteger(p.cue) && p.cue >= 0
      ? {
          ...p,
          seconds: Math.max(0, Number(p.seconds) || 0),
          completed: Array.isArray(p.completed) ? p.completed : [],
        }
      : { cue: 0, seconds: 0, completed: [] };
  } catch {
    return { cue: 0, seconds: 0, completed: [] };
  }
}
export const saveProgress = (id: string, p: Progress) =>
  AsyncStorage.setItem(
    "progress:" + id,
    JSON.stringify({ ...p, updatedAt: Date.now() }),
  );
export function uri(path: string, offline = false) {
  return offline
    ? FS.documentDirectory + "books/" + path.replace(/^books\//, "")
    : `${server}/${path}`;
}
export async function isDownloaded(id: string) {
  try {
    return (
      await FS.getInfoAsync(FS.documentDirectory + "books/" + id + "/ready")
    ).exists;
  } catch {
    return false;
  }
}
export async function download(book: Book, onProgress: (n: number) => void) {
  const folder = FS.documentDirectory + "books/" + book.id + "/";
  await FS.makeDirectoryAsync(folder, { intermediates: true });
  const files = [
    ...new Set([book.pdf, ...book.pages, ...book.cues.map((c) => c.audio)]),
  ];
  // Serial downloads keep memory and connections bounded on modest devices.
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    await FS.downloadAsync(uri(file), uri(file, true));
    onProgress((i + 1) / files.length);
  }
  await FS.writeAsStringAsync(folder + "ready", "1");
}
