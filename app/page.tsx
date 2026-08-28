"use client";

/**
 * app/page.tsx  (Next.js App Router ana sayfa)
 *
 * TEK İŞİ: RaceScreen'i, gerçek startRace implementasyonuyla birbirine
 * bağlamak. Burada iş mantığı YOK — sadece "kompozisyon kökü".
 * userId gerçek projede auth sisteminden gelecek; MVP'de sabit.
 */

import { RaceScreen } from "../ui/screens/RaceScreen";
import { makeStartRace } from "../ui/lib/startRace";

const CURRENT_USER_ID = "demo-user"; // TODO: auth eklenince buradan gelecek

export default function HomePage() {
  const startRace = makeStartRace(CURRENT_USER_ID);
  return (
    <main style={{ padding: "32px 24px", maxWidth: 1100, margin: "0 auto" }}>
      <RaceScreen onStartRace={startRace} />
    </main>
  );
}
