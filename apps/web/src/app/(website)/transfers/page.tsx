import { permanentRedirect } from "next/navigation";

/** W-2 (owner 2026-12-09): the transfers list is the trips section of the Koh Lipe page now. */
export default function TransfersRedirect() {
  permanentRedirect("/islands/lipe#trips");
}
