

import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { create } from "zustand";

// ---------------------- Types ----------------------
type Doc = {
  key: string;
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  isbn?: string[];
  publisher?: string[];
  subject?: string[];
  ia?: string[];
};

// ---------------------- Zustand store ----------------------
type Store = {
  favorites: Record<string, Doc>;
  toggleFavorite: (doc: Doc) => void;
  isFavorite: (key: string) => boolean;
};

const useStore = create<Store>((set, get) => ({
  favorites: JSON.parse(localStorage.getItem("bf:favorites") || "{}"),
  toggleFavorite: (doc: Doc) => {
    const favs = { ...get().favorites };
    if (favs[doc.key]) delete favs[doc.key];
    else favs[doc.key] = doc;
    localStorage.setItem("bf:favorites", JSON.stringify(favs));
    set({ favorites: favs });
  },
  isFavorite: (key: string) => {
    return !!get().favorites[key];
  },
}));

// ---------------------- Helpers ----------------------
const coverUrl = (cover_i?: number, size: "S" | "M" | "L" = "M") =>
  cover_i
    ? `https://covers.openlibrary.org/b/id/${cover_i}-${size}.jpg`
    : `https://via.placeholder.com/200x300?text=No+Cover`;

function useDebouncedValue<T>(value: T, delay = 450) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

