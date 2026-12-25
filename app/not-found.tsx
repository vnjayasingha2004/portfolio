import { DIVE } from "@/lib/scene/day";
import { Button } from "@/components/Button";

export default function NotFound() {
  return (
    <main id="main" className="lost ink-light" data-ink="light" data-focus={DIVE + 1} data-mode="index">
      <h1 className="display">You&apos;ve gone too deep</h1>
      <p className="lede">There&apos;s no page at this address.</p>
      <div className="actions">
        <Button href="/">Back to the surface</Button>
      </div>
    </main>
  );
}
