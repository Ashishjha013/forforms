"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowDown,
  AtSign,
  Check,
  CircleDot,
  FileText,
  Link2,
  ListChecks,
  Plus,
} from "lucide-react";
import { MagneticButton } from "~/components/magnetic-button";
import { Input } from "~/components/ui/input";

const optionalFields = [
  { id: "email", label: "Email address", type: "Email", icon: AtSign },
  { id: "guest", label: "Bringing a guest?", type: "Yes / No", icon: CircleDot },
] as const;
type FieldId = (typeof optionalFields)[number]["id"];

function DemoPanel({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof FileText;
  children: ReactNode;
}) {
  return (
    <div className="demo-panel">
      <div className="demo-panel-title">
        <Icon aria-hidden="true" /> {title}
      </div>
      <div className="demo-panel-body">{children}</div>
    </div>
  );
}

export function LandingDemo() {
  const [title, setTitle] = useState("Rooftop screening");
  const [fields, setFields] = useState<FieldId[]>([]);
  const [answers, setAnswers] = useState<{ label: string; value: string }[]>([]);
  const visibleFields = optionalFields.filter(({ id }) => fields.includes(id));

  function toggle(id: FieldId) {
    setFields((current) =>
      current.includes(id) ? current.filter((field) => field !== id) : [...current, id],
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    if (!name) {
      const input = event.currentTarget.elements.namedItem("name");
      if (input instanceof HTMLInputElement) {
        input.setCustomValidity("Enter a name for the demo.");
        input.reportValidity();
      }
      return;
    }
    setAnswers([
      { label: "Your name", value: name },
      ...visibleFields.flatMap(({ id, label }) => {
        const value = data.get(id);
        return typeof value === "string" && value ? [{ label, value }] : [];
      }),
    ]);
  }

  return (
    <div className="landing-story">
      <section id="build" className="story-scene story-build" aria-labelledby="build-title">
        <div className="landing-frame story-inner">
          <div className="story-copy">
            <span className="scene-label">
              <span /> Build
            </span>
            <h2 id="build-title">
              Ask the right <em>questions.</em>
            </h2>
            <p>Edit the title or add a field to see the changes in the public preview.</p>
            <a href="#share" className="story-next">
              Open the preview <ArrowDown aria-hidden="true" />
            </a>
          </div>
          <DemoPanel title="Demo builder" icon={FileText}>
            <label className="demo-title-label" htmlFor="demo-title">
              Form title
            </label>
            <Input
              id="demo-title"
              value={title}
              maxLength={55}
              onChange={(event) => setTitle(event.target.value)}
            />
            <ul className="demo-fields" aria-label="Form fields">
              <li>
                <span>Your name</span>
                <small>Text</small>
              </li>
              {visibleFields.map(({ id, label, type }) => (
                <li key={id}>
                  <span>{label}</span>
                  <small>{type}</small>
                </li>
              ))}
            </ul>
            <div className="demo-tools" aria-label="Optional fields" role="group">
              {optionalFields.map(({ id, type, icon: Icon }) => {
                const selected = fields.includes(id);
                return (
                  <button key={id} type="button" aria-pressed={selected} onClick={() => toggle(id)}>
                    <Icon aria-hidden="true" /> {type}{" "}
                    {selected ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </DemoPanel>
        </div>
      </section>

      <section id="share" className="story-scene story-share" aria-labelledby="share-title">
        <div className="landing-frame story-inner">
          <div className="story-copy">
            <span className="scene-label">
              <span /> Share
            </span>
            <h2 id="share-title">
              Send a <em>link.</em>
            </h2>
            <p>
              Anyone with a public form link can respond without signing in. Try the respondent view
              with sample answers. This demo stays in your browser.
            </p>
          </div>
          <DemoPanel title="Public form preview" icon={Link2}>
            <h3>{title.trim() || "Untitled form"}</h3>
            <form className="demo-form" onSubmit={submit}>
              <label htmlFor="demo-name">Your name</label>
              <Input
                id="demo-name"
                name="name"
                placeholder="Alex"
                required
                maxLength={55}
                autoComplete="off"
                onInput={(event) => event.currentTarget.setCustomValidity("")}
              />
              {fields.includes("email") && (
                <>
                  <label htmlFor="demo-email">Email address</label>
                  <Input
                    id="demo-email"
                    name="email"
                    type="email"
                    placeholder="alex@example.com"
                    autoComplete="off"
                    maxLength={255}
                  />
                </>
              )}
              {fields.includes("guest") && (
                <fieldset>
                  <legend>Bringing a guest?</legend>
                  <label>
                    <input type="radio" name="guest" value="Yes" /> Yes
                  </label>
                  <label>
                    <input type="radio" name="guest" value="No" /> No
                  </label>
                </fieldset>
              )}
              <MagneticButton type="submit" className="landing-cta">
                Submit sample
              </MagneticButton>
            </form>
            <div className="demo-feedback" role="status">
              {answers.length > 0 && "Sample response received."}
            </div>
            {answers.length > 0 && (
              <a href="#review" className="story-next">
                View sample response <ArrowDown aria-hidden="true" />
              </a>
            )}
          </DemoPanel>
        </div>
      </section>

      <section id="review" className="story-scene story-review" aria-labelledby="review-title">
        <div className="landing-frame story-inner">
          <div className="story-copy">
            <span className="scene-label">
              <span /> Review
            </span>
            <h2 id="review-title">
              Read what <em>comes back.</em>
            </h2>
            <p>
              Open Responses in your workspace to review submissions alongside the questions you
              asked.
            </p>
          </div>
          <DemoPanel title="Demo responses" icon={ListChecks}>
            {answers.length > 0 ? (
              <>
                <h3>Latest sample response</h3>
                <dl className="demo-answers">
                  {answers.map(({ label, value }) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : (
              <>
                <h3>No sample responses yet</h3>
                <p className="demo-empty">Submit the preview to see the answers here.</p>
                <a href="#share" className="story-next">
                  Go to the preview
                </a>
              </>
            )}
          </DemoPanel>
        </div>
      </section>
    </div>
  );
}
