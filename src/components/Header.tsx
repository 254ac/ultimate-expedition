import Link from "next/link";
export default function Header() {
 return <header className="container nav">
  <Link className="brand" href="/">ULTIMATE <span style={{color:"#c79b43"}}>EXPEDITION</span></Link>
  <nav className="navlinks"><Link href="/#tours">Tours</Link><Link href="/#about">About</Link><Link href="/community">Community</Link><Link href="/login">Sign in</Link></nav>
  <Link className="btn" href="/#tours">Explore tours</Link>
 </header>;
}
