// A link that opens in a new tab, except mailto: links (those open the mail app).
export default function ExternalLink({ href, className = "button", children }) {
  const isMail = href.startsWith("mailto:");
  return (
    <a
      className={className}
      href={href}
      {...(isMail ? {} : { target: "_blank", rel: "noopener noreferrer" })}
    >
      {children}
    </a>
  );
}
