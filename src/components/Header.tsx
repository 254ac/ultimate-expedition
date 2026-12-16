import Link from "next/link";

export default function Header() {
  return (
    <header className="container nav">
      <Link className="brand" href="/">ULTIMATE <span style={{ color: "#c79b43" }}>EXPEDITION</span></Link>
      <nav className="navlinks" aria-label="Main navigation">
        <Link href="/#tours">Tours</Link>
        <Link href="/#about">About</Link>
        <Link href="/community">Community</Link>
      </nav>
      <div className="account-links">
        <Link className="btn btn-outline" href="/login">Log in</Link>
        <Link className="btn" href="/register">Create account</Link>
        <Link className="admin-link" href="/admin">Admin</Link>
      </div>
    </header>
  );
}
