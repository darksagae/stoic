import { HOME_LIBRARY } from "./home-library";
import MEDIA from "./native-book-media.json";
export function appLibrary() {
  return {
    version: 2,
    books: HOME_LIBRARY.map((book) => ({
      ...book,
      ...(MEDIA[book.id] || { cover: "", pdf: "", pages: [], cues: [] }),
      readerReady: Boolean(MEDIA[book.id]),
      artworkUrl: "/images/books/learning-cover-atlas.png",
    })),
  };
}