// ---------------------- App ----------------------
export default function App() {
  const [query, setQuery] = useState("");
  const [filterBy, setFilterBy] = useState<"title" | "author" | "isbn">("title");
  const debouncedQuery = useDebouncedValue(query, 450);

  const [results, setResults] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [numFound, setNumFound] = useState(0);
  const [selected, setSelected] = useState<Doc | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { toggleFavorite, isFavorite, favorites } = useStore();

  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    // Reset when query type changes
    setPage(1);
  }, [filterBy]);

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults([]);
      setNumFound(0);
      setError(null);
      return;
    }

    const fetchData = async () => {
      try {
        controllerRef.current?.abort();
        const c = new AbortController();
        controllerRef.current = c;

        setLoading(true);
        setError(null);

        // Build API url - we search by field: title, author, or isbn
        const qParam =
          filterBy === "title"
            ? `title=${encodeURIComponent(debouncedQuery)}`
            : filterBy === "author"
              ? `author=${encodeURIComponent(debouncedQuery)}`
              : `isbn=${encodeURIComponent(debouncedQuery)}`;

        const resp = await axios.get(`https://openlibrary.org/search.json?${qParam}&page=${page}`, {
          signal: c.signal,
          timeout: 12000,
        });

        const docs: Doc[] = resp.data.docs.map((d: any) => ({
          key: d.key || (d.cover_edition_key ? `/books/${d.cover_edition_key}` : Math.random().toString()),
          title: d.title,
          author_name: d.author_name,
          first_publish_year: d.first_publish_year,
          cover_i: d.cover_i,
          isbn: d.isbn,
          publisher: d.publisher,
          subject: d.subject,
          ia: d.ia,
        }));

        setNumFound(resp.data.numFound || docs.length);

        if (page === 1) setResults(docs);
        else setResults((s) => [...s, ...docs]);

        setLoading(false);
      } catch (e: any) {
        if (axios.isCancel(e)) return;
        if (e.name === "CanceledError") return;
        setError("Failed to fetch results. Try again.");
        setLoading(false);
      }
    };

    fetchData();

    return () => {
      controllerRef.current?.abort();
    };
  }, [debouncedQuery, page, filterBy]);

  const onSearchSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    setPage(1);
    // effect will trigger
  };

  const loadMore = () => setPage((p) => p + 1);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white text-slate-900">
      <header className="max-w-6xl mx-auto p-4 md:p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-semibold">Book Finder</h1>
            <p className="text-sm text-slate-600">Search books from Open Library — quick, crisp, and responsive.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs text-slate-500">Favorites</div>
              <div className="font-medium">{Object.keys(favorites).length}</div>
            </div>
            <button
              onClick={() => {
                // open favorites drawer — we'll reuse selected to show first favorite if exists
                const first = Object.values(favorites)[0];
                if (first) setSelected(first);
              }}
              className="px-3 py-2 rounded-lg border bg-white shadow-sm text-sm hover:shadow-md"
            >
              View
            </button>
          </div>
        </div>

        <form onSubmit={onSearchSubmit} className="mt-6 grid grid-cols-1 md:grid-cols-[1fr_220px] gap-3">
          <div className="flex gap-2 items-center">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                filterBy === "title"
                  ? "Search by title — e.g. 'The Hobbit'"
                  : filterBy === "author"
                    ? "Search by author — e.g. 'Austen'"
                    : "Search by ISBN — e.g. '9780140328721'"
              }
              className="flex-1 px-4 py-3 rounded-lg border focus:ring-2 focus:ring-sky-300 outline-none bg-white"
            />
            <select
              value={filterBy}
              onChange={(e) => setFilterBy(e.target.value as any)}
              className="px-3 py-2 rounded-lg border bg-white"
            >
              <option value="title">Title</option>
              <option value="author">Author</option>
              <option value="isbn">ISBN</option>
            </select>
            <button className="px-4 py-2 bg-sky-600 text-white rounded-lg shadow-sm hover:bg-sky-700">Search</button>
          </div>

          <div className="flex items-center gap-3 justify-end">
            <div className="text-sm text-slate-600">Results: <span className="font-medium">{numFound}</span></div>
            <div className="text-sm text-slate-500">Page {page}</div>
          </div>
        </form>
      </header>

      <main className="max-w-6xl mx-auto p-4 md:p-6">
        {error && (
          <div className="mb-4 text-red-600 bg-red-50 p-3 rounded">{error}</div>
        )}

        {!query.trim() ? (
          <div className="mt-12 text-center text-slate-500">
            <p className="text-lg">Start typing to search for books.</p>
            <p className="mt-2 text-sm">Try popular searches: <span className="font-medium">Harry Potter</span>, <span className="font-medium">Tolkien</span>, <span className="font-medium">Data Structures</span></p>
          </div>
        ) : (
          <section>
            <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {results.map((doc) => (
                <article
                  key={doc.key}
                  className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-transform flex flex-col"
                >
                  <div
                    className="relative cursor-pointer overflow-hidden rounded-xl"
                    onClick={() => setSelected(doc)}
                  >
                    <img
                      src={coverUrl(doc.cover_i, "M")}
                      alt={doc.title}
                      className="w-full h-56 object-cover transition-transform duration-300 hover:scale-105"
                    />
                  </div>

                  <div className="mt-3 flex-1 flex flex-col">
                    <h3 className="text-base font-semibold text-slate-800 line-clamp-2">{doc.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">{doc.author_name?.slice(0, 2).join(", ") || "Unknown"}</p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-xs text-slate-600">{doc.first_publish_year || "—"}</span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleFavorite(doc)}
                          className="px-3 py-1 text-xs rounded-full border shadow-sm hover:bg-slate-50"
                        >
                          {isFavorite(doc.key) ? "❤️" : "♡"}
                        </button>
                        <button
                          onClick={() => setSelected(doc)}
                          className="px-3 py-1 text-xs rounded-full border bg-sky-50 hover:bg-sky-100 text-sky-700"
                        >
                          View
                        </button>
                      </div>
                    </div>
                  </div>
                </article>

              ))}
            </div>

            <div className="mt-6 flex items-center justify-center gap-3">
              {loading ? (
                <div className="text-sm text-slate-600">Loading...</div>
              ) : results.length > 0 && results.length < numFound ? (
                <button onClick={loadMore} className="px-4 py-2 bg-white border rounded shadow-sm">Load more</button>
              ) : null}
            </div>

            {!loading && results.length === 0 && (
              <div className="mt-12 text-center text-slate-500">No results found for "{query}"</div>
            )}
          </section>
        )}
      </main>

      {/* Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white w-full max-w-3xl rounded-lg shadow-lg overflow-auto max-h-[90vh]">
            <div className="flex items-start justify-between p-4 border-b">
              <div>
                <h2 className="text-lg font-semibold">{selected.title}</h2>
                <p className="text-sm text-slate-600 mt-1">{selected.author_name?.join(", ")}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => toggleFavorite(selected)} className="px-3 py-2 rounded border">{isFavorite(selected.key) ? "Remove from favorites" : "Add to favorites"}</button>
                <button onClick={() => setSelected(null)} className="px-3 py-2 rounded bg-slate-100">Close</button>
              </div>
            </div>

            <div className="p-4 grid grid-cols-1 md:grid-cols-[260px_1fr] gap-4">
              <div>
                <img src={coverUrl(selected.cover_i, "L")} alt={selected.title} className="w-full rounded shadow" />
                <div className="mt-2 text-xs text-slate-500">Publisher: {selected.publisher?.slice(0, 3).join(', ') || '—'}</div>
                <div className="text-xs text-slate-500">First published: {selected.first_publish_year || '—'}</div>
              </div>

              <div>
                <h3 className="text-sm font-semibold">Details</h3>
                <div className="mt-2 text-sm text-slate-700">
                  <p><span className="font-medium">ISBNs:</span> {selected.isbn?.slice(0, 6).join(', ') || '—'}</p>
                  <p className="mt-2"><span className="font-medium">Subjects:</span> {selected.subject?.slice(0, 10).join(', ') || '—'}</p>
                </div>

                <div className="mt-4">
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href={`https://openlibrary.org${selected.key}`}
                    className="inline-block px-4 py-2 rounded bg-sky-600 text-white"
                  >
                    Open on OpenLibrary
                  </a>
                </div>

                <div className="mt-6">
                  <h4 className="text-sm font-semibold">Preview & other editions</h4>
                  <div className="mt-2 text-sm text-slate-600">Open Library may include editions, previews, and borrowing options on the book page.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className="max-w-6xl mx-auto p-4 text-center text-sm text-slate-500">
        Built for Alex — responsive, simple, and focused on quick discovery.
      </footer>
    </div>
  );
}
