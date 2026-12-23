import type { SiteSettings } from "../types/settings.types";
import { Field, PixelPhoto, Run, Scramble } from "./parts";

export default function IdCard({ settings, run }: { settings: SiteSettings; run: (line: string) => void }) {
  const { ownerName, siteName, hero, about } = settings;
  const job = about.experiences[0];
  // Bar widths come from the name, so the code is "theirs" and never changes between renders
  const bars = [...`${ownerName}${siteName}`].map((c) => (c.charCodeAt(0) % 4) + 1);

  return (
    <div className="tm-id">
      <div className="tm-id-head">
        <span>{siteName}</span>
        <span>identity card</span>
      </div>
      <div className="tm-id-body">
        {hero.imageUrl && (
          <div className="tm-id-photo">
            <PixelPhoto src={hero.imageUrl} alt={`Portrait of ${ownerName}`} />
            <span className="tm-scan" aria-hidden="true" />
          </div>
        )}
        <div>
          <div className="tm-id-name">
            <Scramble text={ownerName} />
          </div>
          <div className="tm-accent">{hero.tagline}</div>
          <p>{hero.bio}</p>
          {job && (
            <Field label="now">
              {job.role} @ {job.company}
            </Field>
          )}
          {about.techFocus && <Field label="stack">{about.techFocus}</Field>}
          <div className="tm-id-next">
            next: <Run cmd="projects" run={run} /> · <Run cmd="experience" run={run} /> ·{" "}
            <Run cmd="contact" run={run} />
          </div>
        </div>
      </div>
      <div className="tm-id-foot" aria-hidden="true">
        <span className="tm-barcode">
          {[...bars, ...bars].map((w, i) => (
            <i key={i} style={{ width: w }} />
          ))}
        </span>
        <span className="tm-stamp">verified human</span>
      </div>
    </div>
  );
}
