// Whether the signed-in person still has the welcome setup ahead of them. One answer per account, asked once.
import { useEffect, useSyncExternalStore } from "react";

import { getProfile } from "./api.gen";

export type OnboardingState = "loading" | "needed" | "done";

let knownFor: string | null = null;
let state: OnboardingState = "loading";
const listeners = new Set<() => void>();

function set(next: OnboardingState) {
  state = next;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const read = () => state;

/** Call once the setup is finished or skipped, so the tabs open without asking the server again. */
export function markOnboarded() {
  set("done");
}

export function useOnboarding(userId: string | undefined): OnboardingState {
  const current = useSyncExternalStore(subscribe, read, read);
  useEffect(() => {
    // No id means the session is still loading or the person signed out: keep the last answer for when they return.
    if (!userId || knownFor === userId) return;
    knownFor = userId;
    set("loading");
    getProfile()
      .then((profile) => {
        // Only an explicit "not yet" starts the setup: a backend that predates this field never traps anyone in it.
        if (knownFor === userId) set(profile.onboardedAt === null ? "needed" : "done");
      })
      .catch(() => {
        // Offline or the server is down: let the person in; the screens show their own retry.
        if (knownFor === userId) set("done");
      });
  }, [userId]);
  return userId && knownFor === userId ? current : "loading";
}
