import { Project } from "../types";
import { findCity, CITIES } from "../data/cities";

export interface PinnedLocationRecord {
  projectId: string;
  title: string;
  address?: string;
  city: string;
  state: string;
  zipCode?: string;
  budget: number;
  lat: number;
  lng: number;
  isEmergency?: boolean;
  type?: "home" | "business";
  pinnedAt: string;
}

const STORAGE_KEY = "hsws_saved_map_locations";
export const SAVED_LOCATIONS_EVENT = "hsws_saved_locations_change";

/**
 * Get all user pinned locations from localStorage
 */
export function getPinnedLocations(): PinnedLocationRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item) => item && typeof item.projectId === "string");
    }
    return [];
  } catch {
    return [];
  }
}

/**
 * Get list of pinned project IDs for fast lookups
 */
export function getPinnedLocationIds(): string[] {
  return getPinnedLocations().map((loc) => loc.projectId);
}

/**
 * Check if a project is currently pinned to the user's map layer
 */
export function isProjectPinnedToMap(projectId: string): boolean {
  if (!projectId) return false;
  return getPinnedLocationIds().includes(projectId);
}

/**
 * Toggle pin status for a project and dispatch update event
 */
export function togglePinProjectToMap(project: Project): {
  isPinned: boolean;
  record: PinnedLocationRecord | null;
  allPinned: PinnedLocationRecord[];
} {
  if (!project || !project.id) {
    return { isPinned: false, record: null, allPinned: getPinnedLocations() };
  }

  const existing = getPinnedLocations();
  const isAlreadyPinned = existing.some((loc) => loc.projectId === project.id);

  let updatedList: PinnedLocationRecord[];
  let resultingRecord: PinnedLocationRecord | null = null;
  const isNowPinned = !isAlreadyPinned;

  if (isAlreadyPinned) {
    updatedList = existing.filter((loc) => loc.projectId !== project.id);
  } else {
    // Resolve lat/lng coordinates accurately
    let lat = project.coordinates?.lat;
    let lng = project.coordinates?.lng;

    if (!lat || !lng) {
      const cityMatch = findCity(project.city || "Austin") || CITIES[0];
      lat = cityMatch.lat;
      lng = cityMatch.lng;
    }

    resultingRecord = {
      projectId: project.id,
      title: project.title || "Project Location",
      address: project.address,
      city: project.city || "Austin",
      state: project.state || "TX",
      zipCode: project.zipCode || "78701",
      budget: typeof project.budget === "number" ? project.budget : 1500,
      lat,
      lng,
      isEmergency: Boolean(project.isEmergency),
      type: project.type,
      pinnedAt: new Date().toISOString(),
    };

    updatedList = [resultingRecord, ...existing];
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
  } catch (err) {
    console.warn("Failed to persist saved map locations:", err);
  }

  // Dispatch real-time custom event across tabs and components
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(SAVED_LOCATIONS_EVENT, {
        detail: {
          projectId: project.id,
          isPinned: isNowPinned,
          allPinned: updatedList,
          record: resultingRecord,
        },
      })
    );
  }

  return {
    isPinned: isNowPinned,
    record: resultingRecord,
    allPinned: updatedList,
  };
}

/**
 * Remove a pinned location by projectId
 */
export function removePinnedLocation(projectId: string): PinnedLocationRecord[] {
  const existing = getPinnedLocations();
  const updatedList = existing.filter((loc) => loc.projectId !== projectId);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
  } catch {}

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(SAVED_LOCATIONS_EVENT, {
        detail: {
          projectId,
          isPinned: false,
          allPinned: updatedList,
          record: null,
        },
      })
    );
  }
  return updatedList;
}

/**
 * Clear all pinned locations
 */
export function clearAllPinnedLocations(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(SAVED_LOCATIONS_EVENT, {
        detail: {
          projectId: "*",
          isPinned: false,
          allPinned: [],
          record: null,
        },
      })
    );
  }
}
