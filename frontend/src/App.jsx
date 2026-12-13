import { useEffect, useState } from "react";

const API = window.location.hostname === "localhost" ? "http://localhost:8080" : "https://streambox-myspace-99a3d.containers.snapdeploy.app";
const _me = (() => { try { return JSON.parse(localStorage.getItem("vibex_user")); } catch { return null; } })(); if (!_me) window.location.replace("/login.html"); const USER_ID = _me ? _me.userId : 0; // apram login module-la irundhu varum

// TMDB free key inga quotes kulla paste pannunga (GitHub-ku anuppum munnaadi eduthudunga)
const TMDB_KEY = import.meta.env.VITE_TMDB_KEY || "";
// Correct poster varadhukku year (venum na serunga)
const YEARS = { leo: 2023, vikram: 2022, jailer: 2023, master: 2021, "3idiots": 2009, "96": 2018 };

const POSTERS = [
  "linear-gradient(160deg,#3a1c4d,#ff2d75)",
  "linear-gradient(160deg,#10204a,#3b6bff)",
  "linear-gradient(160deg,#0f3b3a,#19c39a)",
  "linear-gradient(160deg,#4a2a0f,#ff9f43)",
  "linear-gradient(160deg,#2a1050,#8e54e9)",
  "linear-gradient(160deg,#4a0f1f,#ff5a5a)",
];

function posterFor(title) {
  let s = 0;
  for (const c of title || "") s += c.charCodeAt(0);
  return POSTERS[s % POSTERS.length];
}

function slug(t) {
  return (t || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

const EXTS = ["jpg", "jpeg", "png", "webp"];
const tmdbCache = {};

async function fetchTmdb(title) {
  if (!TMDB_KEY) return "";
  if (title in tmdbCache) return tmdbCache[title];
  try {
    const y = YEARS[slug(title)];
    const url = y
      ? `https://api.themoviedb.org/3/search/movie?api_key=${TMDB_KEY}&query=${encodeURIComponent(title)}&year=${y}`
      : `https://api.themoviedb.org/3/search/multi?api_key=${TMDB_KEY}&query=${encodeURIComponent(title)}`;
    const j = await (await fetch(url)).json();
    const list = (j.results || []).filter((x) => x.poster_path);
    const hit = list.find((x) => x.original_language === "ta") || list[0];
    tmdbCache[title] = hit ? `https://image.tmdb.org/t/p/w342${hit.poster_path}` : "";
  } catch {
    tmdbCache[title] = "";
  }
  return tmdbCache[title];
}
async function fetchTrailer(title) {
  try {
    const y = YEARS[slug(title)];
    const q = `api_key=${TMDB_KEY}&query=${encodeURIComponent(title)}`;
    const url = y
      ? `https://api.themoviedb.org/3/search/movie?${q}&year=${y}`
      : `https://api.themoviedb.org/3/search/multi?${q}`;
    const j = await (await fetch(url)).json();
    const list = (j.results || []).filter((x) => x.poster_path);
    const hit = y ? list.find((x) => x.original_language === "ta") || list[0] : list[0];
    if (!hit) return "";
    const type = hit.media_type || "movie";
    const v = await (await fetch(`https://api.themoviedb.org/3/${type}/${hit.id}/videos?api_key=${TMDB_KEY}&include_video_language=ta,en,ko,null`)).json();
    const yt = (v.results || []).filter((x) => x.site === "YouTube");
    const t = yt.find((x) => x.type === "Trailer") || yt[0];
    return t ? t.key : "";
  } catch {
    return "";
  }
}
// 1) public/posters file  2) TMDB original poster  3) colour box
function Poster({ title }) {
  const [i, setI] = useState(0);
  const [remote, setRemote] = useState("");

  useEffect(() => {
    if (i >= EXTS.length) fetchTmdb(title).then(setRemote);
  }, [i, title]);

  if (i < EXTS.length) {
    return (
      <img className="pimg" alt="" src={`/posters/${slug(title)}.${EXTS[i]}`}
        onError={() => setI(i + 1)} />
    );
  }
  return remote ? <img className="pimg" alt="" src={remote} /> : null;
}

function fmtMin(min) {
  const m = Math.max(Math.round(min || 0), 0);
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h && r) return `${h}h ${r}m`;
  if (h) return `${h}h`;
  return `${r}m`;
}

function fmtDate(d) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
}

