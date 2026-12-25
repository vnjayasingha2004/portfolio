import Link from "next/link";

type Props = { href: string; children: React.ReactNode; quiet?: boolean; download?: string; small?: boolean; label?: string };

/** Fills from below like a rising tide. */
export function Button({ href, children, quiet, download, small, label }: Props) {
  const className = `btn${quiet ? " btn-quiet" : ""}${small ? " btn-small" : ""}`;
  const inner = <span>{children}</span>;
  if (download || /^(https?:|mailto:|#)/.test(href)) {
    const away = href.startsWith("http");
    return (
      <a className={className} href={href} download={download} aria-label={label} {...(away && { target: "_blank", rel: "noreferrer" })}>
        {inner}
      </a>
    );
  }
  return (
    <Link className={className} href={href} aria-label={label}>
      {inner}
    </Link>
  );
}
