import { useRef, useState } from "react";
import { supabase } from "../lib/supabase";

const EMPTY_FORM = {
  title: "",
  media_type: "movie",
  genres: "",
  mood: "exciting",
  release_year: "",
  description: "",
  poster_url: "",
};

export default function AdminTitles({
  titles,
  onCreated,
  onUpdated,
  onDeleted,
}) {
  const [form, setForm] = useState({
    ...EMPTY_FORM,
  });

  const [editingId, setEditingId] = useState(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const requestRunning = useRef(false);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function resetForm() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
  }

  function startEditing(title) {
    if (requestRunning.current) return;

    setEditingId(title.id);

    setForm({
      title: title.title,
      media_type: title.media_type,
      genres: (title.genres ?? []).join(", "),
      mood: title.mood,
      release_year: String(title.release_year),
      description: title.description ?? "",
      poster_url: title.poster_url ?? "",
    });

    setError("");
    setMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (requestRunning.current) return;

    setError("");
    setMessage("");

    const titleName = form.title.trim();
    const year = Number(form.release_year);

    const genres = [
      ...new Set(
        form.genres
          .split(",")
          .map((genre) => genre.trim().toLowerCase())
          .filter(Boolean)
      ),
    ];

    if (!titleName) {
      setError("Въведи име на заглавието.");
      return;
    }

    if (
      !Number.isInteger(year) ||
      year < 1888 ||
      year > 2100
    ) {
      setError("Въведи валидна година.");
      return;
    }

    if (genres.length === 0) {
      setError("Въведи поне един жанр.");
      return;
    }

    const values = {
      title: titleName,
      media_type: form.media_type,
      genres,
      mood: form.mood,
      release_year: year,
      description: form.description.trim(),
      poster_url: form.poster_url.trim() || null,
    };

    requestRunning.current = true;
    setBusy(true);

    try {
      if (editingId) {
        const { data, error } = await supabase
          .from("titles")
          .update(values)
          .eq("id", editingId)
          .select()
          .single();

        if (error) throw error;

        onUpdated(data);
        setMessage("Промените са запазени.");
      } else {
        const { data, error } = await supabase
          .from("titles")
          .insert(values)
          .select()
          .single();

        if (error) throw error;

        onCreated(data);
        setMessage("Заглавието е добавено.");
      }

      resetForm();
    } catch (error) {
      setError(error.message);
    } finally {
      requestRunning.current = false;
      setBusy(false);
    }
  }

  async function handleDelete(title) {
    if (requestRunning.current) return;

    const confirmed = window.confirm(
      `Да изтрия ли „${title.title}“ от каталога? ` +
      "То ще бъде премахнато и от потребителските списъци."
    );

    if (!confirmed) return;

    requestRunning.current = true;
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const { error } = await supabase
        .from("titles")
        .delete()
        .eq("id", title.id)
        .select("id")
        .single();

      if (error) throw error;

      onDeleted(title.id);

      if (editingId === title.id) {
        resetForm();
      }

      setMessage("Заглавието е изтрито.");
    } catch (error) {
      setError(error.message);
    } finally {
      requestRunning.current = false;
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Управление на каталога</h1>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {message && (
        <p role="status">{message}</p>
      )}

      <div className="panel">
        <h2>
          {editingId
            ? "Редактиране на заглавие"
            : "Добавяне на заглавие"}
        </h2>

        <form
          className="stack"
          onSubmit={handleSubmit}
        >
          <label>
            Име

            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              disabled={busy}
              required
            />
          </label>

          <label>
            Тип

            <select
              name="media_type"
              value={form.media_type}
              onChange={handleChange}
              disabled={busy}
            >
              <option value="movie">Филм</option>
              <option value="series">Сериал</option>
            </select>
          </label>

          <label>
            Жанрове, разделени със запетая

            <input
              name="genres"
              value={form.genres}
              onChange={handleChange}
              placeholder="Например: sci-fi, adventure"
              disabled={busy}
              required
            />
          </label>

          <label>
            Настроение

            <select
              name="mood"
              value={form.mood}
              onChange={handleChange}
              disabled={busy}
            >
              <option value="exciting">
                Вълнуващо
              </option>
              <option value="relaxing">
                Разпускащо
              </option>
              <option value="emotional">
                Емоционално
              </option>
              <option value="suspenseful">
                Напрегнато
              </option>
            </select>
          </label>

          <label>
            Година на излизане

            <input
              name="release_year"
              type="number"
              min="1888"
              max="2100"
              step="1"
              value={form.release_year}
              onChange={handleChange}
              disabled={busy}
              required
            />
          </label>

          <label>
            Описание

            <textarea
              name="description"
              rows={4}
              value={form.description}
              onChange={handleChange}
              disabled={busy}
            />
          </label>

          <label>
            Адрес на постера — незадължително

            <input
              name="poster_url"
              type="url"
              value={form.poster_url}
              onChange={handleChange}
              placeholder="https://..."
              disabled={busy}
            />
          </label>

          <div className="actions">
            <button type="submit" disabled={busy}>
              {busy
                ? "Изчакай..."
                : editingId
                  ? "Запази промените"
                  : "Добави заглавие"}
            </button>

            {editingId && (
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={resetForm}
              >
                Откажи редакцията
              </button>
            )}
          </div>
        </form>
      </div>

      <h2>Заглавия в каталога ({titles.length})</h2>

      {titles.length === 0 ? (
        <p>Каталогът е празен.</p>
      ) : (
        <div className="admin-title-list">
          {titles.map((title) => (
            <article
              className="admin-title-row"
              key={title.id}
            >
              <div>
                <h3>{title.title}</h3>

                <p className="muted">
                  {title.media_type === "movie"
                    ? "Филм"
                    : "Сериал"}
                  {" · "}
                  {title.release_year}
                </p>
              </div>

              <div className="actions">
                <button
                  type="button"
                  className="secondary"
                  disabled={busy}
                  onClick={() =>
                    startEditing(title)
                  }
                >
                  Редактирай
                </button>

                <button
                  type="button"
                  className="secondary"
                  disabled={busy}
                  onClick={() =>
                    handleDelete(title)
                  }
                >
                  Изтрий
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}