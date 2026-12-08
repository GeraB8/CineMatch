import {
  useEffect,
  useRef,
  useState,
} from "react";
import { supabase } from "./lib/supabase";
import AuthForm from "./components/AuthForm";
import TitleCard from "./components/TitleCard";
import MyLists from "./components/MyLists";

import {
  getLists,
  addTitleToList,
} from "./lib/lists";

function shuffle(items) {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

export default function App() {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
        setAuthReady(true);
      }
    );

    return () => data.subscription.unsubscribe();
  }, []);

  if (!authReady) {
    return <p className="loading">Starting CineMatch...</p>;
  }

  return (
    <CineMatch
      key={session?.user.id ?? "guest"}
      user={session?.user ?? null}
    />
  );
}

function CineMatch({ user }) {
  const userId = user?.id;
  const [screen, setScreen] = useState("home");
  const [error, setError] = useState("");

  const [titles, setTitles] = useState([]);
  const [lists, setLists] = useState([]);

  const [selectedListId, setSelectedListId] =useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState("");

  const [mediaType, setMediaType] = useState("movie");
  const [genre, setGenre] = useState("any");
  const [mood, setMood] = useState("any");
  const [period, setPeriod] = useState("any");

  const [recommendations, setRecommendations] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [role, setRole] = useState(user ? null : "guest");
  const saving = useRef(false);

  useEffect(() => {
    const userId = user?.id;
  let active = true;

  async function loadData() {
    setLoading(true);
    setLoadError("");

    try {
      const catalogueRequest = supabase
        .from("titles")
        .select("*")
        .order("title")
        .limit(1000);

      const listsRequest = userId
        ? getLists(userId)
        : Promise.resolve([]);

      const [titlesResult, userLists] =
        await Promise.all([
          catalogueRequest,
          listsRequest,
        ]);

      if (titlesResult.error) {
        throw titlesResult.error;
      }

      if (!active) return;

      setTitles(titlesResult.data ?? []);
      setLists(userLists);

      setSelectedListId(
        userLists[0]?.id ?? ""
      );
    } 
    
    catch (error) {
  if (active) {
    setLoadError(error.message);
  }
}
    finally {
      if (active) {
        setLoading(false);
      }
    }
  }

  loadData();

  return () => {
    active = false;
  };
}, [userId]);
  useEffect(() => {
    const userId = user?.id;
  let active = true;

  if (!userId) {
    setRole("guest");
    return;
  }

  async function loadRole() {
    const { data, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .maybeSingle();

    if (!active) return;

    if (error) {
      setRole("user");
      setError(error.message);
      return;
    }

    setRole(data?.role ?? "user");
  }

  loadRole();

  return () => {
    active = false;
  };
}, [userId]);
  function navigate(nextScreen) {
    setMessage("");
    setScreen(nextScreen);
  }

  function startDiscovery() {
  navigate("questions");
}

  function generateRecommendations(event) {
  event.preventDefault();

  const matches = titles.filter((title) => {
    if (title.media_type !== mediaType) {
      return false;
    }

    if (
      genre !== "any" &&
      !title.genres.includes(genre)
    ) {
      return false;
    }

    if (mood !== "any" && title.mood !== mood) {
      return false;
    }

    if (
      period === "newer" &&
      title.release_year < 2020
    ) {
      return false;
    }

    if (
      period === "older" &&
      title.release_year >= 2020
    ) {
      return false;
    }

    return true;
  });

  setRecommendations(shuffle(matches));
  setCurrentIndex(0);
  navigate("discover");
}

  async function saveCurrentTitle() {
  const title =
    recommendations[currentIndex];

  if (!title || saving.current) {
    return;
  }

  if (!user) {
    setError(
      "Влез в профила си, за да запазваш заглавия."
    );

    return;
  }

  const selectedList = lists.find(
    (list) => list.id === selectedListId
  );

  if (!selectedList) {
    setError(
      "Първо създай или избери списък."
    );

    return;
  }

  saving.current = true;
  setBusy(true);
  setError("");

  try {
    await addTitleToList(
      selectedList.id,
      title.id
    );

    setCurrentIndex(
      (current) => current + 1
    );
  } catch (error) {
    setError(error.message);
  } finally {
    saving.current = false;
    setBusy(false);
  }
}

  function skipCurrentTitle() {
    if (busy) return;

    setMessage("");
    setCurrentIndex((index) => index + 1);
  }

  

  async function logOut() {
    setMessage("");

    const { error } = await supabase.auth.signOut();

    if (error) setMessage(error.message);
  }

  const currentTitle = recommendations[currentIndex];

 

  return (
    <>
      <header className="site-header">
        <button
          className="brand"
          onClick={() => navigate("home")}
          disabled={busy}
        >
          CineMatch
        </button>

        <nav aria-label="Main navigation">
          <button
          className="secondary"
          onClick={() => navigate("lists")}
          >
          Моите списъци ({lists.length})
          </button>

          {user ? (
            <>
              <button
                className="secondary"
                onClick={logOut}
                disabled={busy}
              >
                Log out
              </button>
            </>
          ) : (
            <button onClick={() => navigate("login")}>
              Log in
            </button>
          )}
        </nav>
      </header>

      <main>
      {error && (
  <p className="error" role="alert">
    {error}
  </p>
)}
        {message && <p role="alert">{message}</p>}

        {loading ? (
          <p role="status">Loading the catalogue...</p>
        ) : loadError ? (
          <div role="alert">
            <p>Could not load CineMatch: {loadError}</p>
            <button onClick={() => window.location.reload()}>
              Try again
            </button>
          </div>
        ) : (
          <>
            {screen === "home" && (
              <section className="hero">
                <p className="eyebrow">
                  Your next watch starts here
                </p>

                <h1>Less searching. More watching.</h1>

                <p>
                  Choose movies or series, tell us what
                  you like, and swipe to build your watchlist.
                </p>

                <button onClick={startDiscovery}>
                  Find My Next Watch
                </button>

                {!user && (
                  <p className="muted">
                    Log in to generate recommendations
                    and save your favorites.
                  </p>
                )}
              </section>
            )}

            {screen === "login" && <AuthForm />}

            {screen === "questions" && (
              <section className="panel narrow">
                <h1>What would you like to watch?</h1>

                <form onSubmit={generateRecommendations}>
                  <label>
                    First, choose movies or series
                    <select
                      value={mediaType}
                      onChange={(event) =>
                        setMediaType(event.target.value)
                      }
                    >
                      <option value="movie">Movies</option>
                      <option value="series">Series</option>
                    </select>
                  </label>

                  <label>
                    Which genre?
                    <select
                      value={genre}
                      onChange={(event) =>
                        setGenre(event.target.value)
                      }
                    >
                      <option value="any">Any genre</option>
                      <option value="action">Action</option>
                      <option value="adventure">Adventure</option>
                      <option value="comedy">Comedy</option>
                      <option value="drama">Drama</option>
                      <option value="mystery">Mystery</option>
                      <option value="romance">Romance</option>
                      <option value="sci-fi">Sci-Fi</option>
                    </select>
                  </label>

                  <label>
                    What mood are you in?
                    <select
                      value={mood}
                      onChange={(event) =>
                        setMood(event.target.value)
                      }
                    >
                      <option value="any">Any mood</option>
                      <option value="exciting">Exciting</option>
                      <option value="relaxing">Relaxing</option>
                      <option value="emotional">Emotional</option>
                      <option value="suspenseful">
                        Suspenseful
                      </option>
                    </select>
                  </label>

                  <label>
                    Which release period?
                    <select
                      value={period}
                      onChange={(event) =>
                        setPeriod(event.target.value)
                      }
                    >
                      <option value="any">Any year</option>
                      <option value="newer">
                        2020 onward
                      </option>
                      <option value="older">
                        Before 2020
                      </option>
                    </select>
                  </label>

                  <button type="submit">
                    Generate My Matches
                  </button>
                </form>
              </section>
            )}

            {screen === "discover" && (
              <section className="discovery">
                <h1>Your matches</h1>
                {user ? (
                lists.length > 0 ? (
                <label className="save-list-select">
                Запазвай в списък<select
                value={selectedListId}
                disabled={busy}
                onChange={(event) =>
                setSelectedListId(event.target.value)
        }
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
  ) : (
    <div className="panel">
      <p>
        Създай списък, за да запазваш заглавия.
        Можеш да продължиш да разглеждаш и без него.
      </p>

      <button
        onClick={() => navigate("lists")}
      >
        Създай първия си списък
      </button>
    </div>
  )
) : (
  <p>
    Разглеждаш като гост.{" "}
    <button
      className="secondary"
      onClick={() => navigate("login")}
    >
      Влез, за да запазваш
    </button>
  </p>
)}
                {currentTitle ? (
                  <>
                    <p>
                      {currentIndex + 1} of{" "}
                      {recommendations.length}
                    </p>

                    <p className="muted">
                      Swipe right to save. Swipe left to skip.
                    </p>

                    <TitleCard
                      key={currentTitle.id}
                      title={currentTitle}
                      swipeEnabled
                      onSave={saveCurrentTitle}
                      onSkip={skipCurrentTitle}
                      disabled={busy}
                    />

                    {busy && (
                      <p role="status">Saving your title...</p>
                    )}
                  </>
                ) : (
                  <div className="panel">
                    <h2>
                      {recommendations.length === 0
                        ? "No matching titles"
                        : "You reached the end"}
                    </h2>

                    <p>
                      Try different answers or visit your
                      watchlist to see your saved titles.
                    </p>

                    <button
                      onClick={() => navigate("questions")}
                    >
                      Change My Answers
                    </button>
                  </div>
                )}
              </section>
            )}

            {screen === "library" && (
              <section>
                <h1>Library</h1>
                <p>Browse all titles in the CineMatch catalogue.</p>

                {titles.length === 0 ? (
                  <p>The catalogue is empty.</p>
                ) : (
                  <div className="grid">
                    {titles.map((title) => (
                      <TitleCard
                        key={title.id}
                        title={title}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {screen === "lists" && user && (
  <MyLists
    userId={user.id}
    lists={lists}
    onListCreated={(newList) => {
      setLists((current) => [
        newList,
        ...current,
      ]);

      setSelectedListId(newList.id);
    }}
    onListDeleted={(deletedId) => {
      setLists((current) =>
        current.filter(
          (list) => list.id !== deletedId
        )
      );

      setSelectedListId((current) =>
        current === deletedId
          ? ""
          : current
      );
    }}
  />
)}
          </>
        )}
      </main>
    </>
  );
}