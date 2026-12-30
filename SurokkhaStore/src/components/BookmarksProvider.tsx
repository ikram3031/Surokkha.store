"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { toggleBookmarkSlug } from "@/lib/posts";

const STORAGE_KEY = "surokkha_saved_articles";

interface BookmarksContextValue {
  savedSlugs: string[];
  isSaved: (slug: string) => boolean;
  toggleSaved: (slug: string) => void;
}

const BookmarksContext = createContext<BookmarksContextValue>({
  savedSlugs: [],
  isSaved: () => false,
  toggleSaved: () => {},
});

export function BookmarksProvider({ children }: { children: ReactNode }) {
  const [savedSlugs, setSavedSlugs] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setSavedSlugs(
            parsed.filter((item): item is string => typeof item === "string")
          );
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleSaved = useCallback((slug: string) => {
    setSavedSlugs((prev) => {
      const next = toggleBookmarkSlug(prev, slug);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  }, []);

  const isSaved = useCallback(
    (slug: string) => savedSlugs.includes(slug),
    [savedSlugs]
  );

  return (
    <BookmarksContext.Provider value={{ savedSlugs, isSaved, toggleSaved }}>
      {children}
    </BookmarksContext.Provider>
  );
}

export function useBookmarks(): BookmarksContextValue {
  return useContext(BookmarksContext);
}
