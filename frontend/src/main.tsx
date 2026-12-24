import { useEffect, useRef, useState, memo } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import {
  Sunrise,
  CalendarDays,
  Bookmark,
  SquareCheckBig,
  StickyNote,
  Settings,
  Sun,
  Moon,
  RefreshCw,
  Plus,
  Check,
  Star,
  Trash2,
  X,
  LayoutGrid,
  Newspaper,
  ChevronLeft,
  ChevronRight,
  CloudCheck,
  Pencil,
} from "lucide-react";
import "@fontsource-variable/inter/index.css";
import "./style.css";
import { Landscape } from "./Landscape";
const Artwork = memo(Landscape);
type Task = { id: string; text: string; done: boolean; star: boolean };
type Story = { title: string; url: string; date: string };
type Data = {
  tasks: Task[];
  saved: Story[];
  note: string;
  name: string;
  theme: "light" | "dark";
};
type Feed = { updated: number; stories: Story[]; stale?: boolean };
async function api<T>(url: string, patch?: Partial<Data>): Promise<T> {
  const res = await fetch(
    "/api/" + url,
    patch
      ? {
          method: "PATCH",
          headers: { "Content-Type": "application/json", "X-Daybook": "1" },
          body: JSON.stringify(patch),
        }
      : {},
  );
  if (!res.ok) throw Error("Request failed");
  return res.json();
}
const client = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});
function App() {
  const state = useQuery({
    queryKey: ["state"],
    queryFn: () => api<Data>("state"),
  });
  if (!state.data)
    return (
      <main>
        {state.isError ? (
          <button onClick={() => state.refetch()}>
            Couldn’t load Daybook. Retry
          </button>
        ) : (
          "Loading Daybook…"
        )}
      </main>
    );
  return <Dashboard initial={state.data} />;
}
function Dashboard({ initial }: { initial: Data }) {
  const [data, set] = useState(initial);
  const [status, setStatus] = useState("Saved");
  const dirty = useRef<Partial<Data>>({});
  const writing = useRef(false);
  const timer = useRef<number>(0);
  async function save() {
    if (writing.current) return;
    writing.current = true;
    while (Object.keys(dirty.current).length) {
      const patch = dirty.current;
      dirty.current = {};
      try {
        await api("state", patch);
      } catch {
        dirty.current = { ...patch, ...dirty.current };
        writing.current = false;
        setStatus("Retry save");
        return;
      }
    }
    writing.current = false;
    setStatus("Saved");
  }
  function change(patch: Partial<Data>, delay = 0) {
    set((old) => ({ ...old, ...patch }));
    Object.assign(dirty.current, patch);
    setStatus("Saving…");
    clearTimeout(timer.current);
    timer.current = window.setTimeout(save, delay);
  }
  const [now, tick] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => tick(new Date()), 15000);
    const warn = (e: BeforeUnloadEvent) => {
      if (writing.current || Object.keys(dirty.current).length)
        e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      clearInterval(id);
      window.removeEventListener("beforeunload", warn);
    };
  }, []);
  const [page, go] = useState("Today");
  const settings = useRef<HTMLDialogElement>(null);
  const { tasks, saved, theme, name, note } = data;
  const dark = theme === "dark";
  const greeting =
    now.getHours() < 12
      ? "morning"
      : now.getHours() < 18
        ? "afternoon"
        : "evening";
  const nav = [
    ["Today", LayoutGrid],
    ["Tasks", SquareCheckBig],
    ["Saved", Bookmark],
  ] as const;
  return (
    <div className={"app " + theme}>
      <header>
        <div className="wrap flex items-center justify-between">
          <button className="brand" onClick={() => go("Today")}>
            <Sunrise size={30} strokeWidth={2.3} />
            Daybook
          </button>
          <nav>
            {nav.map(([title, Icon]) => (
              <button
                key={title}
                aria-current={page === title ? "page" : undefined}
                onClick={() => go(title)}
              >
                <Icon />
                {title}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {status === "Retry save" && (
              <button className="error" onClick={save}>
                Retry save
              </button>
            )}
            <button
              title={dark ? "Light mode" : "Dark mode"}
              onClick={() => change({ theme: dark ? "light" : "dark" })}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              title="Settings"
              onClick={() => settings.current?.showModal()}
            >
              <Settings />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {page === "Today" ? (
          <section className="hero">
            <Artwork />
            <div>
              <h1>
                Good {greeting}
                {name ? ", " + name : ""}
              </h1>
              <p>
                <CalendarDays />
                {now.toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
            </div>
          </section>
        ) : (
          <h1 className="mb-6">
            {page === "Saved" ? "Saved stories" : "All tasks"}
          </h1>
        )}
        <div className={page === "Today" ? "columns" : "single"}>
          {page !== "Saved" && (
            <div className="flex flex-col gap-5 min-w-0">
              <Tasks tasks={tasks} update={(tasks) => change({ tasks })} />
              {page === "Today" && (
                <section className="card notes">
                  <h2>
                    <span className="badge amber">
                      <StickyNote />
                    </span>
                    Quick notes
                    <small className="ml-auto">
                      {status === "Saved" && <CloudCheck />}
                      {status}
                    </small>
                  </h2>
                  <textarea
                    aria-label="Quick notes"
                    placeholder="Jot something down…"
                    value={note}
                    onChange={(e) => change({ note: e.target.value }, 300)}
                  />
                </section>
              )}
            </div>
          )}
          {page !== "Tasks" && (
            <Reading
              saved={saved}
              update={(saved) => change({ saved })}
              onlySaved={page === "Saved"}
              now={now}
            />
          )}
        </div>
      </main>
      <dialog
        ref={settings}
        onClose={(e) => e.currentTarget.querySelector("form")?.reset()}
      >
        <form
          method="dialog"
          onSubmit={(e) => {
            if (
              (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                "value",
              ) !== "cancel"
            )
              change({
                name: String(new FormData(e.currentTarget).get("name")).trim(),
              });
          }}
        >
          <h2>
            Settings
            <button
              className="ml-auto"
              title="Close"
              value="cancel"
              type="button"
              onClick={() => settings.current?.close()}
            >
              <X />
            </button>
          </h2>
          <label>
            First name
            <input
              name="name"
              defaultValue={name}
              maxLength={24}
              placeholder="Optional"
            />
          </label>
          <button className="primary">Save changes</button>
        </form>
      </dialog>
    </div>
  );
}
function Tasks({
  tasks,
  update,
}: {
  tasks: Task[];
  update: (t: Task[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const [filter, select] = useState("All");
  const [edit, setEdit] = useState("");
  const [star, setStar] = useState(false);
  const left = tasks.filter((t) => !t.done).length;
  const visible = tasks
    .filter((t) => filter === "All" || (filter === "Active" ? !t.done : t.done))
    .sort((a, b) => +a.done - +b.done || +b.star - +a.star);
  function patch(id: string, values: Partial<Task>) {
    update(tasks.map((t) => (t.id === id ? { ...t, ...values } : t)));
  }
  return (
    <section className="card tasks">
      <h2>
        <span className="badge">
          <SquareCheckBig />
        </span>
        Tasks<span className="count">{left}</span>
        <select
          aria-label="Filter tasks"
          className="ml-auto"
          value={filter}
          onChange={(e) => select(e.target.value)}
        >
          {["All", "Active", "Completed"].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </h2>
      <form
        className="entry"
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          update([
            {
              id:
                crypto.randomUUID?.() ??
                crypto.getRandomValues(new Uint32Array(4)).join("-"),
              text: draft.trim(),
              done: false,
              star,
            },
            ...tasks,
          ]);
          setDraft("");
          setStar(false);
          select("All");
        }}
      >
        <Plus />
        <input
          aria-label="New task"
          placeholder="Add a task…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button
          title="Prioritize new task"
          type="button"
          aria-pressed={star}
          onClick={() => setStar(!star)}
        >
          <Star className={star ? "star" : ""} />
        </button>
        {draft.trim() && <button className="primary">Add</button>}
      </form>
      {!visible.length && (
        <div className="empty">
          <SquareCheckBig />
          <strong>
            {tasks.length ? "No matching tasks" : "Your list is clear"}
          </strong>
          {!tasks.length && "Add a task above to get started."}
        </div>
      )}
      {visible.map((t) => (
        <div key={t.id} className={"task " + (t.done ? "done" : "")}>
          <button
            className="circle"
            title={t.done ? "Reopen" : "Complete"}
            onClick={() => patch(t.id, { done: !t.done })}
          >
            {t.done && <Check size={14} />}
          </button>
          {edit === t.id ? (
            <input
              aria-label="Edit task"
              autoFocus
              defaultValue={t.text}
              onBlur={(e) => {
                if (e.target.value.trim())
                  patch(t.id, { text: e.target.value.trim() });
                setEdit("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") setEdit("");
                if (e.key === "Enter") e.currentTarget.blur();
              }}
            />
          ) : (
            <span>{t.text}</span>
          )}
          <button title="Edit" onClick={() => setEdit(t.id)}>
            <Pencil />
          </button>
          <button
            title="Delete"
            onClick={() => update(tasks.filter((other) => other.id !== t.id))}
          >
            <Trash2 />
          </button>
          <button
            title="Priority"
            aria-pressed={t.star}
            onClick={() => patch(t.id, { star: !t.star })}
          >
            <Star className={t.star ? "star" : ""} />
          </button>
        </div>
      ))}
    </section>
  );
}
function Reading({
  saved,
  update,
  onlySaved,
  now,
}: {
  saved: Story[];
  update: (s: Story[]) => void;
  onlySaved: boolean;
  now: Date;
}) {
  const [index, show] = useState(0);
  const feed = useQuery({
    queryKey: ["news"],
    queryFn: () => api<Feed>("news"),
    refetchInterval: 900000,
    enabled: !onlySaved,
  });
  const [busy, refreshing] = useState(false);
  const [error, failed] = useState(false);
  async function refresh() {
    refreshing(true);
    try {
      client.setQueryData(["news"], await api<Feed>("news?refresh=true"));
      failed(false);
      show(0);
    } catch {
      failed(true);
    } finally {
      refreshing(false);
    }
  }
  const items = onlySaved ? saved : feed.data?.stories || [];
  const size = 5,
    pages = Math.ceil(items.length / size),
    current = Math.max(0, Math.min(index, pages - 1));
  return (
    <section className="card reading">
      <h2>
        <span className="badge mint">
          {onlySaved ? <Bookmark /> : <Newspaper />}
        </span>
        {onlySaved ? "Bookmarks" : "Reading list"}
        {!onlySaved && (
          <button
            className="ml-auto"
            title="Refresh feed"
            disabled={busy}
            onClick={refresh}
          >
            <RefreshCw
              className={busy || feed.isFetching ? "animate-spin" : ""}
            />
          </button>
        )}
      </h2>
      {!onlySaved && (
        <div className="source">
          <b>Y</b>Hacker News
        </div>
      )}
      {!onlySaved && (feed.isError || error || feed.data?.stale) && (
        <p role="status">
          {items.length ? "Showing cached stories." : "Feed unavailable."}{" "}
          <button onClick={refresh}>Retry</button>
        </p>
      )}
      {!items.length && (
        <div className="empty">
          {onlySaved
            ? "Bookmark a story on Today to read it here."
            : feed.isLoading
              ? "Loading stories…"
              : ""}
        </div>
      )}
      {items.slice(current * size, current * size + size).map((s) => {
        const active = saved.some((x) => x.url === s.url);
        const hours = Math.max(
          0,
          Math.floor((+now - Date.parse(s.date)) / 3600000),
        );
        return (
          <article key={s.url}>
            <a href={s.url} target="_blank" rel="noopener noreferrer">
              {s.title}
              <small>
                {new URL(s.url).hostname.replace(/^www\./, "")} ·{" "}
                {hours >= 24
                  ? Math.floor(hours / 24) + "d"
                  : hours
                    ? hours + "h"
                    : "<1h"}{" "}
                ago
              </small>
            </a>
            <button
              title={active ? "Remove bookmark" : "Save story"}
              aria-pressed={active}
              onClick={() =>
                update(
                  active ? saved.filter((x) => x.url !== s.url) : [s, ...saved],
                )
              }
            >
              <Bookmark fill={active ? "currentColor" : "none"} />
            </button>
          </article>
        );
      })}
      {pages > 1 && (
        <footer>
          <small>
            {current + 1} of {pages}
          </small>
          <button
            title="Previous stories"
            disabled={!current}
            onClick={() => show(current - 1)}
          >
            <ChevronLeft />
          </button>
          <button
            title="Next stories"
            disabled={current >= pages - 1}
            onClick={() => show(current + 1)}
          >
            <ChevronRight />
          </button>
        </footer>
      )}
    </section>
  );
}
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <App />
  </QueryClientProvider>,
);
