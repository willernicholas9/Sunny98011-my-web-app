import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { auth, db, handleFirestoreError, OperationType, sanitizeFirestoreId } from "../firebase";
import type { Bid, ContractorUser, Project, ProjectMilestone, UserRole } from "../types";

export const OWNER_ADMIN_EMAIL = "willernicholas9@gmail.com";

function clip(value: unknown, maxLen: number, fallback = ""): string {
  const str = typeof value === "string" ? value.trim() : fallback;
  return str.slice(0, maxLen);
}

function toIsoDate(val: unknown, fallback = new Date().toISOString()): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (val && typeof val === "object" && typeof (val as any).toDate === "function") {
    try {
      return (val as any).toDate().toISOString();
    } catch {
      return fallback;
    }
  }
  if (typeof val === "string" && val.length > 0) {
    return val;
  }
  return fallback;
}

export function isVerifiedFirebaseUser(): boolean {
  const user = auth.currentUser;
  return Boolean(user && user.emailVerified);
}

export function isPlatformAdminUser(): boolean {
  const email = auth.currentUser?.email?.toLowerCase() || "";
  return email === OWNER_ADMIN_EMAIL;
}

/**
 * Fetches /users/{uid} from Firestore and hydrates an app-compatible user object.
 */
export async function fetchUserProfileFromFirestore(uid: string): Promise<any | null> {
  const safeUid = sanitizeFirestoreId(uid);
  const path = `users/${safeUid}`;
  try {
    const snap = await getDoc(doc(db, "users", safeUid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const isOwner =
      data.role === "owner" ||
      String(data.email || "").toLowerCase() === OWNER_ADMIN_EMAIL;

    return {
      id: data.uid || safeUid,
      firebaseUid: safeUid,
      username: String(data.email || safeUid).split("@")[0],
      fullName: data.fullName || "Hot Spot Member",
      email: data.email || "",
      phone: data.phone || "512-555-0100",
      address: data.address || "Verified Service Address",
      city: data.city || "Austin",
      state: data.state || "TX",
      zipCode: data.zipCode || "78701",
      role: (isOwner ? "owner" : data.role || "customer") as UserRole,
      isPlatformOwner: isOwner,
      createdAt: toIsoDate(data.createdAt),
      creditCard: { number: "•••• •••• •••• 4242", expiry: "12/29", cvv: "•••" },
      trades: ["General Handyman Projects"],
      reviews: [],
      subscriptionActive: true,
      emailNotificationsEnabled: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Creates or updates /users/{uid} strictly honoring firestore.rules UserProfile schema.
 */
export async function syncUserProfileToFirestore(
  uid: string,
  profile: {
    fullName: string;
    email: string;
    role: UserRole;
    phone?: string;
    address?: string;
    city?: string;
    state?: string;
    zipCode?: string;
  }
): Promise<void> {
  const safeUid = sanitizeFirestoreId(uid);
  const path = `users/${safeUid}`;
  const docRef = doc(db, "users", safeUid);

  try {
    const existing = await getDoc(docRef);
    const isOwnerEmail = profile.email.trim().toLowerCase() === OWNER_ADMIN_EMAIL;
    const targetRole =
      profile.role === "owner" && isOwnerEmail
        ? "owner"
        : profile.role === "contractor"
          ? "contractor"
          : "customer";

    if (!existing.exists()) {
      const payload: Record<string, unknown> = {
        uid: safeUid,
        fullName: clip(profile.fullName, 120, "Hot Spot Member") || "Hot Spot Member",
        email: clip(profile.email, 200, "member@hotspotworkshop.com"),
        role: targetRole,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (profile.phone) payload.phone = clip(profile.phone, 32);
      if (profile.address) payload.address = clip(profile.address, 250);
      if (profile.city) payload.city = clip(profile.city, 100);
      if (profile.state && profile.state.trim().length >= 2) {
        payload.state = clip(profile.state, 32);
      }
      if (profile.zipCode && profile.zipCode.trim().length >= 3) {
        payload.zipCode = clip(profile.zipCode, 16);
      }
      await setDoc(docRef, payload);
    } else {
      const updatePayload: Record<string, unknown> = {
        fullName: clip(profile.fullName, 120, existing.data().fullName || "Hot Spot Member"),
        updatedAt: serverTimestamp(),
      };
      if (profile.phone !== undefined) updatePayload.phone = clip(profile.phone, 32);
      if (profile.address !== undefined) updatePayload.address = clip(profile.address, 250);
      if (profile.city !== undefined) updatePayload.city = clip(profile.city, 100);
      if (profile.state !== undefined && profile.state.trim().length >= 2) {
        updatePayload.state = clip(profile.state, 32);
      }
      if (profile.zipCode !== undefined && profile.zipCode.trim().length >= 3) {
        updatePayload.zipCode = clip(profile.zipCode, 16);
      }
      await updateDoc(docRef, updatePayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Creates or updates /contractors/{contractorId} strictly matching ContractorPublic schema.
 */
export async function saveContractorToFirestore(
  ownerUid: string,
  contractor: Partial<ContractorUser> & { id: string; fullName: string }
): Promise<void> {
  const safeId = sanitizeFirestoreId(contractor.id);
  const safeOwnerUid = sanitizeFirestoreId(ownerUid);
  const path = `contractors/${safeId}`;
  const docRef = doc(db, "contractors", safeId);

  try {
    const existing = await getDoc(docRef);
    const sanitizedTrades = (
      Array.isArray(contractor.trades) && contractor.trades.length > 0
        ? contractor.trades
        : ["General Handyman Projects"]
    )
      .map((t) => clip(t, 80))
      .filter((t) => t.length >= 1)
      .slice(0, 15);

    if (sanitizedTrades.length === 0) {
      sanitizedTrades.push("General Handyman Projects");
    }

    const stateStr = clip(contractor.state, 32, "TX");
    const zipStr = clip(contractor.zipCode, 16, "78701");

    if (!existing.exists()) {
      const createPayload: Record<string, unknown> = {
        id: safeId,
        ownerUid: safeOwnerUid,
        fullName: clip(contractor.fullName, 120, "Licensed Pro") || "Licensed Pro",
        city: clip(contractor.city, 100, "Austin") || "Austin",
        state: stateStr.length >= 2 ? stateStr : "TX",
        zipCode: zipStr.length >= 3 ? zipStr : "78701",
        trades: sanitizedTrades,
        verifiedProBadge: isPlatformAdminUser() ? Boolean(contractor.verifiedProBadge) : false,
        availableNow: contractor.availableNow ?? true,
        completedProjectsCount: Math.max(
          0,
          Math.min(100000, Number(contractor.completedProjectsCount || 0))
        ),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (contractor.company && contractor.company.trim().length > 0) {
        createPayload.company = clip(contractor.company, 160);
      }
      if (contractor.avatarUrl && contractor.avatarUrl.trim().length > 0) {
        createPayload.avatarUrl = clip(contractor.avatarUrl, 1000);
      }
      await setDoc(docRef, createPayload);
    } else {
      const updatePayload: Record<string, unknown> = {
        fullName: clip(contractor.fullName, 120, existing.data().fullName || "Licensed Pro"),
        city: clip(contractor.city, 100, existing.data().city || "Austin"),
        state: stateStr.length >= 2 ? stateStr : existing.data().state || "TX",
        zipCode: zipStr.length >= 3 ? zipStr : existing.data().zipCode || "78701",
        trades: sanitizedTrades,
        availableNow: contractor.availableNow ?? existing.data().availableNow ?? true,
        updatedAt: serverTimestamp(),
      };
      if (contractor.company !== undefined && contractor.company.trim().length > 0) {
        updatePayload.company = clip(contractor.company, 160);
      }
      if (contractor.avatarUrl !== undefined && contractor.avatarUrl.trim().length > 0) {
        updatePayload.avatarUrl = clip(contractor.avatarUrl, 1000);
      }
      await updateDoc(docRef, updatePayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateContractorInFirestore(
  contractorId: string,
  patch: Partial<{
    fullName: string;
    company: string;
    avatarUrl: string;
    city: string;
    state: string;
    zipCode: string;
    trades: string[];
    availableNow: boolean;
  }>
): Promise<void> {
  const safeId = sanitizeFirestoreId(contractorId);
  const path = `contractors/${safeId}`;
  try {
    const updatePayload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (patch.fullName !== undefined) updatePayload.fullName = clip(patch.fullName, 120);
    if (patch.company !== undefined) updatePayload.company = clip(patch.company, 160);
    if (patch.avatarUrl !== undefined) updatePayload.avatarUrl = clip(patch.avatarUrl, 1000);
    if (patch.city !== undefined) updatePayload.city = clip(patch.city, 100);
    if (patch.state !== undefined && patch.state.trim().length >= 2) {
      updatePayload.state = clip(patch.state, 32);
    }
    if (patch.zipCode !== undefined && patch.zipCode.trim().length >= 3) {
      updatePayload.zipCode = clip(patch.zipCode, 16);
    }
    if (Array.isArray(patch.trades) && patch.trades.length > 0) {
      updatePayload.trades = patch.trades.map((t) => clip(t, 80)).slice(0, 15);
    }
    if (typeof patch.availableNow === "boolean") {
      updatePayload.availableNow = patch.availableNow;
    }
    await updateDoc(doc(db, "contractors", safeId), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Persists a new project to /projects/{id} and its PII to /projects/{id}/privateContact/details.
 */
export async function saveProjectToFirestore(
  customerUid: string,
  project: Project
): Promise<void> {
  const safeId = sanitizeFirestoreId(project.id);
  const safeCustomerUid = sanitizeFirestoreId(customerUid);
  const projectPath = `projects/${safeId}`;
  const contactPath = `projects/${safeId}/privateContact/details`;

  try {
    const titleStr = clip(project.title, 180, "Home Repair Request");
    const descStr = clip(project.description, 5000, "Project details provided by owner.");
    const stateStr = clip(project.state, 32, "TX");
    const zipStr = clip(project.zipCode, 16, "78701");

    const publicPayload: Record<string, unknown> = {
      id: safeId,
      customerUid: safeCustomerUid,
      customerFirstName: clip(project.customerFirstName, 80, "Homeowner") || "Homeowner",
      title: titleStr.length >= 3 ? titleStr : `${titleStr} Job`,
      description: descStr.length >= 3 ? descStr : "Local trade service request.",
      type: project.type === "business" ? "business" : "home",
      budget: Math.max(0, Math.min(10000000, Number(project.budget || 0))),
      city: clip(project.city, 100, "Austin") || "Austin",
      state: stateStr.length >= 2 ? stateStr : "TX",
      zipCode: zipStr.length >= 3 ? zipStr : "78701",
      status: "open",
      agreedByCustomer: false,
      agreedByContractor: false,
      serviceFeeCharge: Math.max(0, Math.min(5000, Number(project.serviceFeeCharge ?? 7.99))),
      isEmergency: Boolean(project.isEmergency),
      isBoosted: Boolean(project.isBoosted),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(db, "projects", safeId), publicPayload);

    const contactPayload: Record<string, unknown> = {
      projectId: safeId,
      customerUid: safeCustomerUid,
      customerAddress: clip(
        project.customerAddress || project.address || "Verified Local Address",
        250,
        "Verified Local Address"
      ),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (project.customerLastName) {
      contactPayload.customerLastName = clip(project.customerLastName, 80);
    }
    if (project.customerPhone) {
      contactPayload.customerPhone = clip(project.customerPhone, 32);
    }
    if (project.customerEmail) {
      contactPayload.customerEmail = clip(project.customerEmail, 200);
    }

    await setDoc(doc(db, "projects", safeId, "privateContact", "details"), contactPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${projectPath} / ${contactPath}`);
  }
}

export async function updateProjectInFirestore(
  projectId: string,
  patch: Partial<{
    title: string;
    description: string;
    budget: number;
    city: string;
    state: string;
    zipCode: string;
    status: "open" | "bid_placed" | "accepted" | "completed";
    acceptedContractorUid: string;
    agreedByCustomer: boolean;
    agreedByContractor: boolean;
    isEmergency: boolean;
    isBoosted: boolean;
  }>
): Promise<void> {
  const safeId = sanitizeFirestoreId(projectId);
  const path = `projects/${safeId}`;

  try {
    const updatePayload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (patch.title !== undefined && patch.title.trim().length >= 3) {
      updatePayload.title = clip(patch.title, 180);
    }
    if (patch.description !== undefined && patch.description.trim().length >= 3) {
      updatePayload.description = clip(patch.description, 5000);
    }
    if (typeof patch.budget === "number" && !Number.isNaN(patch.budget)) {
      updatePayload.budget = Math.max(0, Math.min(10000000, patch.budget));
    }
    if (patch.city !== undefined) updatePayload.city = clip(patch.city, 100);
    if (patch.state !== undefined && patch.state.trim().length >= 2) {
      updatePayload.state = clip(patch.state, 32);
    }
    if (patch.zipCode !== undefined && patch.zipCode.trim().length >= 3) {
      updatePayload.zipCode = clip(patch.zipCode, 16);
    }
    if (patch.status !== undefined) updatePayload.status = patch.status;
    if (patch.acceptedContractorUid !== undefined) {
      updatePayload.acceptedContractorUid = sanitizeFirestoreId(patch.acceptedContractorUid);
    }
    if (typeof patch.agreedByCustomer === "boolean") {
      updatePayload.agreedByCustomer = patch.agreedByCustomer;
    }
    if (typeof patch.agreedByContractor === "boolean") {
      updatePayload.agreedByContractor = patch.agreedByContractor;
    }
    if (typeof patch.isEmergency === "boolean") updatePayload.isEmergency = patch.isEmergency;
    if (typeof patch.isBoosted === "boolean") updatePayload.isBoosted = patch.isBoosted;

    await updateDoc(doc(db, "projects", safeId), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Fetches /projects/{projectId}/privateContact/details (authorized only for owner, accepted contractor, or admin).
 */
export async function fetchProjectPrivateContactFromFirestore(projectId: string): Promise<{
  customerLastName?: string;
  customerPhone?: string;
  customerAddress?: string;
  customerEmail?: string;
} | null> {
  const safeId = sanitizeFirestoreId(projectId);
  const path = `projects/${safeId}/privateContact/details`;
  try {
    const snap = await getDoc(doc(db, "projects", safeId, "privateContact", "details"));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      customerLastName: data.customerLastName || "",
      customerPhone: data.customerPhone || "",
      customerAddress: data.customerAddress || "",
      customerEmail: data.customerEmail || "",
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Creates a bid at /projects/{projectId}/bids/{bidId}.
 */
export async function saveBidToFirestore(
  projectId: string,
  projectOwnerUid: string,
  contractorUid: string,
  bid: Bid
): Promise<void> {
  const safeProjId = sanitizeFirestoreId(projectId);
  const safeBidId = sanitizeFirestoreId(bid.id);
  const safeOwnerUid = sanitizeFirestoreId(projectOwnerUid);
  const safeContractorUid = sanitizeFirestoreId(contractorUid);
  const path = `projects/${safeProjId}/bids/${safeBidId}`;

  try {
    const payload: Record<string, unknown> = {
      id: safeBidId,
      projectId: safeProjId,
      projectOwnerUid: safeOwnerUid,
      contractorUid: safeContractorUid,
      contractorName: clip(bid.contractorName, 120, "Licensed Contractor") || "Licensed Contractor",
      amount: Math.max(1, Math.min(10000000, Number(bid.amount || 1))),
      message: clip(bid.message, 2000, "Ready to perform this work.") || "Ready to perform this work.",
      status: "pending",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (bid.contractorCompany) {
      payload.contractorCompany = clip(bid.contractorCompany, 160);
    }
    if (typeof bid.completionDays === "number" && bid.completionDays >= 1 && bid.completionDays <= 3650) {
      payload.completionDays = bid.completionDays;
    }
    if (typeof bid.materialsIncluded === "boolean") {
      payload.materialsIncluded = bid.materialsIncluded;
    }

    await setDoc(doc(db, "projects", safeProjId, "bids", safeBidId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBidInFirestore(
  projectId: string,
  bidId: string,
  patch: Partial<{
    amount: number;
    message: string;
    completionDays: number;
    materialsIncluded: boolean;
    status: "pending" | "counter_by_customer" | "counter_by_contractor" | "accepted" | "declined";
  }>
): Promise<void> {
  const safeProjId = sanitizeFirestoreId(projectId);
  const safeBidId = sanitizeFirestoreId(bidId);
  const path = `projects/${safeProjId}/bids/${safeBidId}`;

  try {
    const updatePayload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (typeof patch.amount === "number" && patch.amount > 0 && patch.amount <= 10000000) {
      updatePayload.amount = patch.amount;
    }
    if (patch.message !== undefined && patch.message.trim().length >= 1) {
      updatePayload.message = clip(patch.message, 2000);
    }
    if (typeof patch.completionDays === "number" && patch.completionDays >= 1 && patch.completionDays <= 3650) {
      updatePayload.completionDays = patch.completionDays;
    }
    if (typeof patch.materialsIncluded === "boolean") {
      updatePayload.materialsIncluded = patch.materialsIncluded;
    }
    if (patch.status !== undefined) {
      updatePayload.status = patch.status;
    }

    await updateDoc(doc(db, "projects", safeProjId, "bids", safeBidId), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Authenticated-only live subscription to /projects.
 */
export function subscribeProjectsFirestore(
  onData: (projects: Project[]) => void
): Unsubscribe {
  const path = "projects";
  const q = query(collection(db, "projects"));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Project[] = snapshot.docs.map((snap) => {
        const d = snap.data();
        return {
          id: d.id || snap.id,
          customerId: d.customerUid || "",
          customerFirstName: d.customerFirstName || "Homeowner",
          customerLastName: "",
          customerPhone: "",
          customerAddress: "",
          customerEmail: "",
          address: "",
          title: d.title || "Home Repair Project",
          description: d.description || "",
          type: d.type === "business" ? "business" : "home",
          budget: Number(d.budget || 0),
          city: d.city || "Austin",
          state: d.state || "TX",
          zipCode: d.zipCode || "78701",
          images: [],
          status: d.status || "open",
          acceptedContractorId: d.acceptedContractorUid || undefined,
          agreedByCustomer: Boolean(d.agreedByCustomer),
          agreedByContractor: Boolean(d.agreedByContractor),
          createdAt: toIsoDate(d.createdAt),
          serviceFeeCharge: Number(d.serviceFeeCharge ?? 7.99),
          isEmergency: Boolean(d.isEmergency),
          isBoosted: Boolean(d.isBoosted),
        };
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

/**
 * Authenticated-only live subscription to /contractors.
 */
export function subscribeContractorsFirestore(
  onData: (contractors: ContractorUser[]) => void
): Unsubscribe {
  const path = "contractors";
  const q = query(collection(db, "contractors"));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: ContractorUser[] = snapshot.docs.map((snap) => {
        const d = snap.data();
        return {
          id: d.id || snap.id,
          username: d.ownerUid || snap.id,
          fullName: d.fullName || "Licensed Contractor",
          email: "",
          phone: "",
          address: "",
          city: d.city || "Austin",
          state: d.state || "TX",
          zipCode: d.zipCode || "78701",
          creditCard: { number: "•••• •••• •••• ••••", expiry: "12/29", cvv: "•••" },
          role: "contractor",
          createdAt: toIsoDate(d.createdAt),
          company: d.company || undefined,
          avatarUrl:
            d.avatarUrl ||
            "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80",
          trades: Array.isArray(d.trades) ? d.trades : ["General Handyman Projects"],
          reviews: [],
          subscriptionActive: true,
          emailNotificationsEnabled: true,
          verifiedProBadge: Boolean(d.verifiedProBadge),
          availableNow: Boolean(d.availableNow),
          completedProjectsCount: Number(d.completedProjectsCount || 0),
        };
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

/**
 * Authenticated-only live subscription to authorized bids on a project.
 * Enforces Firestore allow list invariant (`contractorUid == uid || projectOwnerUid == uid`).
 */
export function subscribeAuthorizedProjectBidsFirestore(
  projectId: string,
  uid: string,
  isProjectOwner: boolean,
  onData: (projectId: string, bids: Bid[]) => void
): Unsubscribe {
  const safeProjId = sanitizeFirestoreId(projectId);
  const safeUid = sanitizeFirestoreId(uid);
  const path = `projects/${safeProjId}/bids`;
  const filterField = isProjectOwner ? "projectOwnerUid" : "contractorUid";
  const q = query(collection(db, "projects", safeProjId, "bids"), where(filterField, "==", safeUid));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: Bid[] = snapshot.docs.map((snap) => {
        const d = snap.data();
        return {
          id: d.id || snap.id,
          projectId: d.projectId || safeProjId,
          contractorId: d.contractorUid || "",
          contractorName: d.contractorName || "Licensed Contractor",
          contractorCompany: d.contractorCompany || undefined,
          amount: Number(d.amount || 0),
          message: d.message || "",
          completionDays: typeof d.completionDays === "number" ? d.completionDays : undefined,
          materialsIncluded: typeof d.materialsIncluded === "boolean" ? d.materialsIncluded : undefined,
          status: d.status || "pending",
          createdAt: toIsoDate(d.createdAt),
        };
      });
      onData(safeProjId, list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

/**
 * Persists a single phase milestone under /projects/{projectId}/milestones/{milestoneId},
 * strictly respecting firestore.rules field allowlists for both homeowner and contractor roles.
 */
export async function saveProjectMilestoneToFirestore(
  projectId: string,
  projectOwnerUid: string,
  milestone: ProjectMilestone,
  contractorUid?: string,
  index = 0
): Promise<void> {
  const safeProjId = sanitizeFirestoreId(projectId);
  const safeMsId = sanitizeFirestoreId(milestone.id);
  const safeOwnerUid = sanitizeFirestoreId(projectOwnerUid);
  const path = `projects/${safeProjId}/milestones/${safeMsId}`;
  const docRef = doc(db, "projects", safeProjId, "milestones", safeMsId);

  const percentage = Math.max(1, Math.min(100, Number(milestone.percentage || 1)));
  const amount = Math.max(0, Math.min(10000000, Number(milestone.amount || 0)));
  const order = Math.max(0, Math.min(100, Number(milestone.order ?? index)));
  const allowedStatuses = ["pending", "in_progress", "submitted", "approved_released", "disputed"];
  const status = allowedStatuses.includes(milestone.status) ? milestone.status : "pending";

  const optionalFields: Record<string, unknown> = {};
  if (contractorUid) optionalFields.contractorUid = sanitizeFirestoreId(contractorUid);
  if (milestone.proofPhotoUrl) optionalFields.proofPhotoUrl = clip(milestone.proofPhotoUrl, 1000);
  if (milestone.contractorNotes) optionalFields.contractorNotes = clip(milestone.contractorNotes, 2000);
  if (milestone.submittedAt) optionalFields.submittedAt = clip(milestone.submittedAt, 64);
  if (milestone.releasedAt) optionalFields.releasedAt = clip(milestone.releasedAt, 64);
  if (typeof milestone.contractorSignedOff === "boolean") {
    optionalFields.contractorSignedOff = milestone.contractorSignedOff;
  }
  if (milestone.contractorSignedOffBy) {
    optionalFields.contractorSignedOffBy = clip(milestone.contractorSignedOffBy, 120);
  }
  if (milestone.contractorSignedOffAt) {
    optionalFields.contractorSignedOffAt = clip(milestone.contractorSignedOffAt, 64);
  }
  if (typeof milestone.homeownerSignedOff === "boolean") {
    optionalFields.homeownerSignedOff = milestone.homeownerSignedOff;
  }
  if (milestone.homeownerSignedOffBy) {
    optionalFields.homeownerSignedOffBy = clip(milestone.homeownerSignedOffBy, 120);
  }
  if (milestone.homeownerSignedOffAt) {
    optionalFields.homeownerSignedOffAt = clip(milestone.homeownerSignedOffAt, 64);
  }
  if (milestone.revisionNotes) optionalFields.revisionNotes = clip(milestone.revisionNotes, 2000);
  if (milestone.revisionRequestedBy) {
    optionalFields.revisionRequestedBy = clip(milestone.revisionRequestedBy, 120);
  }
  if (milestone.revisionRequestedAt) {
    optionalFields.revisionRequestedAt = clip(milestone.revisionRequestedAt, 64);
  }

  try {
    const existing = await getDoc(docRef);
    const uid = auth.currentUser?.uid || "";
    const isAdmin = isPlatformAdminUser();
    const isOwner = uid === safeOwnerUid;

    if (!existing.exists()) {
      await setDoc(docRef, {
        id: safeMsId,
        projectId: safeProjId,
        projectOwnerUid: safeOwnerUid,
        title: clip(milestone.title, 180, "Project Phase") || "Project Phase",
        description: clip(milestone.description, 1500, ""),
        percentage,
        amount,
        order,
        status,
        ...optionalFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (isAdmin || isOwner) {
      const updatePayload: Record<string, unknown> = {
        title: clip(milestone.title, 180, existing.data().title || "Project Phase"),
        description: clip(milestone.description, 1500, existing.data().description || ""),
        percentage,
        amount,
        order,
        status,
        updatedAt: serverTimestamp(),
      };
      for (const k of [
        "contractorUid",
        "releasedAt",
        "homeownerSignedOff",
        "homeownerSignedOffBy",
        "homeownerSignedOffAt",
        "contractorSignedOff",
        "revisionNotes",
        "revisionRequestedBy",
        "revisionRequestedAt",
      ]) {
        if (k in optionalFields) updatePayload[k] = optionalFields[k];
      }
      await updateDoc(docRef, updatePayload);
    } else {
      const contractorStatus =
        status === "approved_released" ? "submitted" : status;
      const updatePayload: Record<string, unknown> = {
        status: contractorStatus,
        updatedAt: serverTimestamp(),
      };
      for (const k of [
        "contractorUid",
        "proofPhotoUrl",
        "contractorNotes",
        "submittedAt",
        "contractorSignedOff",
        "contractorSignedOffBy",
        "contractorSignedOffAt",
      ]) {
        if (k in optionalFields) updatePayload[k] = optionalFields[k];
      }
      await updateDoc(docRef, updatePayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProjectMilestoneFromFirestore(
  projectId: string,
  milestoneId: string
): Promise<void> {
  const safeProjId = sanitizeFirestoreId(projectId);
  const safeMsId = sanitizeFirestoreId(milestoneId);
  const path = `projects/${safeProjId}/milestones/${safeMsId}`;
  try {
    await deleteDoc(doc(db, "projects", safeProjId, "milestones", safeMsId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Authenticated live subscription to authorized phase milestones for a project.
 */
export function subscribeProjectMilestonesFirestore(
  projectId: string,
  uid: string,
  isProjectOwner: boolean,
  onData: (projectId: string, milestones: ProjectMilestone[]) => void
): Unsubscribe {
  const safeProjId = sanitizeFirestoreId(projectId);
  const safeUid = sanitizeFirestoreId(uid);
  const path = `projects/${safeProjId}/milestones`;
  const filterField = isProjectOwner ? "projectOwnerUid" : "contractorUid";
  const q = query(
    collection(db, "projects", safeProjId, "milestones"),
    where(filterField, "==", safeUid)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: ProjectMilestone[] = snapshot.docs
        .map((snap) => {
          const d = snap.data();
          return {
            id: d.id || snap.id,
            title: d.title || "Project Phase",
            description: d.description || "",
            percentage: Number(d.percentage || 0),
            amount: Number(d.amount || 0),
            order: typeof d.order === "number" ? d.order : 0,
            status: d.status || "pending",
            proofPhotoUrl: d.proofPhotoUrl || undefined,
            contractorNotes: d.contractorNotes || undefined,
            submittedAt: d.submittedAt || undefined,
            releasedAt: d.releasedAt || undefined,
            contractorSignedOff: Boolean(d.contractorSignedOff),
            contractorSignedOffBy: d.contractorSignedOffBy || undefined,
            contractorSignedOffAt: d.contractorSignedOffAt || undefined,
            homeownerSignedOff: Boolean(d.homeownerSignedOff),
            homeownerSignedOffBy: d.homeownerSignedOffBy || undefined,
            homeownerSignedOffAt: d.homeownerSignedOffAt || undefined,
            revisionNotes: d.revisionNotes || undefined,
            revisionRequestedBy: d.revisionRequestedBy || undefined,
            revisionRequestedAt: d.revisionRequestedAt || undefined,
            updatedAt: toIsoDate(d.updatedAt),
          };
        })
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      onData(safeProjId, list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
