import type { Machine } from "@/components/site/machine-reel";

/**
 * Machines shown on the homepage, filmed in our own workshop. Only add machines we own
 * and use. Footage lives in public/machines/<file>.mp4 with a <file>.jpg still.
 */
export const MACHINES: Machine[] = [
  {
    file: "offset-press",
    name: "Offset printing",
    text: "Sheets are fed from the pile, inked through the rollers and printed one colour at a time on our single-colour offset press.",
  },
  {
    file: "die-cutter",
    name: "Die-cutting and creasing",
    text: "Printed sheets are cut to shape and creased on a cutting die, ready to fold into cartons, boxes and labels.",
  },
];
