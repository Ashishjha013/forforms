import Image from "next/image";
import { ForFormsSpider } from "~/components/forforms";
import { DepthScene } from "~/components/depth-scene";

export function AlloyEmblem() {
  return (
    <div className="alloy-mount" aria-hidden="true">
      <div className="alloy-dial" />
      <div className="alloy-spider" />
    </div>
  );
}

export function CityThreads() {
  return (
    <svg className="city-threads" aria-hidden="true" viewBox="0 0 400 200" fill="none">
      <g stroke="currentColor" strokeWidth=".85">
        <path pathLength="1" d="M-8 -4 34 195M-8 -4 145 168M-8 -4 290 119M-8 -4 400 43" />
        <path
          pathLength="1"
          d="M0 35Q11 25 23 31Q31 17 51 21Q58 10 74 5M9 76Q29 56 53 65Q72 42 111 45Q124 24 155 15M19 123Q49 94 90 106Q118 72 183 75Q202 42 253 26M32 184Q81 144 134 156Q173 107 270 111Q297 66 374 40"
        />
      </g>
      <path
        className="silk-glint"
        pathLength="1"
        d="M-8 -4 290 119Q323 73 389 42"
        fill="none"
        stroke="#dbefff"
        strokeWidth="1.6"
      />
    </svg>
  );
}

export function CityCover() {
  return (
    <figure className="city-cover">
      <picture className="city-camera" aria-hidden="true">
        <Image
          src="/forforms-rooftop.webp"
          width={1040}
          height={1300}
          unoptimized
          alt=""
          loading="eager"
          fetchPriority="high"
          className="city-art"
        />
      </picture>
      <CityThreads />
      <figcaption>
        <p className="cover-title">
          Make the
          <br />
          <em>connection.</em>
        </p>
        <p className="cover-description">
          Build a form. Share a link.
          <br />
          See what comes back.
        </p>
      </figcaption>
      <ForFormsSpider className="top-12 left-10" />
    </figure>
  );
}

export function CityMasthead({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <DepthScene as="header" className="city-masthead">
      <div className="masthead-backdrop" aria-hidden="true" />
      <CityThreads />
      <AlloyEmblem />
      <div className="city-heading">
        <h1>{title}</h1>
        {children}
      </div>
    </DepthScene>
  );
}
