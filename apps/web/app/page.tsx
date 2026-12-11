import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Check,
  FileText,
  Link2,
  ListChecks,
  Plus,
  Settings2,
  Share2,
} from "lucide-react";
import { ForFormsBrand, ForFormsSpider } from "~/components/forforms";
import { CityThreads } from "~/components/night-city";
import { LandingActions } from "~/components/landing-actions";
import { LandingDemo } from "~/components/landing-demo";
import "./landing.css";

const features = [
  {
    id: "build",
    icon: FileText,
    title: "Build without the busywork",
    description:
      "Add the questions you need and shape a clean form, without wrestling with a complicated editor.",
  },
  {
    id: "share",
    icon: Share2,
    title: "Share one simple link",
    description: "Send your form anywhere. Respondents can answer right away, no account required.",
  },
  {
    id: "review",
    icon: ListChecks,
    title: "Keep every answer together",
    description: "Review submissions alongside the questions you asked, all from your workspace.",
  },
];

export default function Home() {
  return (
    <div className="landing">
      <a href="#main" className="landing-skip">
        Skip to content
      </a>

      <header className="landing-header">
        <div className="landing-frame landing-nav">
          <Link href="/" aria-label="ForForms home" className="landing-brand">
            <ForFormsBrand />
          </Link>
          <nav aria-label="Main navigation">
            <a href="#features">Features</a>
            <a href="#build">How it works</a>
            <a href="#share">Live demo</a>
          </nav>
          <LandingActions placement="nav" />
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <section className="landing-hero">
          <div className="landing-frame hero-composition">
            <div className="hero-copy">
              <p className="hero-eyebrow">
                <span aria-hidden="true" /> Forms that make sense
              </p>
              <h1>
                Better questions.
                <br />
                <em>Clearer answers.</em>
              </h1>
              <p className="hero-description">
                Create a form in minutes, share one simple link, and bring every response into
                focus.
              </p>
              <div className="hero-actions">
                <LandingActions />
                <a href="#features" className="watch-link">
                  See how it works <ArrowDown aria-hidden="true" />
                </a>
              </div>
              <ul className="hero-proof" aria-label="ForForms benefits">
                <li>
                  <Check aria-hidden="true" /> Easy to build
                </li>
                <li>
                  <Check aria-hidden="true" /> No sign-in to respond
                </li>
              </ul>
            </div>

            <div className="hero-visual">
              <div className="hero-web" aria-hidden="true">
                <CityThreads />
                <ForFormsSpider className="hero-spider" />
              </div>
              <div
                className="hero-product"
                role="img"
                aria-label="Product preview: build an event feedback form and review its responses"
              >
                <div className="product-topbar">
                  <span className="product-mark" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                  <div className="product-workspace">
                    <span>Workspace</span>
                    <span aria-hidden="true">/</span>
                    <strong>Event feedback</strong>
                  </div>
                  <span className="product-avatar" aria-hidden="true">
                    A
                  </span>
                </div>
                <div className="product-content">
                  <div className="product-sidebar" aria-hidden="true">
                    <span className="product-sidebar-active">
                      <FileText /> Forms
                    </span>
                    <span>
                      <ListChecks /> Responses
                    </span>
                    <span>
                      <Settings2 /> Settings
                    </span>
                  </div>
                  <div className="product-builder">
                    <div className="product-builder-heading">
                      <div>
                        <span className="product-kicker">Your form</span>
                        <h2>Event feedback</h2>
                        <p>Tell us what you thought of the event.</p>
                      </div>
                      <span className="product-live">
                        <span aria-hidden="true" /> Live
                      </span>
                    </div>
                    <div className="product-field">
                      <span>How was your experience?</span>
                      <div className="product-rating" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                      </div>
                    </div>
                    <div className="product-field">
                      <span>What could we improve?</span>
                      <div className="product-input-line" />
                    </div>
                    <div className="product-builder-actions">
                      <span>
                        <Plus aria-hidden="true" /> Add a question
                      </span>
                      <span>
                        <Link2 aria-hidden="true" /> Copy link
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="hero-response-card" aria-hidden="true">
                <div className="response-card-icon">
                  <Check />
                </div>
                <div>
                  <strong>Response received</strong>
                  <span>Your answers are ready to review</span>
                </div>
                <ArrowRight />
              </div>
            </div>
          </div>
          <div className="landing-frame hero-bottom-line">
            <span>One simple workflow</span>
            <span>
              Build <i /> Share <i /> Review
            </span>
          </div>
        </section>

        <section className="landing-features" id="features" aria-labelledby="features-title">
          <div className="landing-frame">
            <div className="section-heading">
              <p className="section-eyebrow">From question to insight</p>
              <h2 id="features-title">
                Everything you need.
                <br />
                <em>Nothing you don’t.</em>
              </h2>
              <p>A focused toolkit to create forms and make sense of the answers.</p>
            </div>
            <div className="feature-grid">
              {features.map(({ id, icon: Icon, title, description }, index) => (
                <a className="feature-card" href={`#${id}`} key={id}>
                  <span className="feature-number">0{index + 1}</span>
                  <span className="feature-icon">
                    <Icon aria-hidden="true" />
                  </span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                  <span className="feature-link">
                    Explore <ArrowRight aria-hidden="true" />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-demo-heading" aria-label="Interactive product demo">
          <div className="landing-frame">
            <p className="section-eyebrow">Take it for a spin</p>
            <h2>
              Make a form. <em>See it work.</em>
            </h2>
            <p>Try the builder, fill out the preview, and see a response appear.</p>
          </div>
        </section>
        <LandingDemo />

        <section className="landing-end">
          <CityThreads />
          <div className="landing-frame end-composition">
            <p className="section-eyebrow">Ready when you are</p>
            <h2>
              Start with a question.
              <br />
              <em>See where it leads.</em>
            </h2>
            <p>Create your first form and share it with the people who matter.</p>
            <LandingActions />
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-frame">
          <div className="footer-main">
            <div className="footer-brand">
              <Link href="/" aria-label="ForForms home">
                <ForFormsBrand />
              </Link>
              <p>Thoughtful forms. Useful answers. Less busywork.</p>
            </div>
            <nav className="footer-group" aria-label="Product">
              <h2>Product</h2>
              <a href="#features">Features</a>
              <a href="#build">Build a form</a>
              <a href="#share">Share a form</a>
              <a href="#review">Review responses</a>
            </nav>
            <nav className="footer-group" aria-label="Get started">
              <h2>Get started</h2>
              <Link href="/signup">Create an account</Link>
              <Link href="/login">Sign in</Link>
              <Link href="/dashboard/forms">Open workspace</Link>
            </nav>
            <div className="footer-cta">
              <span>Have a question worth asking?</span>
              <LandingActions />
            </div>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} ForForms</span>
            <span>Made for better questions</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
