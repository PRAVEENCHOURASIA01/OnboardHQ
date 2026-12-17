/**
 * Reproducible demo seed for OnboardHQ.
 *
 *   npm run db:seed                 # local Supabase (default)
 *   npm run db:seed -- --allow-remote   # a hosted project (wipes its onboarding data!)
 *
 * What it does
 *  1. Creates (or reuses) the demo manager account and two teammates through the
 *     Supabase Auth admin API. The demo password comes from DEMO_USER_PASSWORD;
 *     teammates get random passwords that are never printed.
 *  2. Deletes existing clients (cascading to stages, tasks, blockers, notes, logs).
 *  3. Creates every client through the same `create_client_with_onboarding` RPC
 *     the app uses, completes checklist stages, and walks each client through the
 *     real status workflow (the database rejects invalid transitions).
 *  4. Adds tasks, follow-ups, blockers and notes, then backdates timestamps and
 *     rebuilds a plausible activity history so dashboards and charts have shape.
 *
 * All brands, people, emails and phone numbers are fictional.
 */
import { config } from "dotenv";
import { randomBytes } from "node:crypto";
import { addDays, subDays, formatISO } from "date-fns";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

config({ path: ".env.local" });
config();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const demoEmail = process.env.DEMO_USER_EMAIL;
const demoPassword = process.env.DEMO_USER_PASSWORD;

