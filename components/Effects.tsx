"use client";
import dynamic from "next/dynamic";
import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
const Player = dynamic(() => import("lottie-react").then((m) => m.Lottie), {
  ssr: false,
});
export function SymbolArt({ success = false }: { success?: boolean }) {
  const reduced = useReducedMotion();
  return reduced ? null : (
    <div style={{ width: success ? 32 : 74 }} aria-hidden>
      <Player
        src={success ? "/check.json" : "/search.json"}
        autoplay
        loop={false}
      />
    </div>
  );
}
export async function celebrate() {
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    (await import("canvas-confetti")).default({
      particleCount: 65,
      spread: 68,
      disableForReducedMotion: true,
      colors: ["#784af2", "#ffb670", "#58e9ba"],
    });
}
export function Counter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null),
    reduced = useReducedMotion();
  useEffect(() => {
    if (!reduced) {
      const ctl = animate(0, value, {
        duration: 0.5,
        onUpdate: (n) => {
          if (ref.current) ref.current.textContent = String(Math.round(n));
        },
      });
      return () => ctl.stop();
    }
  }, [value, reduced]);
  return (
    <span ref={ref} className="count">
      {value}
    </span>
  );
}
export function Story() {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced !== false || matchMedia("(max-width: 760px)").matches) return;
    let alive = true,
      dispose = () => {};
    Promise.all([
      import("gsap"),
      import("gsap/ScrollTrigger"),
      import("lenis"),
    ]).then(([{ gsap }, { ScrollTrigger }, { default: Lenis }]) => {
      if (!alive) return;
      gsap.registerPlugin(ScrollTrigger);
      const lenis = new Lenis({ anchors: true, allowNestedScroll: true });
      const frame = (t: number) => lenis.raf(t * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(frame);
      const ctx = gsap.context(() => {
        gsap.timeline().from(".pitch > *", {
          y: 12,
          opacity: 0.65,
          duration: 0.45,
          stagger: 0.06,
        });
        gsap.to(".hero img", {
          yPercent: 6,
          scale: 1.13,
          scrollTrigger: {
            trigger: ".hero",
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
        gsap.from(".reading", {
          scaleX: 0,
          ease: "none",
          scrollTrigger: { start: 0, end: "max", scrub: true },
        });
        if (innerWidth > 980)
          gsap.from("#how article", {
            y: 32,
            opacity: 0.45,
            stagger: 0.3,
            scrollTrigger: {
              trigger: "#how",
              start: "top 30%",
              end: "+=300",
              pin: true,
              scrub: true,
            },
          });
      });
      dispose = () => {
        ctx.revert();
        gsap.ticker.remove(frame);
        lenis.destroy();
      };
    });
    return () => {
      alive = false;
      dispose();
    };
  }, [reduced]);
  return <div className="reading" />;
}
