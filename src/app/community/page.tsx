"use client";
import Header from "@/components/Header";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Post = { id: string; user_id: string; content: string | null; media_url: string | null; media_type: string | null; created_at: string };

export default function Community() {
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function loadPosts() {
    const { data, error } = await supabase.from("posts").select("id,user_id,content,media_url,media_type,created_at").order("created_at", { ascending: false });
    if (error) setMessage("Could not load posts: " + error.message);
    else setPosts((data ?? []) as Post[]);
  }

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: { user: current } } = await supabase.auth.getUser();
      if (active) setUser(current ? { id: current.id, email: current.email } : null);
      await loadPosts();
    })();
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ? { id: session.user.id, email: session.user.email } : null));
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  function chooseFile(e: ChangeEvent<HTMLInputElement>) { setFile(e.target.files?.[0] ?? null); }

  async function publish(e: FormEvent) {
    e.preventDefault();
    if (!user) { setMessage("Please log in before publishing."); return; }
    if (!content.trim() && !file) { setMessage("Write something or choose a photo/video first."); return; }
    setBusy(true); setMessage("");
    let mediaUrl: string | null = null;
    let mediaType: string | null = null;
    if (file) {
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const path = user.id + "/" + Date.now() + "-" + safe;
      const { error: uploadError } = await supabase.storage.from("ultimate-expedition-media").upload(path, file, { upsert: false, contentType: file.type });
      if (uploadError) { setMessage("Upload failed: " + uploadError.message); setBusy(false); return; }
      mediaUrl = supabase.storage.from("ultimate-expedition-media").getPublicUrl(path).data.publicUrl;
      mediaType = file.type.startsWith("video/") ? "video" : "image";
    }
    const { error } = await supabase.from("posts").insert({ user_id: user.id, content: content.trim() || null, media_url: mediaUrl, media_type: mediaType });
    if (error) { setMessage("Post could not be published: " + error.message); setBusy(false); return; }
    setContent(""); setFile(null);
    const picker = document.getElementById("community-media") as HTMLInputElement | null;
    if (picker) picker.value = "";
    setMessage("Your experience has been published.");
    await loadPosts(); setBusy(false);
  }

  return (
    <>
      <Header />
      <main className="container section community-page">
        <div className="eyebrow" style={{ color: "#98702b" }}>Traveller community</div>
        <h1>Stories from the journey</h1>
        <p className="muted">Share your discoveries, photographs, videos and travel memories with fellow explorers.</p>

        <section className="card card-body community-composer">
          <h2>Share your experience</h2>
          {user ? (
            <>
              <p className="muted">Posting as {user.email}</p>
              <form className="form" style={{ maxWidth: "100%" }} onSubmit={publish}>
                <textarea className="field" rows={5} placeholder="Where did you go? What made the experience special?" value={content} onChange={e => setContent(e.target.value)} />
                <label htmlFor="community-media"><strong>Add a photo or video (optional)</strong></label>
                <input id="community-media" className="field" type="file" accept="image/*,video/*" onChange={chooseFile} />
                {file && <p className="muted">Selected: {file.name}</p>}
                <button className="btn btn-dark" disabled={busy}>{busy ? "Publishing..." : "Publish experience"}</button>
              </form>
            </>
          ) : <p className="muted">Please <a href="/login" style={{ textDecoration: "underline" }}>log in</a> to share your travel experience.</p>}
          {message && <p role="status" aria-live="polite">{message}</p>}
        </section>

        <section className="community-feed">
          <h2>Traveller experiences</h2>
          {posts.length === 0 ? <p className="muted">No experiences have been shared yet. Be the first to post!</p> : (
            <div className="community-posts">
              {posts.map(post => (
                <article className="community-post" key={post.id}>
                  <div className="community-post-meta">Traveller · {new Date(post.created_at).toLocaleString()}</div>
                  {post.content && <p className="community-post-text">{post.content}</p>}
                  {post.media_url && post.media_type === "video" && <video className="community-post-media" src={post.media_url} controls playsInline />}
                  {post.media_url && post.media_type !== "video" && <img className="community-post-media" src={post.media_url} alt="Photo shared by a traveller" />}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