function fail(message: string): never {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

if (!url || !secretKey) fail("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set (see .env.example).");
if (!demoEmail || !demoPassword) fail("DEMO_USER_EMAIL and DEMO_USER_PASSWORD must be set (see .env.example).");
if (demoPassword.length < 10) fail("DEMO_USER_PASSWORD must be at least 10 characters.");

const isLocal = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(url);
if (!isLocal && !process.argv.includes("--allow-remote")) {
  fail(`Refusing to seed a non-local project (${new URL(url).host}). Re-run with --allow-remote if you are sure.`);
}

const db: SupabaseClient = createClient(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const today = new Date();
const day = (offset: number) => formatISO(addDays(today, offset), { representation: "date" });
const ts = (daysAgo: number, hour = 10) => {
  const d = subDays(today, daysAgo);
  d.setHours(hour, (daysAgo * 7) % 60, 0, 0);
  return d.toISOString();
};

/** Await a Supabase call, exiting with a clear message on error. */
async function must<T = unknown>(label: string, p: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) fail(`${label}: ${error.message}`);
  return data as T;
}

// ---------------------------------------------------------------------------
// Team
// ---------------------------------------------------------------------------
const TEAM = [
  { key: "alex", email: demoEmail, name: "Alex Morgan", password: demoPassword },
  { key: "riya", email: "riya.kapoor@onboardhq.test", name: "Riya Kapoor", password: randomBytes(24).toString("base64url") },
  { key: "daniel", email: "daniel.okafor@onboardhq.test", name: "Daniel Okafor", password: randomBytes(24).toString("base64url") },
] as const;
type ManagerKey = (typeof TEAM)[number]["key"];

async function ensureTeam(): Promise<Record<ManagerKey, string>> {
  const ids = {} as Record<ManagerKey, string>;
  const existing = await must<{ users: { id: string; email?: string }[] }>("list users", db.auth.admin.listUsers({ perPage: 1000 }));
  for (const member of TEAM) {
    const found = existing.users.find((u) => u.email?.toLowerCase() === member.email.toLowerCase());
    if (found) {
      ids[member.key] = found.id;
      if (member.key === "alex") {
        // Keep the demo password in sync with the environment.
        await must("update demo password", db.auth.admin.updateUserById(found.id, { password: member.password }));
      }
    } else {
      const created = await must<{ user: { id: string } }>(
        `create ${member.email}`,
        db.auth.admin.createUser({
          email: member.email,
          password: member.password,
          email_confirm: true,
          user_metadata: { full_name: member.name },
        }),
      );
      ids[member.key] = created.user.id;
    }
    await must("profile", db.from("profiles").update({ full_name: member.name }).eq("id", ids[member.key]));
  }
  return ids;
}

// ---------------------------------------------------------------------------
// Clients
// ---------------------------------------------------------------------------
type Status = "new" | "requirements_pending" | "setup_in_progress" | "testing" | "completed" | "on_hold";

interface ClientSpec {
  brand: string;
  contact: string;
  domain: string;
  phone: string;
  type: string;
  manager: ManagerKey;
  status: Status;
  /** Status reached before being put on hold (only for on_hold). */
  heldAt?: Exclude<Status, "on_hold" | "completed">;
  startedDaysAgo: number;
  durationDays: number;
  /** Days ago the onboarding completed (completed clients only). */
  completedDaysAgo?: number;
  stagesDone: number;
  notes?: string;
}

const CLIENTS: ClientSpec[] = [
  {
    brand: "Northwind Apparel",
    contact: "Maya Fernandes",
    domain: "northwind-apparel.example",
    phone: "+91 98200 11201",
    type: "Fashion & Apparel",
    manager: "alex",
    status: "completed",
    startedDaysAgo: 182,
    durationDays: 45,
    completedDaysAgo: 140,
    stagesDone: 8,
  },
  {
    brand: "Lumen Skincare",
    contact: "Hannah Price",
    domain: "lumenskincare.example",
    phone: "+44 20 7946 0101",
    type: "Beauty & Personal Care",
    manager: "riya",
    status: "completed",
    startedDaysAgo: 160,
    durationDays: 40,
    completedDaysAgo: 118,
    stagesDone: 8,
  },
  {
    brand: "Trailhead Gear Co.",
    contact: "Marcus Bell",
    domain: "trailheadgear.example",
    phone: "+1 415 555 0142",
    type: "Outdoor & Sports",
    manager: "daniel",
    status: "completed",
    startedDaysAgo: 140,
    durationDays: 50,
    completedDaysAgo: 85,
    stagesDone: 8,
  },
  {
    brand: "Saffron & Sage",
    contact: "Ananya Iyer",
    domain: "saffronandsage.example",
    phone: "+91 99870 22334",
    type: "Food & Beverage",
    manager: "alex",
    status: "completed",
    startedDaysAgo: 110,
    durationDays: 35,
    completedDaysAgo: 66,
    stagesDone: 8,
  },
  {
    brand: "Pebble Home",
    contact: "Oliver Grant",
    domain: "pebblehome.example",
    phone: "+44 161 496 0302",
    type: "Home & Living",
    manager: "riya",
    status: "completed",
    startedDaysAgo: 80,
    durationDays: 40,
    completedDaysAgo: 34,
    stagesDone: 8,
  },
  {
    brand: "Kinetic Pet Supply",
    contact: "Sofia Alvarez",
    domain: "kineticpet.example",
    phone: "+1 312 555 0187",
    type: "Pet Supplies",
    manager: "daniel",
    status: "completed",
    startedDaysAgo: 55,
    durationDays: 30,
    completedDaysAgo: 12,
    stagesDone: 8,
  },
  {
    brand: "Bloom Botanics",
    contact: "Isha Malhotra",
    domain: "bloombotanics.example",
    phone: "+91 98111 45678",
    type: "Home & Garden",
    manager: "alex",
    status: "testing",
    startedDaysAgo: 48,
    durationDays: 45,
    stagesDone: 6,
    notes: "Wants a go-live before their festive sale.",
  },
  {
    brand: "Volt Electronics",
    contact: "Ryan Chen",
    domain: "voltelectronics.example",
    phone: "+1 646 555 0129",
    type: "Consumer Electronics",
    manager: "riya",
    status: "testing",
    startedDaysAgo: 41,
    durationDays: 40,
    stagesDone: 5,
  },
  {
    brand: "Urban Thread",
    contact: "Zara Khan",
    domain: "urbanthread.example",
    phone: "+44 20 7946 0455",
    type: "Fashion & Apparel",
    manager: "daniel",
    status: "setup_in_progress",
    startedDaysAgo: 34,
    durationDays: 45,
    stagesDone: 4,
  },
  {
    brand: "Golden Crumb Bakery",
    contact: "Leo Rossi",
    domain: "goldencrumb.example",
    phone: "+39 02 5550 1234",
    type: "Food & Beverage",
    manager: "alex",
    status: "setup_in_progress",
    startedDaysAgo: 29,
    durationDays: 40,
    stagesDone: 3,
  },
  {
    brand: "Aster Jewellery",
    contact: "Priyanka Nair",
    domain: "asterjewellery.example",
    phone: "+91 97400 98765",
    type: "Jewellery & Accessories",
    manager: "riya",
    status: "setup_in_progress",
    startedDaysAgo: 26,
    durationDays: 35,
    stagesDone: 4,
  },
  {
    brand: "Fable Kids",
    contact: "Emily Turner",
    domain: "fablekids.example",
    phone: "+1 503 555 0110",
    type: "Kids & Baby",
    manager: "daniel",
    status: "requirements_pending",
    startedDaysAgo: 20,
    durationDays: 45,
    stagesDone: 2,
  },
  {
    brand: "Ironclad Fitness",
    contact: "Jordan Hayes",
    domain: "ironcladfitness.example",
    phone: "+1 737 555 0164",
    type: "Health & Fitness",
    manager: "alex",
    status: "requirements_pending",
    startedDaysAgo: 16,
    durationDays: 40,
    stagesDone: 1,
    notes: "Large catalogue (12k SKUs) — plan a staged import.",
  },
  {
    brand: "Coastline Coffee",
    contact: "Nina Petrova",
    domain: "coastlinecoffee.example",
    phone: "+44 117 496 0789",
    type: "Food & Beverage",
    manager: "riya",
    status: "requirements_pending",
    startedDaysAgo: 12,
    durationDays: 35,
    stagesDone: 2,
  },
  {
    brand: "Marigold Living",
    contact: "Kabir Mehta",
    domain: "marigoldliving.example",
    phone: "+91 98450 33221",
    type: "Home & Living",
    manager: "daniel",
    status: "on_hold",
    heldAt: "setup_in_progress",
    startedDaysAgo: 38,
    durationDays: 40,
    stagesDone: 3,
    notes: "Paused while the client migrates payment providers.",
  },
  {
    brand: "Nimbus Audio",
    contact: "Lucas Moreau",
    domain: "nimbusaudio.example",
    phone: "+33 1 55 55 01 23",
    type: "Consumer Electronics",
    manager: "alex",
    status: "on_hold",
    heldAt: "requirements_pending",
    startedDaysAgo: 22,
    durationDays: 45,
    stagesDone: 2,
  },
  {
    brand: "Verde Organics",
    contact: "Grace Wanjiru",
    domain: "verdeorganics.example",
    phone: "+254 20 555 0198",
    type: "Grocery & Organic",
    manager: "riya",
    status: "new",
    startedDaysAgo: 4,
    durationDays: 45,
    stagesDone: 1,
  },
  {
    brand: "Hearth & Oak",
    contact: "Samuel Brooks",
    domain: "hearthandoak.example",
    phone: "+1 802 555 0133",
    type: "Furniture",
    manager: "daniel",
    status: "new",
    startedDaysAgo: 1,
    durationDays: 50,
    stagesDone: 0,
  },
];

const PATH: Exclude<Status, "on_hold">[] = ["new", "requirements_pending", "setup_in_progress", "testing", "completed"];

interface SeededClient {
  id: string;
  spec: ClientSpec;
  stageIds: string[];
  /** status transitions we walked, with the day offset (days ago) they happened */
  transitions: { from: Status; to: Status; daysAgo: number }[];
  stageCompletedDaysAgo: number[];
}

async function seedClient(spec: ClientSpec, managers: Record<ManagerKey, string>): Promise<SeededClient> {
  const id = await must<string>(
    `create ${spec.brand}`,
    db.rpc("create_client_with_onboarding", {
      p_brand_name: spec.brand,
      p_contact_person: spec.contact,
      p_email: `${spec.contact.split(" ")[0].toLowerCase()}@${spec.domain}`,
      p_phone: spec.phone,
      p_website: `https://${spec.domain}`,
      p_business_type: spec.type,
      p_assigned_manager_id: managers[spec.manager],
      p_start_date: day(-spec.startedDaysAgo),
      p_target_completion_date: day(-spec.startedDaysAgo + spec.durationDays),
      p_notes: spec.notes ?? null,
    }),
  );

  const stages = await must<{ id: string; stage_order: number }[]>(
    "stages",
    db.from("onboarding_stages").select("id, stage_order").eq("client_id", id).order("stage_order"),
  );

  // Spread stage completions between the start date and "now" (or completion).
  const endDaysAgo = spec.completedDaysAgo ?? 0;
  const span = Math.max(spec.startedDaysAgo - endDaysAgo, 1);
  const stageCompletedDaysAgo: number[] = [];
  for (let i = 0; i < spec.stagesDone; i++) {
    const daysAgo = Math.round(spec.startedDaysAgo - ((i + 1) / Math.max(spec.stagesDone, 1)) * span * 0.95);
    stageCompletedDaysAgo.push(Math.max(daysAgo, endDaysAgo));
    await must("complete stage", db.from("onboarding_stages").update({ status: "completed" }).eq("id", stages[i].id));
    await must(
      "backdate stage",
      db
        .from("onboarding_stages")
        .update({ completed_at: ts(stageCompletedDaysAgo[i], 14) })
        .eq("id", stages[i].id),
    );
  }

  // Walk the real workflow — the database enforces every transition.
  const target = spec.status === "on_hold" ? spec.heldAt! : spec.status;
  const steps = PATH.indexOf(target);
  const transitions: SeededClient["transitions"] = [];
  for (let i = 1; i <= steps; i++) {
    const daysAgo = Math.round(spec.startedDaysAgo - (i / (steps + (spec.status === "completed" ? 0 : 1))) * span);
    transitions.push({ from: PATH[i - 1], to: PATH[i], daysAgo: Math.max(daysAgo, endDaysAgo) });
    await must(`move ${spec.brand} to ${PATH[i]}`, db.from("clients").update({ onboarding_status: PATH[i] }).eq("id", id));
  }
  if (spec.status === "on_hold") {
    transitions.push({ from: target, to: "on_hold", daysAgo: 3 });
    await must("hold", db.from("clients").update({ onboarding_status: "on_hold" }).eq("id", id));
  }
  if (spec.status === "completed") {
    await must(
      "backdate completion",
      db
        .from("clients")
        .update({ completed_at: ts(spec.completedDaysAgo!, 16) })
        .eq("id", id),
    );
  }

  return { id, spec, stageIds: stages.map((s) => s.id), transitions, stageCompletedDaysAgo };
}

// ---------------------------------------------------------------------------
// Tasks, follow-ups, blockers, notes
// ---------------------------------------------------------------------------
type Priority = "low" | "medium" | "high" | "urgent";
interface TaskSpec {
  client: string;
  title: string;
  description?: string;
  category: "task" | "follow_up";
  priority: Priority;
  status: "todo" | "in_progress" | "completed";
  dueInDays: number;
  createdDaysAgo: number;
  completedDaysAgo?: number;
}

const TASKS: TaskSpec[] = [
  // Overdue (open, due in the past)
  {
    client: "Bloom Botanics",
    title: "Confirm UAT sign-off checklist",
    category: "task",
    priority: "high",
    status: "in_progress",
    dueInDays: -3,
    createdDaysAgo: 10,
  },
  {
    client: "Volt Electronics",
    title: "Fix variant mapping for bundled SKUs",
    description: "Bundles import as single SKUs; agree a mapping with their ops lead.",
    category: "task",
    priority: "urgent",
    status: "todo",
    dueInDays: -2,
    createdDaysAgo: 9,
  },
  {
    client: "Ironclad Fitness",
    title: "Chase product catalogue CSV",
    category: "follow_up",
    priority: "high",
    status: "todo",
    dueInDays: -4,
    createdDaysAgo: 12,
  },
  {
    client: "Fable Kids",
    title: "Follow up on brand guidelines",
    category: "follow_up",
    priority: "medium",
    status: "todo",
    dueInDays: -1,
    createdDaysAgo: 8,
  },
  {
    client: "Golden Crumb Bakery",
    title: "Configure delivery-slot rules",
    category: "task",
    priority: "medium",
    status: "in_progress",
    dueInDays: -5,
    createdDaysAgo: 14,
  },
  {
    client: "Marigold Living",
    title: "Check in on payment provider migration",
    category: "follow_up",
    priority: "medium",
    status: "todo",
    dueInDays: -2,
    createdDaysAgo: 6,
  },
  // Upcoming follow-ups
  {
    client: "Coastline Coffee",
    title: "Call to confirm subscription product setup",
    category: "follow_up",
    priority: "medium",
    status: "todo",
    dueInDays: 1,
    createdDaysAgo: 3,
  },
  {
    client: "Urban Thread",
    title: "Weekly status call",
    category: "follow_up",
    priority: "low",
    status: "todo",
    dueInDays: 2,
    createdDaysAgo: 5,
  },
  {
    client: "Aster Jewellery",
    title: "Send pricing rules recap",
    category: "follow_up",
    priority: "medium",
    status: "todo",
    dueInDays: 3,
    createdDaysAgo: 2,
  },
  {
    client: "Verde Organics",
    title: "Kick-off call with founders",
    category: "follow_up",
    priority: "high",
    status: "todo",
    dueInDays: 1,
    createdDaysAgo: 4,
  },
  {
    client: "Hearth & Oak",
    title: "Schedule onboarding kick-off",
    category: "follow_up",
    priority: "high",
    status: "todo",
    dueInDays: 2,
    createdDaysAgo: 1,
  },
  {
    client: "Nimbus Audio",
    title: "Re-engage after pause — check timeline",
    category: "follow_up",
    priority: "low",
    status: "todo",
    dueInDays: 6,
    createdDaysAgo: 3,
  },
  // Open, upcoming tasks
  {
    client: "Urban Thread",
    title: "Import seasonal collection",
    category: "task",
    priority: "high",
    status: "in_progress",
    dueInDays: 4,
    createdDaysAgo: 6,
  },
  {
    client: "Aster Jewellery",
    title: "Set up engraving add-on",
    category: "task",
    priority: "medium",
    status: "todo",
    dueInDays: 7,
    createdDaysAgo: 3,
  },
  {
    client: "Bloom Botanics",
    title: "Prepare handover training deck",
    category: "task",
    priority: "medium",
    status: "todo",
    dueInDays: 5,
    createdDaysAgo: 2,
  },
  {
    client: "Volt Electronics",
    title: "Run checkout regression test",
    category: "task",
    priority: "high",
    status: "todo",
    dueInDays: 3,
    createdDaysAgo: 4,
  },
  {
    client: "Coastline Coffee",
    title: "Collect shipping zone details",
    category: "task",
    priority: "low",
    status: "todo",
    dueInDays: 10,
    createdDaysAgo: 5,
  },
  // Completed history
  {
    client: "Northwind Apparel",
    title: "Run go-live checklist",
    category: "task",
    priority: "high",
    status: "completed",
    dueInDays: -142,
    createdDaysAgo: 150,
    completedDaysAgo: 141,
  },
  {
    client: "Lumen Skincare",
    title: "Handover training session",
    category: "task",
    priority: "medium",
    status: "completed",
    dueInDays: -120,
    createdDaysAgo: 128,
    completedDaysAgo: 119,
  },
  {
    client: "Trailhead Gear Co.",
    title: "Migrate customer accounts",
    category: "task",
    priority: "high",
    status: "completed",
    dueInDays: -95,
    createdDaysAgo: 110,
    completedDaysAgo: 96,
  },
  {
    client: "Saffron & Sage",
    title: "Post-launch check-in",
    category: "follow_up",
    priority: "low",
    status: "completed",
    dueInDays: -60,
    createdDaysAgo: 70,
    completedDaysAgo: 61,
  },
  {
    client: "Pebble Home",
    title: "Verify tax settings",
    category: "task",
    priority: "medium",
    status: "completed",
    dueInDays: -40,
    createdDaysAgo: 50,
    completedDaysAgo: 42,
  },
  {
    client: "Kinetic Pet Supply",
    title: "Final sign-off call",
    category: "follow_up",
    priority: "medium",
    status: "completed",
    dueInDays: -12,
    createdDaysAgo: 18,
    completedDaysAgo: 12,
  },
  {
    client: "Bloom Botanics",
    title: "Connect Shopify store",
    category: "task",
    priority: "high",
    status: "completed",
    dueInDays: -20,
    createdDaysAgo: 40,
    completedDaysAgo: 22,
  },
  {
    client: "Volt Electronics",
    title: "Create staff accounts",
    category: "task",
    priority: "low",
    status: "completed",
    dueInDays: -25,
    createdDaysAgo: 35,
    completedDaysAgo: 27,
  },
  {
    client: "Urban Thread",
    title: "Collect business registration documents",
    category: "follow_up",
    priority: "medium",
    status: "completed",
    dueInDays: -20,
    createdDaysAgo: 30,
    completedDaysAgo: 21,
  },
  {
    client: "Golden Crumb Bakery",
    title: "Requirements workshop",
    category: "task",
    priority: "medium",
    status: "completed",
    dueInDays: -15,
    createdDaysAgo: 25,
    completedDaysAgo: 17,
  },
  {
    client: "Ironclad Fitness",
    title: "Intro call",
    category: "follow_up",
    priority: "medium",
    status: "completed",
    dueInDays: -13,
    createdDaysAgo: 16,
    completedDaysAgo: 14,
  },
];

interface BlockerSpec {
  client: string;
  title: string;
  description: string;
  severity: "low" | "medium" | "high" | "critical";
  status: "open" | "in_progress" | "resolved";
  reportedDaysAgo: number;
  resolvedDaysAgo?: number;
  resolution?: string;
}

const BLOCKERS: BlockerSpec[] = [
  {
    client: "Marigold Living",
    title: "Payment provider migration in progress",
    description: "Client is switching payment providers; checkout setup cannot continue until the new merchant account is live.",
    severity: "critical",
    status: "open",
    reportedDaysAgo: 3,
  },
  {
    client: "Volt Electronics",
    title: "Inventory sync failing for bundles",
    description: "Bundle SKUs return 422 from the inventory endpoint.",
    severity: "high",
    status: "in_progress",
    reportedDaysAgo: 6,
  },
  {
    client: "Ironclad Fitness",
    title: "Catalogue CSV not received",
    description: "We cannot start product setup without the full catalogue export.",
    severity: "high",
    status: "open",
    reportedDaysAgo: 5,
  },
  {
    client: "Nimbus Audio",
    title: "Legal review of data processing terms",
    description: "Client legal team is reviewing the DPA; onboarding paused.",
    severity: "medium",
    status: "open",
    reportedDaysAgo: 4,
  },
  {
    client: "Golden Crumb Bakery",
    title: "Delivery slot API rate limits",
    description: "Courier API throttles slot lookups during peak hours.",
    severity: "medium",
    status: "in_progress",
    reportedDaysAgo: 8,
  },
  {
    client: "Fable Kids",
    title: "Brand assets pending approval",
    description: "Logo and colour palette awaiting sign-off from client marketing.",
    severity: "low",
    status: "open",
    reportedDaysAgo: 2,
  },
  {
    client: "Bloom Botanics",
    title: "SSL certificate on staging domain",
    description: "Staging domain certificate expired, blocking UAT links.",
    severity: "high",
    status: "resolved",
    reportedDaysAgo: 14,
    resolvedDaysAgo: 12,
    resolution: "Client renewed the certificate; verified staging links work.",
  },
  {
    client: "Trailhead Gear Co.",
    title: "Customer import duplicates",
    description: "Duplicate customer records after first import.",
    severity: "medium",
    status: "resolved",
    reportedDaysAgo: 105,
    resolvedDaysAgo: 100,
    resolution: "De-duplicated by email and re-ran the import.",
  },
  {
    client: "Pebble Home",
    title: "VAT configuration mismatch",
    description: "Tax totals did not match the client's accounting system.",
    severity: "high",
    status: "resolved",
    reportedDaysAgo: 48,
    resolvedDaysAgo: 44,
    resolution: "Switched to tax-inclusive pricing for UK storefront.",
  },
  {
    client: "Urban Thread",
    title: "Missing product images",
    description: "About 300 products imported without images.",
    severity: "medium",
    status: "resolved",
    reportedDaysAgo: 15,
    resolvedDaysAgo: 9,
    resolution: "Client shared an image bucket; re-imported media.",
  },
  {
    client: "Kinetic Pet Supply",
    title: "Webhook signature errors",
    description: "Order webhooks failed signature validation.",
    severity: "critical",
    status: "resolved",
    reportedDaysAgo: 25,
    resolvedDaysAgo: 23,
    resolution: "Rotated the signing secret and updated their endpoint.",
  },
];

const NOTES: { client: string; manager: ManagerKey; content: string; daysAgo: number }[] = [
  {
    client: "Bloom Botanics",
    manager: "alex",
    content: "Client prefers WhatsApp for quick questions; formal approvals by email only.",
    daysAgo: 20,
  },
  {
    client: "Volt Electronics",
    manager: "riya",
    content: "Their dev team is in PST — schedule technical calls after 9pm IST.",
    daysAgo: 15,
  },
  {
    client: "Marigold Living",
    manager: "daniel",
    content: "Expected restart in ~2 weeks once the new merchant account is approved.",
    daysAgo: 3,
  },
  {
    client: "Ironclad Fitness",
    manager: "alex",
    content: "Decision maker is the COO (Jordan). Ops manager handles data exports.",
    daysAgo: 10,
  },
  {
    client: "Kinetic Pet Supply",
    manager: "daniel",
    content: "Great reference customer — asked if they would do a case study.",
    daysAgo: 11,
  },
];

async function main() {
  console.log(`Seeding ${isLocal ? "local" : "REMOTE"} Supabase at ${new URL(url!).host}…`);

  const managers = await ensureTeam();
  console.log(`✔ team ready (${TEAM.length} managers)`);

  await must("wipe clients", db.from("clients").delete().not("id", "is", null));
  console.log("✔ cleared existing onboarding data");

  const seeded: SeededClient[] = [];
  for (const spec of CLIENTS) seeded.push(await seedClient(spec, managers));
  const byBrand = new Map(seeded.map((c) => [c.spec.brand, c]));
  console.log(`✔ ${seeded.length} clients with checklists and workflow history`);

  const taskRows = await must<{ id: string; client_id: string; title: string; category: string; status: string }[]>(
    "tasks",
    db
      .from("tasks")
      .insert(
        TASKS.map((t) => {
          const c = byBrand.get(t.client)!;
          return {
            client_id: c.id,
            title: t.title,
            description: t.description ?? null,
            category: t.category,
            priority: t.priority,
            status: t.status,
            assigned_manager_id: managers[c.spec.manager],
            due_date: day(t.dueInDays),
          };
        }),
      )
      .select("id, client_id, title, category, status"),
  );
  for (const [i, t] of TASKS.entries()) {
    await must(
      "backdate task",
      db
        .from("tasks")
        .update({
          created_at: ts(t.createdDaysAgo, 9),
          ...(t.completedDaysAgo !== undefined ? { completed_at: ts(t.completedDaysAgo, 15) } : {}),
        })
        .eq("id", taskRows[i].id),
    );
  }
  console.log(`✔ ${TASKS.length} tasks and follow-ups`);

  const blockerRows = await must<{ id: string }[]>(
    "blockers",
    db
      .from("blockers")
      .insert(
        BLOCKERS.map((b) => {
          const c = byBrand.get(b.client)!;
          return {
            client_id: c.id,
            title: b.title,
            description: b.description,
            severity: b.severity,
            status: b.status,
            resolution_notes: b.resolution ?? null,
            assigned_manager_id: managers[c.spec.manager],
          };
        }),
      )
      .select("id"),
  );
  for (const [i, b] of BLOCKERS.entries()) {
    await must(
      "backdate blocker",
      db
        .from("blockers")
        .update({
          reported_at: ts(b.reportedDaysAgo, 11),
          created_at: ts(b.reportedDaysAgo, 11),
          ...(b.resolvedDaysAgo !== undefined ? { resolved_at: ts(b.resolvedDaysAgo, 17) } : {}),
        })
        .eq("id", blockerRows[i].id),
    );
  }
  console.log(`✔ ${BLOCKERS.length} blockers`);

  await must(
    "notes",
    db.from("internal_notes").insert(
      NOTES.map((n) => ({
        client_id: byBrand.get(n.client)!.id,
        author_id: managers[n.manager],
        content: n.content,
        created_at: ts(n.daysAgo, 12),
        updated_at: ts(n.daysAgo, 12),
      })),
    ),
  );
  console.log(`✔ ${NOTES.length} internal notes`);

  // Rebuild a realistic, backdated activity history. The triggers logged every
  // seed write "now" with no actor; replace those entries with a timeline that
  // reflects when each event would really have happened.
  const ids = seeded.map((c) => c.id);
  await must("clear seed logs", db.from("activity_logs").delete().in("client_id", ids));

  const label: Record<Status, string> = {
    new: "New",
    requirements_pending: "Requirements Pending",
    setup_in_progress: "Setup In Progress",
    testing: "Testing",
    completed: "Completed",
    on_hold: "On Hold",
  };
  const stageNames = await must<{ stage_order: number; stage_name: string }[]>(
    "templates",
    db.from("onboarding_stage_templates").select("stage_order, stage_name").order("stage_order"),
  );

  const logs: Record<string, unknown>[] = [];
  for (const c of seeded) {
    const actor = managers[c.spec.manager];
    logs.push({
      client_id: c.id,
      actor_id: actor,
      action_type: "client_created",
      description: `Client ${c.spec.brand} was added`,
      created_at: ts(c.spec.startedDaysAgo, 9),
    });
    c.stageCompletedDaysAgo.forEach((d, i) =>
      logs.push({
        client_id: c.id,
        actor_id: actor,
        action_type: "stage_completed",
        description: `Stage "${stageNames[i].stage_name}" marked as completed`,
        metadata: { stage_order: i + 1 },
        created_at: ts(d, 14),
      }),
    );
    c.transitions.forEach((t) =>
      logs.push({
        client_id: c.id,
        actor_id: actor,
        action_type: "status_changed",
        description: `Status changed from ${label[t.from]} to ${label[t.to]}`,
        metadata: { from: t.from, to: t.to },
        created_at: ts(t.daysAgo, 16),
      }),
    );
  }
  for (const [i, t] of TASKS.entries()) {
    const c = byBrand.get(t.client)!;
    const kind = t.category === "follow_up" ? "Follow-up" : "Task";
    logs.push({
      client_id: c.id,
      actor_id: managers[c.spec.manager],
      action_type: "task_created",
      description: `${kind} "${t.title}" was created`,
      metadata: { task_id: taskRows[i].id },
      created_at: ts(t.createdDaysAgo, 9),
    });
    if (t.completedDaysAgo !== undefined)
      logs.push({
        client_id: c.id,
        actor_id: managers[c.spec.manager],
        action_type: "task_completed",
        description: `${kind} "${t.title}" was completed`,
        metadata: { task_id: taskRows[i].id },
        created_at: ts(t.completedDaysAgo, 15),
      });
  }
  for (const [i, b] of BLOCKERS.entries()) {
    const c = byBrand.get(b.client)!;
    logs.push({
      client_id: c.id,
      actor_id: managers[c.spec.manager],
      action_type: "blocker_reported",
      description: `Blocker reported: ${b.title} (${b.severity})`,
      metadata: { blocker_id: blockerRows[i].id, severity: b.severity },
      created_at: ts(b.reportedDaysAgo, 11),
    });
    if (b.resolvedDaysAgo !== undefined)
      logs.push({
        client_id: c.id,
        actor_id: managers[c.spec.manager],
        action_type: "blocker_resolved",
        description: `Blocker resolved: ${b.title}`,
        metadata: { blocker_id: blockerRows[i].id },
        created_at: ts(b.resolvedDaysAgo, 17),
      });
  }
  for (const n of NOTES) {
    logs.push({
      client_id: byBrand.get(n.client)!.id,
      actor_id: managers[n.manager],
      action_type: "note_added",
      description: "Internal note added",
      created_at: ts(n.daysAgo, 12),
    });
  }
  // Bulk inserts send the union of keys, so fill metadata on every row.
  await must("activity", db.from("activity_logs").insert(logs.map((l) => ({ metadata: {}, ...l }))));
  console.log(`✔ ${logs.length} activity log entries`);

  console.log(`\nDone. Sign in as ${demoEmail} with DEMO_USER_PASSWORD from your env file.\n`);
}

main().catch((err) => fail(err instanceof Error ? err.message : String(err)));
