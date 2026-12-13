"use client";

import { LandingPageInput } from "@/components/LandingPageInput";
import { PageLayout } from "@/components/PageLayout";
import type { ModelId } from "@/types/generation";
import type { NextPage } from "next";
import { useRouter } from "next/navigation";
import { useState } from "react";

const Home: NextPage = () => {
  const router = useRouter();
  const [isNavigating, setIsNavigating] = useState(false);

  const handleNavigate = (
    prompt: string,
    model: ModelId,
    attachedImages?: string[],
    durationSec: number = 5,
  ) => {
    setIsNavigating(true);
    try {
      if (attachedImages && attachedImages.length > 0) {
        if (typeof window !== "undefined") {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (window as any).__VIDCODY_UPLOADED_IMAGES__ = attachedImages;
        }
        sessionStorage.setItem(
          "initialAttachedImages",
          JSON.stringify(attachedImages),
        );
        sessionStorage.setItem(
          "vidcodyUploadedImages",
          JSON.stringify(attachedImages),
        );
      } else {
        sessionStorage.removeItem("initialAttachedImages");
        sessionStorage.removeItem("vidcodyUploadedImages");
      }
    } catch (err) {
      console.warn("Storage quota warning, using in-memory fallback:", err);
    }
    const params = new URLSearchParams({ prompt, model, duration: String(durationSec) });
    router.push(`/generate?${params.toString()}`);
  };

  return (
    <PageLayout>
      <LandingPageInput
        onNavigate={handleNavigate}
        isNavigating={isNavigating}
        showCodeExamplesLink
      />
    </PageLayout>
  );
};

export default Home;