function fmtTime(d) {
  if (!d) return "";
  return new Date(d).toLocaleString("en-IN", {
    day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
  });
}

function Title({ a, b }) {
  return <h2><div>{a} <span>{b}</span></div></h2>;
}

export default function App() {
  const [profile, setProfile] = useState({});
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [history, setHistory] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [newMovie, setNewMovie] = useState("");
  const [editing, setEditing] = useState(false);
  const [msg, setMsg] = useState("");

  const [likedSet, setLikedSet] = useState([]);
  const [counts, setCounts] = useState({});
  const [commentFor, setCommentFor] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [shareFor, setShareFor] = useState(null);
  const [toast, setToast] = useState("");

  const [showSettings, setShowSettings] = useState(false);
  const [confirmClear, setConfirmClear] = useState("");
  const [loggedOut, setLoggedOut] = useState(false);
  const [trailer, setTrailer] = useState(null);

  function showToast(t) {
    setToast(t);
    setTimeout(() => setToast(""), 2200);
  }

  async function loadReactions() {
    try {
      const l = await (await fetch(`${API}/reactions/likes?userId=${USER_ID}`)).json();
      const c = await (await fetch(`${API}/reactions/counts`)).json();
      setLikedSet(l.map((x) => x.movie_title));
      const map = {};
      c.forEach((r) => { map[r.movie_title] = { likes: Number(r.likes), comments: Number(r.comments) }; });
      setCounts(map);
    } catch { /* reactions backend ready illana skip */ }
  }

  async function load() {
    try {
      const p = await (await fetch(`${API}/profile?userId=${USER_ID}`)).json();
      const h = await (await fetch(`${API}/history?userId=${USER_ID}`)).json();
      const w = await (await fetch(`${API}/watchlist?userId=${USER_ID}`)).json();
      const me = p[0] || {};
      setProfile(me);
      setName(me.display_name || "");
      setBio(me.bio || "");
      setHistory(h);
      setWatchlist(w);
    } catch {
      setMsg("Backend run aagala");
    }
    loadReactions();
  }

  useEffect(() => { load(); }, []);

  async function saveProfile() {
    const q = new URLSearchParams({ userId: USER_ID, displayName: name, bio });
    const res = await fetch(`${API}/profile?${q}`, { method: "PUT" });
    setMsg(res.ok ? "Profile saved ✅" : "Save aagala");
    load();
  }

  async function removeHistory(title) {
    const q = new URLSearchParams({ userId: USER_ID, movieTitle: title });
    await fetch(`${API}/history?${q}`, { method: "DELETE" });
    load();
  }

  async function addWatch() {
    if (!newMovie.trim()) return;
    const q = new URLSearchParams({ userId: USER_ID, movieTitle: newMovie.trim() });
    await fetch(`${API}/watchlist?${q}`, { method: "POST" });
    setNewMovie("");
    load();
  }

  async function removeWatch(title) {
    const q = new URLSearchParams({ userId: USER_ID, movieTitle: title });
    await fetch(`${API}/watchlist?${q}`, { method: "DELETE" });
    load();
  }

  async function clearAllHistory() {
    for (const m of history) {
      const q = new URLSearchParams({ userId: USER_ID, movieTitle: m.movie_title });
      await fetch(`${API}/history?${q}`, { method: "DELETE" });
    }
    setConfirmClear("");
    showToast("Watch history cleared ✅");
    load();
  }

  async function clearAllWatchlist() {
    for (const m of watchlist) {
      const q = new URLSearchParams({ userId: USER_ID, movieTitle: m.movie_title });
      await fetch(`${API}/watchlist?${q}`, { method: "DELETE" });
    }
    setConfirmClear("");
    showToast("Watchlist cleared ✅");
    load();
  }

  async function toggleLike(title) {
    const q = new URLSearchParams({ userId: USER_ID, movieTitle: title });
    await fetch(`${API}/reactions/like?${q}`, { method: "POST" });
    loadReactions();
  }

  async function loadComments(title) {
    const q = new URLSearchParams({ movieTitle: title });
    const c = await (await fetch(`${API}/reactions/comments?${q}`)).json();
    setComments(c);
  }

  function openComments(title) {
    setCommentFor(title);
    setComments([]);
    setCommentText("");
    loadComments(title);
  }

  async function postComment() {
    if (!commentText.trim()) return;
    const q = new URLSearchParams({ userId: USER_ID, movieTitle: commentFor, text: commentText.trim() });
    await fetch(`${API}/reactions/comments?${q}`, { method: "POST" });
    setCommentText("");
    loadComments(commentFor);
    loadReactions();
  }

  async function deleteComment(id) {
    const q = new URLSearchParams({ commentId: id, userId: USER_ID });
    await fetch(`${API}/reactions/comments?${q}`, { method: "DELETE" });
    loadComments(commentFor);
    loadReactions();
  }

  const shareLink = shareFor ? `${window.location.origin}/?movie=${encodeURIComponent(shareFor)}` : "";
  const shareText = shareFor ? `Naan "${shareFor}" paathen! 🎬 Neengalum paarunga: ${shareLink}` : "";

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareLink);
      showToast("Link copied ✅");
    } catch {
      showToast("Could not copy. Please select the link and copy it");
    }
  }

  async function moreShare() {
    if (navigator.share) {
      try { await navigator.share({ title: shareFor, text: shareText, url: shareLink }); } catch { /* cancel */ }
    } else {
      copyLink();
    }
  }

  // Swetha-oda login module ready aanadhum inga avanga logout function-ah call pannanum
  function logout() {
    setShowSettings(false);
    localStorage.removeItem("vibex_user"); window.location.href = "/login.html";
  }

  const unfinished = history.filter(
    (m) => m.progress_minutes > 0 && m.progress_minutes < m.total_duration_minutes
  );
  const totalWatched = history.reduce((sum, m) => sum + (m.progress_minutes || 0), 0);
  const initial = (profile.display_name || "?").charAt(0).toUpperCase();
  async function openTrailer(title) {
    setTrailer({ title, key: null });
    const key = await fetchTrailer(title);
    setTrailer((t) => (t && t.title === title ? { title, key } : t));
  }
  function card({ id, title, badge, meta, extra, progress, onRemove }) {
    const isLiked = likedSet.includes(title);
    const c = counts[title] || { likes: 0, comments: 0 };
    return (
      <div className="card" key={id}>
         <div className="poster" onClick={() => openTrailer(title)} style={{ background: posterFor(title), cursor: "pointer" }}>
          <span className="pl">{title.charAt(0).toUpperCase()}</span>
          <Poster title={title} />
          <span className="badge">{badge || "Movie"}</span>
          {isLiked && <span className="tag">❤️</span>}
          {progress != null && (
            <div className="pbar"><div style={{ width: `${progress}%` }} /></div>
          )}
        </div>
        <div className="cinfo">
          <div className="ctitle">{title}</div>
          <div className="cmeta">{meta}</div>
          {extra && <div className="cextra">{extra}</div>}
          <div className="actions">
            <button className={`act ${isLiked ? "on" : ""}`} onClick={() => toggleLike(title)}>
              {isLiked ? "❤️" : "🤍"} {c.likes}
            </button>
            <button className="act" onClick={() => openComments(title)}>💬 {c.comments}</button>
            <button className="act" onClick={() => setShareFor(title)}>↗ Share</button>
            {onRemove && <button className="act rm" onClick={onRemove}>✕</button>}
          </div>
        </div>
      </div>
    );
  }

  const styles = `
    :root { --pink:#ff2d75; --bg:#0b0b14; --panel:#14141f; --line:rgba(255,255,255,.08); }
    body { display:block; margin:0; min-height:100vh; color:#fff;
      font-family:'Segoe UI', Arial, sans-serif; background:var(--bg); }
    #root { width:auto; max-width:none; min-height:auto; margin:0; border:0; text-align:left; display:block; }

    .nav { display:flex; justify-content:space-between; align-items:center; padding:14px 36px; gap:16px; flex-wrap:wrap;
      background:#0f0f1a; border-bottom:1px solid var(--line); position:sticky; top:0; z-index:10; }
    .brand { font-size:20px; font-weight:800; color:var(--pink); display:flex; align-items:center; gap:8px; }
    .navr { display:flex; align-items:center; gap:22px; flex-wrap:wrap; }
    .links { display:flex; gap:22px; font-size:13.5px; font-weight:600; }
    .links span { cursor:pointer; opacity:.85; }
    .links span:hover { color:var(--pink); }
    .links .on { color:var(--pink); border-bottom:2px solid var(--pink); padding-bottom:3px; }
    .navbtns { display:flex; gap:10px; }
    .nbtn { background:transparent; border:1px solid rgba(255,255,255,.25); color:#fff; padding:7px 16px; font-size:13px; }
    .nbtn:hover { border-color:var(--pink); color:var(--pink); filter:none; }
    .nbtn.lo { background:var(--pink); border-color:var(--pink); color:#fff; }
    .nbtn.lo:hover { color:#fff; filter:brightness(1.12); }

    .hero { padding:46px 36px; background:linear-gradient(100deg,#2c0f33 0%,#1a0d2e 45%,#101a45 100%);
      border-bottom:1px solid var(--line); }
    .hero h1 { margin:0; font-size:42px; line-height:1.15; }
    .hero h1 span { color:var(--pink); }
    .hero p { margin:10px 0 18px; opacity:.8; font-size:14.5px; }

    .wrap { padding:10px 36px 70px; }
    .stats { display:flex; gap:14px; flex-wrap:wrap; margin-top:26px; }
    .stat { background:var(--panel); border:1px solid var(--line); padding:14px 22px; border-radius:14px; min-width:140px; }
    .stat b { display:block; font-size:22px; }
    .stat span { font-size:12.5px; opacity:.7; }
    .stat.big { background:linear-gradient(90deg,#ff2d75,#b3166b); border:0; }
    .stat.big span { opacity:.9; }

    h2 { font-size:22px; margin:38px 0 16px; }
    h2 span { color:var(--pink); }

    .profiles { display:flex; gap:28px; align-items:flex-start; flex-wrap:wrap; }
    .pf { text-align:center; width:100px; }
    .circle { width:100px; height:100px; border-radius:50%; display:flex; align-items:center; justify-content:center;
      font-size:42px; font-weight:700; margin-bottom:8px; }
    .me { background:linear-gradient(135deg,#ff2d75,#8e2bff); border:3px solid #fff; position:relative; }
    .me::after { content:"✓"; position:absolute; right:-4px; bottom:-4px; width:30px; height:30px; border-radius:50%;
      background:#e8e8f0; color:#222; font-size:16px; display:flex; align-items:center; justify-content:center; }
    .add { background:var(--panel); border:1px solid var(--line); font-size:44px; font-weight:300; }
    .pname { font-size:14px; opacity:.9; }

    .editbar { margin-top:20px; background:var(--panel); border-radius:16px; padding:18px; max-width:520px;
      border:1px solid var(--line); }
    input { display:block; width:94%; padding:11px 14px; margin:8px 0; border-radius:10px;
      border:1px solid var(--line); background:#0d0d18; color:#fff; font-size:14.5px; }
    input::placeholder { color:rgba(255,255,255,.45); }
    input:focus { outline:none; border-color:var(--pink); }
    button { background:var(--pink); color:#fff; border:0; padding:9px 22px; border-radius:22px;
      cursor:pointer; font-weight:700; font-size:13.5px; }
    button:hover { filter:brightness(1.12); }
    button.ghost { background:transparent; border:1px solid var(--pink); color:var(--pink); padding:7px 18px; }
    .msg { margin:8px 0 0; color:#9dffd0; }

    .rail { display:flex; gap:18px; overflow-x:auto; padding:4px 4px 14px; }
    .card { flex:0 0 208px; background:var(--panel); border:1px solid var(--line); border-radius:14px;
      overflow:hidden; transition:transform .2s, border-color .2s; }
    .card:hover { transform:translateY(-5px); border-color:var(--pink); }
    .poster { height:150px; position:relative; display:flex; align-items:center; justify-content:center; overflow:hidden; }
    .pimg { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center 20%; z-index:1; }
    .badge { position:absolute; top:8px; left:8px; z-index:2; background:var(--pink); font-size:10.5px; font-weight:700;
      padding:3px 10px; border-radius:12px; }
    .pl { font-size:58px; font-weight:800; color:rgba(255,255,255,.9); text-shadow:0 3px 10px rgba(0,0,0,.4); }
    .tag { position:absolute; top:8px; right:10px; z-index:2; font-size:19px; filter:drop-shadow(0 1px 3px rgba(0,0,0,.7)); }
    .pbar { position:absolute; left:0; right:0; bottom:0; z-index:2; height:5px; background:rgba(255,255,255,.3); }
    .pbar > div { height:100%; background:var(--pink); }
    .cinfo { padding:12px 14px 14px; }
    .ctitle { font-weight:700; font-size:15px; margin-bottom:3px; }
    .cmeta { font-size:12px; opacity:.7; min-height:15px; }
    .cextra { font-size:12px; margin-top:4px; color:#ff8fb7; }
    .done { color:#7bffb2; opacity:1; }
    .actions { display:flex; gap:6px; margin-top:10px; flex-wrap:wrap; }
    .act { background:#1d1d2e; border:1px solid var(--line); padding:5px 10px; border-radius:18px;
      font-size:12px; font-weight:500; color:#fff; }
    .act:hover { background:#272740; }
    .act.on { background:rgba(255,45,117,.2); border-color:var(--pink); }
    .act.rm { padding:5px 9px; }
    .addrow { display:flex; gap:12px; align-items:center; max-width:540px; }
    .addrow input { margin:0; }
    .empty { opacity:.6; font-style:italic; }
    .credit { margin-top:34px; font-size:11.5px; opacity:.5; }

    .overlay { position:fixed; inset:0; background:rgba(0,0,0,.75); display:flex; align-items:center;
      justify-content:center; z-index:30; padding:16px; }
    .modal { width:min(500px,100%); max-height:82vh; overflow:auto; background:var(--panel); border-radius:18px;
      padding:22px; border:1px solid var(--line); box-shadow:0 20px 60px rgba(0,0,0,.6); }
    .mhead { display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; }
    .mhead h3 { margin:0; font-size:18px; }
    .close { background:#232338; padding:6px 12px; border-radius:10px; }
    .crow { display:flex; gap:10px; margin-top:12px; }
    .cav { flex:0 0 36px; height:36px; border-radius:50%; background:linear-gradient(135deg,#ff2d75,#8e2bff);
      display:flex; align-items:center; justify-content:center; font-weight:700; }
    .cbody { flex:1; background:#1b1b2c; padding:9px 12px; border-radius:12px; }
    .cname { font-weight:600; font-size:13.5px; }
    .ctime { font-size:11.5px; opacity:.55; margin-left:6px; font-weight:400; }
    .ctext { margin-top:3px; font-size:14.5px; word-break:break-word; }
    .cdel { background:none; padding:0; font-size:12px; opacity:.8; margin-top:4px; color:#ff7aa5; }
    .cform { display:flex; gap:10px; margin-top:16px; }
    .cform input { margin:0; flex:1; width:auto; }
    .sbtns { display:flex; gap:10px; flex-wrap:wrap; margin-top:14px; }
    .sbtn { text-decoration:none; color:#fff; background:var(--pink); padding:9px 20px; border-radius:22px;
      font-weight:700; font-size:13.5px; }
    .wa { background:#1faa59; }
    .srow { display:flex; justify-content:space-between; align-items:center; gap:12px; padding:14px 0;
      border-bottom:1px solid var(--line); }
    .srow:last-of-type { border-bottom:0; }
    .srow b { display:block; font-size:14.5px; }
    .srow small { opacity:.65; font-size:12px; }
    .danger { background:transparent; border:1px solid #ff5a5a; color:#ff7a7a; padding:7px 16px; }
    .danger.sure { background:#ff3b3b; color:#fff; }
    .toast { position:fixed; bottom:28px; left:50%; transform:translateX(-50%); background:#fff; color:#222;
      padding:11px 22px; border-radius:30px; font-weight:600; z-index:40; box-shadow:0 8px 24px rgba(0,0,0,.4); }
    .bye { min-height:100vh; display:flex; align-items:center; justify-content:center; text-align:center; padding:20px;
      background:linear-gradient(100deg,#2c0f33 0%,#1a0d2e 45%,#101a45 100%); }
    .bye h1 { font-size:36px; margin:0 0 8px; }
    .bye p { opacity:.75; margin:0 0 22px; }
  `;

  if (loggedOut) {
    return (
      <main>
        <style>{styles}</style>
        <div className="bye">
          <div>
            <div style={{ fontSize: 60 }}>👋</div>
            <h1>Logged <span style={{ color: "#ff2d75" }}>out</span></h1>
            <p>Marubadiyum santhippom, {profile.display_name || "Guest"}!</p>
            <button onClick={() => setLoggedOut(false)}>Login again</button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main>
      <style>{styles}</style>

      <nav className="nav">
        <div className="brand">🎬 VibeX</div>
        <div className="navr">
          <div className="links">
            <span style={{ cursor: "pointer" }} onClick={() => (window.location.href = "/movies.html")}>Home</span><span style={{ cursor: "pointer" }} onClick={() => (window.location.href = "/movies.html#movies")}>Movies</span><span style={{ cursor: "pointer" }} onClick={() => (window.location.href = "/movies.html#series")}>Web Series</span><span style={{ cursor: "pointer" }} onClick={() => (window.location.href = "/movies.html#explore")}>Explore</span><span style={{ cursor: "pointer" }} onClick={() => (window.location.href = "/plans.html")}>Plans</span>
            <span className="on">My Space</span>
          </div>
          <div className="navbtns">
            <button className="nbtn" onClick={() => setShowSettings(true)}>⚙️ Settings</button>
            <button className="nbtn lo" onClick={logout}>Log out</button>
          </div>
        </div>
      </nav>

      <section className="hero">
        <h1>My <span>Space</span></h1>
        <p>Hi {profile.display_name || "Guest"} 👋 {profile.bio}</p>
        <button onClick={() => setEditing(!editing)}>✏️ Edit Profile</button>
      </section>

      <div className="wrap">
        <div className="stats">
          <div className="stat big"><b>⏱ {fmtMin(totalWatched)}</b><span>Total watch time</span></div>
          <div className="stat"><b>🎬 {history.length}</b><span>Movies watched</span></div>
          <div className="stat"><b>⭐ {watchlist.length}</b><span>In watchlist</span></div>
          <div className="stat"><b>❤️ {likedSet.length}</b><span>Liked</span></div>
        </div>

        <Title a="My" b="Profile" />
        <div className="profiles">
          <div className="pf">
            <div className="circle me">{initial}</div>
            <div className="pname">{profile.display_name}</div>
          </div>
          <div className="pf">
            <div className="circle add">+</div>
            <div className="pname">Add</div>
          </div>
        </div>

        {editing && (
          <div className="editbar">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
            <input value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Bio" />
            <button onClick={saveProfile}>Save</button>
            <button className="ghost" style={{ marginLeft: 10 }} onClick={() => setEditing(false)}>Close</button>
            <p className="msg">{msg}</p>
          </div>
        )}

        <Title a="Continue" b="Watching" />
        {unfinished.length === 0 && <p className="empty">Nothing here yet</p>}
        <div className="rail">
          {unfinished.map((m) =>
            card({
              id: m.history_id,
              title: m.movie_title,
              meta: `${fmtMin(m.total_duration_minutes - m.progress_minutes)} left`,
              extra: `⏱ ${fmtMin(m.progress_minutes)} of ${fmtMin(m.total_duration_minutes)} watched`,
              progress: (m.progress_minutes / m.total_duration_minutes) * 100,
            })
          )}
        </div>

        <Title a="Watch" b="History" />
        {history.length === 0 && <p className="empty">Nothing watched yet</p>}
        <div className="rail">
          {history.map((m) => {
            const full = m.progress_minutes >= m.total_duration_minutes;
            return card({
              id: m.history_id,
              title: m.movie_title,
              meta: (
                <>
                  {full ? <span className="done">✔ Watched</span> : "In progress"}
                  {" • "}{fmtDate(m.watched_at)}
                </>
              ),
              extra: full
                ? `⏱ Full movie • ${fmtMin(m.total_duration_minutes)}`
                : `⏱ ${fmtMin(m.progress_minutes)} of ${fmtMin(m.total_duration_minutes)} watched • ${fmtMin(m.total_duration_minutes - m.progress_minutes)} left`,
              progress: (m.progress_minutes / m.total_duration_minutes) * 100,
              onRemove: () => removeHistory(m.movie_title),
            });
          })}
        </div>

        <Title a="❤️ Liked" b="Movies" />
        {likedSet.length === 0 && <p className="empty">No likes yet. 🤍 click to like</p>}
        <div className="rail">
          {likedSet.map((t) => card({ id: "l" + t, title: t, meta: "You liked this" }))}
        </div>

        <Title a="⭐ My" b="Watchlist" />
        <div className="addrow">
          <input value={newMovie} onChange={(e) => setNewMovie(e.target.value)} placeholder="Movie name" />
          <button onClick={addWatch}>Add</button>
        </div>
        {watchlist.length === 0 && <p className="empty">Your watchlist is empty</p>}
        <div className="rail" style={{ marginTop: 16 }}>
          {watchlist.map((m) =>
            card({
              id: m.watchlist_id,
              title: m.movie_title,
              meta: "Saved to watch later",
              onRemove: () => removeWatch(m.movie_title),
            })
          )}
        </div>

        {TMDB_KEY && (
          <p className="credit">Movie posters: This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
        )}
      </div>

      {showSettings && (
        <div className="overlay" onClick={() => setShowSettings(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="mhead">
              <h3>⚙️ Settings</h3>
              <button className="close" onClick={() => setShowSettings(false)}>✕</button>
            </div>

            <div className="srow">
              <div><b>Edit Profile</b><small>Name, bio maathikkalaam</small></div>
              <button className="ghost" onClick={() => { setShowSettings(false); setEditing(true); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>
            </div>

            <div className="srow">
              <div><b>Clear Watch History</b><small>{history.length} movies delete aagum</small></div>
              {confirmClear === "history"
                ? <button className="danger sure" onClick={clearAllHistory}>Aamaa, delete</button>
                : <button className="danger" onClick={() => setConfirmClear("history")}>Clear</button>}
            </div>

            <div className="srow">
              <div><b>Clear Watchlist</b><small>{watchlist.length} movies delete aagum</small></div>
              {confirmClear === "watchlist"
                ? <button className="danger sure" onClick={clearAllWatchlist}>Aamaa, delete</button>
                : <button className="danger" onClick={() => setConfirmClear("watchlist")}>Clear</button>}
            </div>

            <div className="srow">
              <div><b>Email, Password</b><small>Available once the login module is ready</small></div>
              <span style={{ opacity: .5, fontSize: 12 }}>Coming soon</span>
            </div>

            <div className="srow">
              <div><b>Log out</b><small>Indha account-la irundhu veliya varalaam</small></div>
              <button onClick={logout}>Log out</button>
            </div>
          </div>
        </div>
      )}

      {commentFor && (
        <div className="overlay" onClick={() => setCommentFor(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="mhead">
              <h3>💬 {commentFor}</h3>
              <button className="close" onClick={() => setCommentFor(null)}>✕</button>
            </div>
            {comments.length === 0 && <p className="empty">No comments yet. Be the first to comment!</p>}
            {comments.map((c) => (
              <div className="crow" key={c.comment_id}>
                <div className="cav">{(c.display_name || "?").charAt(0).toUpperCase()}</div>
                <div className="cbody">
                  <div className="cname">{c.display_name}<span className="ctime">{fmtTime(c.created_at)}</span></div>
                  <div className="ctext">{c.comment_text}</div>
                  {c.user_id === USER_ID && (
                    <button className="cdel" onClick={() => deleteComment(c.comment_id)}>Delete</button>
                  )}
                </div>
              </div>
            ))}
            <div className="cform">
              <input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") postComment(); }}
                placeholder="Comment ezhudhunga..."
                maxLength={300}
              />
              <button onClick={postComment}>Post</button>
            </div>
          </div>
        </div>
      )}

      {shareFor && (
        <div className="overlay" onClick={() => setShareFor(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="mhead">
              <h3>↗ Share "{shareFor}"</h3>
              <button className="close" onClick={() => setShareFor(null)}>✕</button>
            </div>
            <input readOnly value={shareLink} onFocus={(e) => e.target.select()} />
            <div className="sbtns">
              <button onClick={copyLink}>📋 Copy link</button>
              <a className="sbtn wa" target="_blank" rel="noreferrer"
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}>WhatsApp</a>
              <a className="sbtn" target="_blank" rel="noreferrer"
                href={`https://t.me/share/url?url=${encodeURIComponent(shareLink)}&text=${encodeURIComponent(shareFor)}`}>Telegram</a>
              <button onClick={moreShare}>More…</button>
            </div>
          </div>
        </div>
      )}
      {trailer && (
        <div className="overlay" onClick={() => setTrailer(null)}>
          <div className="modal" style={{ width: "min(1200px,96vw)", maxHeight: "95vh" }} onClick={(e) => e.stopPropagation()}>
            <div className="mhead">
              <h3>▶ {trailer.title}</h3>
              <button className="close" onClick={() => setTrailer(null)}>✕</button>
            </div>
            {trailer.key === null && <p>Loading...</p>}
            {trailer.key === "" && <p className="empty">Trailer not available for this movie</p>}
            {trailer.key && (
              <iframe
                width="100%"
                style={{ aspectRatio: "16 / 9", border: 0 }}
                src={`https://www.youtube.com/embed/${trailer.key}?autoplay=1&rel=0`}
                title={trailer.title}
                allow="autoplay; encrypted-media; fullscreen"
                allowFullScreen
              />
            )}
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </main>
  );
}
