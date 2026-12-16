import Header from "@/components/Header";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
type Tour={id:string;title:string;destination:string;description:string|null;price:number;duration:string|null;image_url:string|null};
export default async function Home(){
 let tours:Tour[]=[];
 try{const {data}=await supabase.from("tour_packages").select("id,title,destination,description,price,duration,image_url").eq("published",true).order("created_at",{ascending:false}).limit(6);tours=data??[]}catch{}
 return <><Header/><main className="container">
 <section className="hero"><div className="hero-inner"><div className="eyebrow">Kenya • Africa • Beyond</div><h1>Discover.<br/>Explore.<br/><span style={{color:"#e3bd6c"}}>Experience.</span></h1><p>Find extraordinary places, meet inspiring people and create stories worth sharing. Your next adventure begins here.</p><a className="btn" href="#tours">Explore our tours</a></div></section>
 <section className="section" id="tours"><div className="eyebrow" style={{color:"#98702b"}}>Curated adventures</div><h2>Find your next expedition</h2><p className="muted">Explore handpicked journeys across Kenya. More experiences are added by our team regularly.</p>
 {tours.length?<div className="cards">{tours.map(t=><article className="card" key={t.id}>{t.image_url&&<img src={t.image_url} alt={t.title}/>}<div className="card-body"><div className="eyebrow" style={{color:"#98702b"}}>{t.destination}</div><h3>{t.title}</h3><p className="muted">{t.description}</p><p className="price">KES {Number(t.price).toLocaleString()}</p><p className="muted">{t.duration}</p><Link className="btn btn-dark" href={`/book/${t.id}`}>Book this tour</Link></div></article>)}</div>:<div className="card card-body" style={{marginTop:24}}><h3>Our expeditions are being prepared.</h3><p className="muted">Tour packages published by the administrator will appear here.</p></div>}</section>
 <section className="section" id="about"><div className="eyebrow" style={{color:"#98702b"}}>Travel with meaning</div><h2>More than a destination</h2><p className="muted" style={{maxWidth:760}}>Ultimate Expedition brings travellers closer to the landscapes, cultures and communities that make every journey unforgettable. Discover a place, experience its stories and share your own.</p><Link className="btn btn-dark" href="/community">Explore traveller stories</Link></section></main>
 <footer className="footer"><div className="container"><strong>ULTIMATE EXPEDITION</strong><p>Discover. Explore. Experience.</p><small>© {new Date().getFullYear()} Ultimate Expedition. All rights reserved.</small></div></footer></>;
}
