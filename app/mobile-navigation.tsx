import Link from "next/link";

const destinations = [
  { href: "/", label: "Ana sayfa" },
  { href: "/hesaplama-araclari", label: "Araçlar" },
  { href: "/karar-defteri", label: "Karar Defteri" },
] as const;

export default function MobileNavigation({ current }: {
  current?: (typeof destinations)[number]["href"];
}) {
  return (
    <nav className="mobile-navigation" aria-label="Mobil ana menü">
      {destinations.map(({ href, label }) => (
        <Link key={href} href={href} aria-current={href === current ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
