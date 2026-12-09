import { useEffect, useRef, useState } from "react";

import {
  getAdminUsers,
  changeUserRole,
} from "../lib/adminUsers";

export default function AdminUsers({
  currentUserId,
}) {
  const [users, setUsers] = useState([]);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [reload, setReload] = useState(0);

  const changingRole = useRef(false);

  useEffect(() => {
    let active = true;

    async function loadUsers() {
      setLoading(true);
      setError("");
      setUsers([]);

      try {
        const data = await getAdminUsers(page);

        if (!active) return;

        setUsers(data.users);
        setHasNext(data.hasNext);
      } catch (error) {
        if (active) {
          setError(error.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadUsers();

    return () => {
      active = false;
    };
  }, [page, reload]);

  async function handleRoleChange(user) {
    if (
      changingRole.current ||
      user.id === currentUserId
    ) {
      return;
    }

    const nextRole =
      user.role === "admin" ? "user" : "admin";

    const confirmed = window.confirm(
      nextRole === "admin"
        ? `Да дам ли администраторски права на ${user.email}?`
        : `Да премахна ли администраторските права на ${user.email}?`
    );

    if (!confirmed) return;

    changingRole.current = true;
    setBusy(true);
    setError("");
    setMessage("");

    try {
      await changeUserRole(
        user.id,
        nextRole
      );

      setUsers((current) =>
        current.map((item) =>
          item.id === user.id
            ? { ...item, role: nextRole }
            : item
        )
      );

      setMessage("Ролята е променена.");
    } catch (error) {
      setError(error.message);
    } finally {
      changingRole.current = false;
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Потребители</h1>

      {error && (
        <div className="error" role="alert">
          <p>{error}</p>

          <button
            type="button"
            disabled={loading || busy}
            onClick={() =>
              setReload((current) => current + 1)
            }
          >
            Опитай отново
          </button>
        </div>
      )}

      {message && (
        <p role="status">{message}</p>
      )}

      {loading ? (
        <p role="status">
          Зареждане на потребителите...
        </p>
      ) : (
        <>
          <div className="admin-title-list">
            {users.map((user) => (
              <article
                key={user.id}
                className="admin-title-row"
              >
                <div>
                  <h3>
                    {user.email || "Без имейл"}

                    {user.id === currentUserId &&
                      " — твоят акаунт"}
                  </h3>

                  <p>
                    Роля:{" "}
                    {user.role === "admin"
                      ? "Администратор"
                      : "Потребител"}
                  </p>

                  <p className="muted">
                    Регистрация:{" "}
                    {new Date(
                      user.created_at
                    ).toLocaleDateString("bg-BG")}
                  </p>
                </div>

                <button
                  type="button"
                  className="secondary"
                  disabled={
                    busy ||
                    user.id === currentUserId
                  }
                  onClick={() =>
                    handleRoleChange(user)
                  }
                >
                  {user.role === "admin"
                    ? "Направи потребител"
                    : "Направи администратор"}
                </button>
              </article>
            ))}
          </div>

          {!error && users.length === 0 && (
            <p>
              Няма потребители на тази страница.
            </p>
          )}

          <div className="actions pagination">
            <button
              type="button"
              className="secondary"
              disabled={busy || page === 1}
              onClick={() => {
                setMessage("");
                setPage((current) => current - 1);
              }}
            >
              Предишна
            </button>

            <span>Страница {page}</span>

            <button
              type="button"
              className="secondary"
              disabled={
                busy || Boolean(error) || !hasNext
              }
              onClick={() => {
                setMessage("");
                setPage((current) => current + 1);
              }}
            >
              Следваща
            </button>
          </div>
        </>
      )}
    </section>
  );
}