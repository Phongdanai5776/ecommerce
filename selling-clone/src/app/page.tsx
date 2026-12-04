import { AppBand } from "@/components/app-band";
import { Commission } from "@/components/commission";
import { Footer } from "@/components/footer";
import { Hero } from "@/components/hero";
import { Pain } from "@/components/pain";
import { Platform } from "@/components/platform";
import { ProfileStory } from "@/components/profile-story";
import { TopChrome } from "@/components/top-chrome";

export default function SellingPage() {
  return (
    <>
      <TopChrome />
      <main>
        <Hero />
        <ProfileStory />
        <Pain />
        <Commission />
        <Platform />
        <AppBand />
      </main>
      <Footer />
    </>
  );
}
