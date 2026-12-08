import { useEffect, useState } from "react";

import TitleCard from "./TitleCard";

import {
  createList,
  deleteList,
  getListItems,
  removeTitleFromList,
} from "../lib/lists";

export default function MyLists({
  userId,
  lists,
  onListCreated,
  onListDeleted,
}) {
  const [name, setName] = useState("");

  const [selectedId, setSelectedId] = useState(
    lists[0]?.id ?? ""
  );

  const [items, setItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const selectedList = lists.find(
    (list) => list.id === selectedId
  );

  useEffect(() => {
    let active = true;

    setItems([]);
    setError("");

    if (!selectedId) {
      setLoadingItems(false);
      return;
    }

    async function loadItems() {
      setLoadingItems(true);

      try {
        const data = await getListItems(selectedId);

        if (active) {
          setItems(data);
        }
      } catch (error) {
        if (active) {
          setError(error.message);
        }
      } finally {
        if (active) {
          setLoadingItems(false);
        }
      }
    }

    loadItems();

    return () => {
      active = false;
    };
  }, [selectedId]);

  async function handleCreate(event) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");

    try {
      const newList = await createList(userId, name);

      onListCreated(newList);
      setSelectedId(newList.id);
      setName("");
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove(titleId) {
    if (busy || !selectedId) return;

    setBusy(true);
    setError("");

    try {
      await removeTitleFromList(selectedId, titleId);

      setItems((current) =>
        current.filter(
          (item) => item.title_id !== titleId
        )
      );
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (busy || !selectedList) return;

    const confirmed = window.confirm(
      `Да изтрия ли списъка „${selectedList.name}“?`
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");

    try {
      await deleteList(selectedId);

      const nextList = lists.find(
        (list) => list.id !== selectedId
      );

      onListDeleted(selectedId);
      setSelectedId(nextList?.id ?? "");
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Моите списъци</h1>

      <form
        className="list-create-form"
        onSubmit={handleCreate}
      >
        <label>
          Име на новия списък

          <input
            value={name}
            maxLength={80}
            required
            disabled={busy}
            placeholder="Например: За уикенда"
            onChange={(event) =>
              setName(event.target.value)
            }
          />
        </label>

        <button disabled={busy || !name.trim()}>
          {busy ? "Изчакай..." : "Създай списък"}
        </button>
      </form>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {lists.length === 0 ? (
        <p>
          Все още нямаш списъци. Създай първия си
          чрез формата по-горе.
        </p>
      ) : (
        <>
          <div className="list-toolbar">
            <label>
              Отвори списък

              <select
                value={selectedId}
                disabled={busy}
                onChange={(event) => {
                  setItems([]);
                  setLoadingItems(true);
                  setSelectedId(event.target.value);
                }}
              >
                <option value="" disabled>
                  Избери списък
                </option>

                {lists.map((list) => (
                  <option
                    key={list.id}
                    value={list.id}
                  >
                    {list.name}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              className="secondary"
              disabled={busy || !selectedList}
              onClick={handleDelete}
            >
              Изтрий списъка
            </button>
          </div>

          {selectedList && (
            <h2>{selectedList.name}</h2>
          )}

          {loadingItems ? (
            <p role="status">
              Зареждане на заглавията...
            </p>
          ) : selectedList && items.length === 0 ? (
            <p>
              Този списък е празен. Отвори предложенията
              и запази първото заглавие.
            </p>
          ) : (
            <div className="grid">
              {items.map((item) =>
                item.titles ? (
                  <TitleCard
                    key={item.title_id}
                    title={item.titles}
                  >
                    <div className="actions">
                      <button
                        className="secondary"
                        disabled={busy}
                        onClick={() =>
                          handleRemove(item.title_id)
                        }
                      >
                        Премахни от списъка
                      </button>
                    </div>
                  </TitleCard>
                ) : null
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}