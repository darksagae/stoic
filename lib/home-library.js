import BOOKS from "./home-books.json";
import FEATURED from "./featured-biology.json";
// Single catalogue source for the original website and native apps.
export const BIOLOGY = FEATURED;
export const HOME_LIBRARY = [BIOLOGY, ...BOOKS];
