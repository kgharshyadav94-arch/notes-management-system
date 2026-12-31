import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const STORAGE_KEY = "clarity-notes-v1";

const seedNotes = [
  {
    id: "welcome-1",
    title: "Make room for good ideas",
    content:
      "Capture the thought while it is fresh. You can always shape it later.\n\nTry adding tags to keep related ideas together.",
    tags: ["ideas", "getting-started"],
    pinned: true,
    archived: false,
    trashed: false,
    updatedAt: Date.now(),
  },
  {
    id: "welcome-2",
    title: "A small weekend reset",
    content: "Water the plants\nBuy groceries\nTake a long walk without my phone",
    tags: ["personal"],
    pinned: false,
    archived: false,
    trashed: false,
    updatedAt: Date.now() - 86400000,
  },
  {
    id: "welcome-3",
    title: "Reading list",
    content: "The Creative Act\nFour Thousand Weeks\nA Psalm for the Wild-Built",
    tags: ["books"],
    pinned: false,
    archived: false,
    trashed: false,
    updatedAt: Date.now() - 172800000,
  },
];

function loadNotes() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : seedNotes;
  } catch {
    return seedNotes;
  }
}

function Icon({ name, size = 18 }) {
  const paths = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    pin: <><path d="M16 3l5 5-3 1-3 3-1 5-2-2-4 4-1-1 4-4-2-2 5-1 3-3z" /></>,
    archive: <><rect x="3" y="4" width="18" height="5" rx="1" /><path d="M5 9v11h14V9M10 13h4" /></>,
    trash: <><path d="M3 6h18M8 6V3h8v3M19 6l-1 15H6L5 6M10 11v6M14 11v6" /></>,
    edit: <><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4z" /></>,
    restore: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    note: <><path d="M5 3h10l4 4v14H5z" /><path d="M15 3v5h5M8 12h8M8 16h6" /></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

function NoteCard({ note, onUpdate, onEdit }) {
  const preview = note.content.split("\n").filter(Boolean).join(" ");

  return (
    <article className={`note-card ${note.pinned ? "is-pinned" : ""}`}>
      <div className="note-card-top">
        <h2>{note.title || "Untitled note"}</h2>
        {!note.trashed && (
          <button className={`icon-button pin-button ${note.pinned ? "active" : ""}`} onClick={() => onUpdate(note.id, { pinned: !note.pinned })} title={note.pinned ? "Unpin" : "Pin"} aria-label={note.pinned ? "Unpin note" : "Pin note"}>
            <Icon name="pin" size={17} />
          </button>
        )}
      </div>
      <p className="note-preview">{preview || "No additional text"}</p>
      {note.tags.length > 0 && (
        <div className="tag-row">
          {note.tags.map((tag) => <span className="tag" key={tag}>#{tag}</span>)}
        </div>
      )}
      <footer>
        <time>{new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(note.updatedAt)}</time>
        <div className="card-actions">
          {note.trashed ? (
            <>
              <button onClick={() => onUpdate(note.id, { trashed: false })} title="Restore"><Icon name="restore" size={16} />Restore</button>
              <button className="danger" onClick={() => onUpdate(note.id, "delete")} title="Delete permanently">Delete</button>
            </>
          ) : (
            <>
              <button onClick={() => onEdit(note)} title="Edit"><Icon name="edit" size={16} />Edit</button>
              <button onClick={() => onUpdate(note.id, { archived: !note.archived })} title={note.archived ? "Unarchive" : "Archive"}><Icon name="archive" size={16} />{note.archived ? "Unarchive" : "Archive"}</button>
              <button className="danger" onClick={() => onUpdate(note.id, { trashed: true })} title="Move to trash"><Icon name="trash" size={16} /></button>
            </>
          )}
        </div>
      </footer>
    </article>
  );
}

function App() {
  const [notes, setNotes] = useState(loadNotes);
  const [tab, setTab] = useState("notes");
  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState("all");
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({ title: "", content: "", tags: "" });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  }, [notes]);

  const allTags = useMemo(() => {
    const tags = new Set(notes.filter((n) => !n.trashed).flatMap((n) => n.tags));
    return [...tags].sort();
  }, [notes]);

  const visibleNotes = useMemo(() => {
    const query = search.trim().toLowerCase();
    return notes
      .filter((note) => {
        if (tab === "trash") return note.trashed;
        if (note.trashed) return false;
        if (tab === "archive") return note.archived;
        if (tab === "pinned") return note.pinned;
        return !note.archived;
      })
      .filter((note) => tagFilter === "all" || note.tags.includes(tagFilter))
      .filter((note) => !query || [note.title, note.content, note.tags.join(" ")].join(" ").toLowerCase().includes(query))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
  }, [notes, tab, search, tagFilter]);

  const counts = {
    notes: notes.filter((n) => !n.trashed && !n.archived).length,
    pinned: notes.filter((n) => !n.trashed && !n.archived && n.pinned).length,
    archive: notes.filter((n) => !n.trashed && n.archived).length,
    trash: notes.filter((n) => n.trashed).length,
  };

  function openComposer(note = null) {
    setEditingId(note?.id || null);
    setDraft(note ? { title: note.title, content: note.content, tags: note.tags.join(", ") } : { title: "", content: "", tags: "" });
    setComposerOpen(true);
  }

  function saveNote(event) {
    event.preventDefault();
    if (!draft.title.trim() && !draft.content.trim()) return;
    const tags = [...new Set(draft.tags.split(",").map((tag) => tag.trim().toLowerCase().replace(/^#/, "")).filter(Boolean))];
    if (editingId) {
      setNotes((current) => current.map((note) => note.id === editingId ? { ...note, ...draft, title: draft.title.trim(), content: draft.content.trim(), tags, updatedAt: Date.now() } : note));
    } else {
      setNotes((current) => [{ id: crypto.randomUUID(), title: draft.title.trim(), content: draft.content.trim(), tags, pinned: false, archived: false, trashed: false, updatedAt: Date.now() }, ...current]);
    }
    setComposerOpen(false);
    setEditingId(null);
  }

  function updateNote(id, changes) {
    if (changes === "delete") {
      setNotes((current) => current.filter((note) => note.id !== id));
      return;
    }
    setNotes((current) => current.map((note) => note.id === id ? { ...note, ...changes, updatedAt: Date.now() } : note));
  }

  function changeTab(nextTab) {
    setTab(nextTab);
    setTagFilter("all");
  }

  return (
    <div className="app-shell">
      <aside>
        <div className="brand">
          <span className="brand-mark"><Icon name="note" size={22} /></span>
          <div><strong>Notes</strong><small>A little clarity</small></div>
        </div>
        <nav>
          {[
            ["notes", "All notes", "note", counts.notes],
            ["pinned", "Pinned", "pin", counts.pinned],
            ["archive", "Archive", "archive", counts.archive],
            ["trash", "Trash", "trash", counts.trash],
          ].map(([key, label, icon, count]) => (
            <button key={key} className={tab === key ? "active" : ""} onClick={() => changeTab(key)}>
              <Icon name={icon} /><span>{label}</span><b>{count}</b>
            </button>
          ))}
        </nav>
        <div className="aside-tip">
          <span>✦</span>
          <p>Good ideas deserve a quiet place to grow.</p>
        </div>
      </aside>

      <main>
        <header>
          <div className="heading">
            <p>YOUR NOTEBOOK</p>
            <h1>{tab === "notes" ? "All notes" : tab === "pinned" ? "Pinned" : tab === "archive" ? "Archive" : "Trash"}</h1>
          </div>
          <button className="primary-button" onClick={() => openComposer()}><Icon name="plus" />New note</button>
        </header>

        <section className="toolbar">
          <label className="search-box">
            <Icon name="search" size={18} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your notes..." aria-label="Search notes" />
            {search && <button onClick={() => setSearch("")} aria-label="Clear search"><Icon name="close" size={15} /></button>}
          </label>
          <select value={tagFilter} onChange={(event) => setTagFilter(event.target.value)} aria-label="Filter by tag">
            <option value="all">All tags</option>
            {allTags.map((tag) => <option key={tag} value={tag}>#{tag}</option>)}
          </select>
        </section>

        {composerOpen && (
          <form className="composer" onSubmit={saveNote}>
            <div className="composer-heading">
              <span>{editingId ? "Edit note" : "A fresh thought"}</span>
              <button type="button" onClick={() => setComposerOpen(false)} aria-label="Close editor"><Icon name="close" /></button>
            </div>
            <input className="title-input" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="Give it a title..." autoFocus />
            <textarea value={draft.content} onChange={(event) => setDraft({ ...draft, content: event.target.value })} placeholder="Start writing. There is no wrong place to begin." rows="5" />
            <div className="composer-footer">
              <input value={draft.tags} onChange={(event) => setDraft({ ...draft, tags: event.target.value })} placeholder="Tags, separated by commas" aria-label="Note tags" />
              <button type="submit" className="primary-button" disabled={!draft.title.trim() && !draft.content.trim()}>{editingId ? "Save changes" : "Add note"}</button>
            </div>
          </form>
        )}

        {visibleNotes.length ? (
          <div className="notes-grid">
            {visibleNotes.map((note) => <NoteCard key={note.id} note={note} onUpdate={updateNote} onEdit={openComposer} />)}
          </div>
        ) : (
          <div className="empty-state">
            <span><Icon name={tab === "trash" ? "trash" : "note"} size={30} /></span>
            <h2>{search ? "No matching notes" : tab === "trash" ? "Trash is empty" : "A quiet space"}</h2>
            <p>{search ? "Try another search or clear the tag filter." : tab === "trash" ? "Deleted notes will appear here." : "Create a note and give your thoughts somewhere to live."}</p>
            {!search && tab !== "trash" && <button className="primary-button" onClick={() => openComposer()}><Icon name="plus" />New note</button>}
          </div>
        )}
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
