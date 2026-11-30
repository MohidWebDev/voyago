import { Link } from "react-router-dom";
import { MapPin, ShieldCheck } from "lucide-react";
import Logo from "./Logo";
import { useAuth } from "../context/AuthContext";
import useSectionNav from "../hooks/useSectionNav";

const CITIES = ["Lahore", "Karachi", "Islamabad", "Rawalpindi"];

function Column({ title, children }) {
  return (
    <div>
      <p className="mb-4 text-xs font-bold uppercase tracking-widest text-brand">
        {title}
      </p>
      <ul className="space-y-2.5 text-sm text-gray-700">{children}</ul>
    </div>
  );
}

const A = ({ to, children }) => (
  <li>
    <Link
      to={to}
      className="inline-block transition hover:translate-x-0.5 hover:text-brand"
    >
      {children}
    </Link>
  </li>
);

export default function SiteFooter() {
  const { user, logout } = useAuth();
  const { goTo } = useSectionNav();
  const isDriver = user?.role === "driver";

  return (
    <footer className="relative mt-12 overflow-hidden bg-gradient-to-b from-white to-lavender/80">
      <div className="pointer-events-none absolute -left-24 top-0 h-64 w-64 transform-gpu rounded-full bg-brand-light/70 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-64 w-64 transform-gpu rounded-full bg-mint/30 blur-3xl" />
      <div className="relative h-[2px] transform-gpu bg-gradient-to-r from-brand via-pink-400 to-mint" />

      <div className="relative mx-auto max-w-7xl px-4 pb-6 pt-12 sm:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
          {/* Brand */}
          <div className="max-w-sm">
            <Logo />
            <p className="mt-4 text-sm text-gray-600">
              Safe, dignified rides in Pakistan, driven by women and booked by
              women.
            </p>
            <p className="mt-4 flex items-start gap-3 rounded-2xl bg-white/70 p-3 text-xs text-gray-600 ring-1 ring-brand/10">
              <ShieldCheck
                size={20}
                className="mt-0.5 shrink-0 text-mint-dark"
              />
              <span>
                <b className="block text-ink">
                  100% Women-Driven &amp; Biometrically Verified
                </b>
                Monitored trips with continuous 24/7 National Emergency Command
                Link
              </span>
            </p>
          </div>

          <Column title="Explore">
            {user ? (
              <>
                <A to={`/${user.role}`}>
                  {isDriver ? "Captain Home" : "Book a Ride"}
                </A>
                <A to="/history">My Rides &amp; Trip History</A>
              </>
            ) : (
              <>
                <li>
                  <Link
                    to="/"
                    onClick={(e) => {
                      e.preventDefault();
                      goTo("journey");
                    }}
                    className="inline-block transition hover:translate-x-0.5 hover:text-brand"
                  >
                    Book a Ride
                  </Link>
                </li>
                <li>
                  <Link
                    to="/"
                    onClick={(e) => {
                      e.preventDefault();
                      goTo("safety");
                    }}
                    className="inline-block transition hover:translate-x-0.5 hover:text-brand"
                  >
                    Safety &amp; Verification
                  </Link>
                </li>
                <A to="/register?role=driver">Become a Captain</A>
              </>
            )}
          </Column>

          <Column title={user ? "Account" : "Join Voyago"}>
            {user ? (
              <>
                <A to="/profile">My Profile</A>
                <li>
                  <button
                    onClick={logout}
                    className="transition hover:translate-x-0.5 hover:text-brand"
                  >
                    Log out
                  </button>
                </li>
              </>
            ) : (
              <>
                <A to="/login">Log in</A>
                <A to="/register">Sign up as a Passenger</A>
                <A to="/register?role=driver">Sign up as a Captain</A>
              </>
            )}
          </Column>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-brand/10 pt-5 text-xs text-gray-600">
          <p>
            © {new Date().getFullYear()} Voyago Technologies Pakistan. Dedicated
            to dignity, freedom, and women empowerment.
          </p>
          <ul className="flex flex-wrap items-center gap-2">
            {CITIES.map((c) => (
              <li
                key={c}
                className="flex items-center gap-1 rounded-full bg-white/80 px-3 py-1 font-medium ring-1 ring-brand/10"
              >
                <MapPin size={11} className="text-brand" /> {c}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
