/** Splits text into words that can move one at a time, while screen readers hear one sentence. */
export function Split({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(" ").map((word, i) => (
          <span key={i} className="wrap">
            <span className="w" style={{ "--i": i } as React.CSSProperties}>
              {word}
            </span>{" "}
          </span>
        ))}
      </span>
    </>
  );
}
