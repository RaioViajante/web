import { NavGroup, type NavGroupProps } from "@raioviajante/design/shell";

const visitor: NavGroupProps["items"] = [
  { label: "home", href: "/" },
  { label: "privacy", href: "/privacy" },
];

const owner: NavGroupProps["items"] = [
  { label: "new text" },
  { label: "library" },
  { label: "notes" },
  { label: "history" },
  { label: "settings" },
  { label: "privacy", href: "/privacy" },
];

export function ListenNav({
  signedIn = false,
  current,
}: {
  signedIn?: boolean;
  current?: string;
}) {
  return (
    <aside className="rv-sidebar">
      <NavGroup
        label="Pages"
        items={signedIn ? owner : visitor}
        current={current}
        nav="pages"
      />
    </aside>
  );
}
