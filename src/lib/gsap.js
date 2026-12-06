import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

export const ease = { out: "expo.out", inOut: "power3.inOut", in: "power2.in" };
export const dur = { feedback: 0.12, state: 0.24, layout: 0.45, focal: 0.8 };

export { gsap, useGSAP };
