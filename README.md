# Book Finder

A responsive web app to search books using the **Open Library Search API**. Built with **React**, **TypeScript**, **Vite**, **TailwindCSS**, **Axios**, and **Zustand**.

## Features
- **Search by Title, Author, or ISBN**
- **Debounced Search** (minimizes unnecessary requests)
- **Responsive Grid Layout** (mobile-friendly)
- **Load More Pagination**
- **Book Details Modal** (publisher, subjects, ISBNs)
- **Favorites** (persisted to localStorage)

## Tech Stack
- **React 18 + Vite** (fast development & HMR)
- **TypeScript** (type-safety)
- **TailwindCSS** (utility-first styling)
- **Axios** (API requests)
- **Zustand** (state management)

## Setup Instructions

### 1. Clone and Install
```bash
# Clone this repo
npm create vite@latest book-finder -- --template react-ts
cd book-finder

# Install dependencies
npm install axios zustand

# Install TailwindCSS
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

### 2. Configure Tailwind
In `tailwind.config.js`, update `content`:
```js
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: { extend: {} },
  plugins: [],
}
```
In `src/index.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

### 3. Replace `src/App.tsx`
Replace `src/App.tsx` with the code provided in this project.

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173).

## Usage
1. Enter a search term (title, author, or ISBN)
2. Switch filter type from dropdown (Title/Author/ISBN)
3. Click on a book card to view details
4. Add/Remove favorites (persisted in browser)
5. Load more results for pagination

## API Reference
Open Library Search API: [https://openlibrary.org/dev/docs/api/search](https://openlibrary.org/dev/docs/api/search)

Example:
```
https://openlibrary.org/search.json?title=harry+potter&page=1
```

## Screenshots
| Mobile | Desktop |
|-------|---------|
| ![mobile](https://via.placeholder.com/200x400?text=Mobile) | ![desktop](https://via.placeholder.com/400x250?text=Desktop) |

## Roadmap
- [ ] Infinite scroll (replace "Load more")
- [ ] Lazy-loading images
- [ ] Dark mode toggle
- [ ] Sort results by year or relevance
- [ ] Deploy to Vercel/Netlify with preview URL

## License
MIT © 2025
