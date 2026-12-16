import Header from "@/components/Header";
import { supabase } from "@/lib/supabase";
import Link from "next/link";

export const dynamic = "force-dynamic";

type Tour = {
  id: string;
  title: string;
  destination: string;
  description: string | null;
  price: number;
  duration: string | null;
  image_url: string | null;
};

type Story = {
  id: string;
  content: string | null;
  media_url: string | null;
  media_type: string | null;
  created_at: string;
};

export default async function Home() {
  let tours: Tour[] = [];
  let stories: Story[] = [];

  const { data: tourData, error: tourError } = await supabase
    .from("tour_packages")
    .select("id,title,destination,description,price,duration,image_url")
    .eq("published", true)
    .order("created_at", { ascending: false })
    .limit(6);

  if (tourError) console.error("Homepage tours error:", tourError.message);
  tours = tourData ?? [];

  const { data: storyData, error: storyError } = await supabase
    .from("posts")
    .select("id,content,media_url,media_type,created_at")
    .order("created_at", { ascending: false })
    .limit(6);

  if (storyError) console.error("Homepage stories error:", storyError.message);
  stories = storyData ?? [];

  return (
    <>
      <Header />
      <main className="container">
        <section className="hero">
          <div className="hero-inner">
            <div className="eyebrow">Kenya • Africa • Beyond</div>
            <h1>Discover.<br />Explore.<br /><span style={{ color: "#e3bd6c" }}>Experience.</span></h1>
            <p>Find extraordinary places, meet inspiring people and create stories worth sharing. Your next adventure begins here.</p>
            <a className="btn" href="#tours">Explore our tours</a>
          </div>
        </section>

        <section className="section" id="tours">
          <div className="eyebrow" style={{ color: "#98702b" }}>Curated adventures</div>
          <h2>Find your next expedition</h2>
          <p className="muted">Explore handpicked journeys across Kenya. More experiences are added by our team regularly.</p>
          {tours.length ? (
            <div className="cards">
              {tours.map((tour) => (
                <article className="card" key={tour.id}>
                  {tour.image_url && <img src={tour.image_url} alt={tour.title} />}
                  <div className="card-body">
                    <div className="eyebrow" style={{ color: "#98702b" }}>{tour.destination}</div>
                    <h3>{tour.title}</h3>
                    <p className="muted">{tour.description}</p>
                    <p className="price">KES {Number(tour.price).toLocaleString()}</p>
                    <p className="muted">{tour.duration}</p>
                    <Link className="btn btn-dark" href={`/book/${tour.id}`}>Book this tour</Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="card card-body" style={{ marginTop: 24 }}>
              <h3>Our expeditions are being prepared.</h3>
              <p className="muted">Tour packages published by the administrator will appear here.</p>
            </div>
          )}
        </section>

        <section className="section" id="stories">
          <div className="eyebrow" style={{ color: "#98702b" }}>From our travellers</div>
          <h2>Stories from the journey</h2>
          <p className="muted">Real moments and experiences shared by the Ultimate Expedition community.</p>
          {stories.length ? (
            <div className="cards">
              {stories.map((story) => (
                <article className="card" key={story.id}>
                  {story.media_url && story.media_type === "video" && (
                    <video src={story.media_url} controls playsInline style={{ width: "100%", maxHeight: 320, objectFit: "contain", background: "#111" }} />
                  )}
                  {story.media_url && story.media_type !== "video" && (
                    <img src={story.media_url} alt="Traveller shared experience" style={{ width: "100%", maxHeight: 320, objectFit: "contain", objectPosition: "center", background: "#111" }} />
                  )}
                  <div className="card-body">
                    {story.content && <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}>{story.content}</p>}
                    <p className="muted" style={{ fontSize: 12 }}>{new Date(story.created_at).toLocaleDateString()}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="card card-body" style={{ marginTop: 24 }}>
              <p className="muted">Traveller stories will appear here when the community shares them.</p>
            </div>
          )}
          <div style={{ marginTop: 24 }}>
            <Link className="btn btn-dark" href="/community">View all stories and share yours</Link>
          </div>
        </section>

        <section className="section" id="about">
          <div className="eyebrow" style={{ color: "#98702b" }}>Travel with meaning</div>
          <h2>More than a destination</h2>
          <p className="muted" style={{ maxWidth: 760 }}>Ultimate Expedition brings travellers closer to the landscapes, cultures and communities that make every journey unforgettable. Discover a place, experience its stories and share your own.</p>
          <Link className="btn btn-dark" href="/community">Explore traveller stories</Link>
        </section>
      </main>

      <footer className="footer">
        <div className="container">
          <strong>ULTIMATE EXPEDITION</strong>
          <p>Discover. Explore. Experience.</p>
          <small>© {new Date().getFullYear()} Ultimate Expedition. All rights reserved.</small>
        </div>
      </footer>
    </>
  );
}
