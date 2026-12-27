"use client";

import { useEffect } from "react";
import Image from "next/image";
import clumsy from "@/art/clumsy.svg";
import greenBook from "@/art/green-book.svg";
import greenDog from "@/art/green-dog.svg";
import greenHeart from "@/art/green-heart.svg";
import greenHello from "@/art/green-hello.svg";
import greenWait from "@/art/green-wait.svg";
import laying from "@/art/laying.svg";
import loving from "@/art/loving.svg";
import plant from "@/art/plant.svg";
import readingSide from "@/art/reading-side.svg";
import sittingReading from "@/art/sitting-reading.svg";
import sitting from "@/art/sitting.svg";
import strolling from "@/art/strolling.svg";

const doodles = {
  clumsy,
  "green-book": greenBook,
  "green-dog": greenDog,
  "green-heart": greenHeart,
  "green-hello": greenHello,
  "green-wait": greenWait,
  laying,
  loving,
  plant,
  "reading-side": readingSide,
  "sitting-reading": sittingReading,
  sitting,
  strolling,
};
export type DoodleName = keyof typeof doodles;

/** A hand-drawn picture from Open Doodles by Pablo Stanley (CC0). In our ink and green. The green- files are filled with the page colour, so they read on dark green. */
export function Doodle({ name, className = "mx-auto h-42 w-64 max-w-full object-contain" }: { name: DoodleName; className?: string }) {
  return <Image src={doodles[name]} alt="" unoptimized loading="eager" className={`no-print ${className}`} />;
}

/** Fetches these pictures early, because sending, saving, deleting and errors can all happen offline. */
export function OfflineDoodles() {
  useEffect(() => (["strolling", "plant", "clumsy", "green-wait", "green-heart"] as const).forEach((name) => void (new window.Image().src = doodles[name].src)), []);
  return null;
}
