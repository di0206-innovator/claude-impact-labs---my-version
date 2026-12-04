import type { AuditFlag, LatLng, NextRupeeItem, Road } from "./types";
import type { Accident, Complaint, Dataset, Facility, FloodHotspot, Traffic } from "./load";

const ROAD_CAUSE = /pothole|waterlogged|uneven|open chamber/i;
const WEIGHTS = { open: 25, reopened: 20, accidents: 15, flood: 15, traffic: 10, facilities: 15 };
type Candidate = { text: string; weight: number };
type MethodSuggestion = { method: string; reopenRate: number; estCostInr: number };
type PreparedNextRupee = {
  trafficByRoad: Map<string, Traffic>;
  accidentsByRoad: Map<string, Accident[]>;
  facilitiesByRoad: Map<string, Facility[]>;
  reopenedByRoad: Map<string, number>;
  openUnlinked: Complaint[];
  maxPeak: number;
  dominantWorkTypeByRoad: Map<string, string>;
  suggestionByWorkType: Map<string, MethodSuggestion>;
  wardLocalities: Map<string, Set<string>>;
};

const preparedCache = new WeakMap<Dataset, PreparedNextRupee>();

/** Distance in metres from a point to a line segment, using a local flat-Earth frame. */
function distToSegment(lat: number, lng: number, a: LatLng, b: LatLng): number {
  const refLat = (a.lat + b.lat) / 2;
  const refLng = (a.lng + b.lng) / 2;
  const mx = 111_320 * Math.cos((refLat * Math.PI) / 180);
  const my = 110_540;
  const ax = (a.lng - refLng) * mx;
  const ay = (a.lat - refLat) * my;
  const bx = (b.lng - refLng) * mx;
  const by = (b.lat - refLat) * my;
  const px = (lng - refLng) * mx;
  const py = (lat - refLat) * my;
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const norm = (value: number, max: number) => value / Math.max(1, max);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function pushBucket<T>(map: Map<string, T[]>, key: string, item: T) {
  const list = map.get(key) ?? [];
  list.push(item);
  map.set(key, list);
}

function prepareDataset(ds: Dataset): PreparedNextRupee {
  const cached = preparedCache.get(ds);
  if (cached) return cached;

  const trafficByRoad = new Map<string, Traffic>(ds.traffic.map((t) => [t.roadId, t]));
  const accidentsByRoad = new Map<string, Accident[]>();
  for (const a of ds.accidents) pushBucket(accidentsByRoad, a.roadId, a);
  const facilitiesByRoad = new Map<string, Facility[]>();
  for (const f of ds.facilities) pushBucket(facilitiesByRoad, f.ambulanceEntryRoad, f);

  const linkedIds = new Set<string>();
  const reopenedByRoad = new Map<string, number>();
  const workTypeCountsByRoad = new Map<string, Map<string, number>>();
  const ordersByWorkType = new Map<string, typeof ds.workOrders>();
  const areasByMethod = new Map<string, number[]>();

  for (const o of ds.workOrders) {
    for (const cid of o.complaintIds) linkedIds.add(cid);
    if (o.reopened) reopenedByRoad.set(o.roadId, (reopenedByRoad.get(o.roadId) ?? 0) + 1);
    const counts = workTypeCountsByRoad.get(o.roadId) ?? new Map<string, number>();
    counts.set(o.workType, (counts.get(o.workType) ?? 0) + 1);
    workTypeCountsByRoad.set(o.roadId, counts);
    pushBucket(ordersByWorkType, o.workType, o);
    pushBucket(areasByMethod, o.method, o.areaSqm);
  }

  const dominantWorkTypeByRoad = new Map<string, string>();
  for (const [roadId, counts] of workTypeCountsByRoad.entries()) {
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
    if (top) dominantWorkTypeByRoad.set(roadId, top);
  }

  const rateByMethod = new Map(ds.rateCard.map((r) => [r.method, r]));
  const suggestionByWorkType = new Map<string, MethodSuggestion>();
  const computeSuggestion = (workType: string): MethodSuggestion => {
    const byMethod = new Map<string, typeof ds.workOrders>();
    for (const order of ordersByWorkType.get(workType) ?? []) pushBucket(byMethod, order.method, order);
    const eligible = [...byMethod.entries()].map(([method, list]) => ({
      method,
      reopenRate: list.filter((o) => o.reopened).length / list.length,
      orders: list.length,
    }));
    const established = eligible.filter((m) => m.orders >= 10);
    const chosen = (established.length ? established : eligible).sort(
      (a, b) => a.reopenRate - b.reopenRate || b.orders - a.orders,
    )[0];
    const method = chosen?.method ?? "Cold mix patch";
    const entry = rateByMethod.get(method);
    const estCostInr = entry
      ? Math.round(entry.unit === "per sqm" ? entry.rateInr * median(areasByMethod.get(method) ?? []) : entry.rateInr)
      : 0;
    return { method, reopenRate: chosen?.reopenRate ?? 0, estCostInr };
  };
  for (const workType of ordersByWorkType.keys()) suggestionByWorkType.set(workType, computeSuggestion(workType));
  if (!suggestionByWorkType.has("Pothole")) suggestionByWorkType.set("Pothole", computeSuggestion("Pothole"));

  const openUnlinked = ds.complaints.filter(
    (c) => !linkedIds.has(c.id) && (c.status === "Open" || c.status === "In Progress"),
  );
  const wardLocalities = new Map<string, Set<string>>(
    ds.wards.map((w) => [w.code, new Set(w.localities.map((l) => l.toLowerCase()))]),
  );
  const prepared: PreparedNextRupee = {
    trafficByRoad,
    accidentsByRoad,
    facilitiesByRoad,
    reopenedByRoad,
    openUnlinked,
    maxPeak: Math.max(1, ...ds.traffic.map((t) => t.peakHourVehicles)),
    dominantWorkTypeByRoad,
    suggestionByWorkType,
    wardLocalities,
  };
  preparedCache.set(ds, prepared);
  return prepared;
}

/** Rank the roads of one ward by how urgently the next rupee should reach them. */
export function nextRupee(
  ds: Dataset,
  flags: AuditFlag[],
  wardCode: string,
  limit = 10,
): NextRupeeItem[] {
  const roads = ds.roads.filter((r) => r.ward === wardCode);
  if (!roads.length) return [];

  const flagsByRoad = new Map<string, number>();
  for (const f of flags) {
    if (f.ward === wardCode) flagsByRoad.set(f.roadId, (flagsByRoad.get(f.roadId) ?? 0) + 1);
  }

  const prep = prepareDataset(ds);
  const { trafficByRoad, accidentsByRoad, facilitiesByRoad, reopenedByRoad, maxPeak } = prep;
  const wardLocalitySet = prep.wardLocalities.get(wardCode);
  const roadMatchers = roads
    .filter((r) => r.name.length >= 4)
    .map((r) => ({ road: r, nameLower: r.name.toLowerCase() }))
    .sort((a, b) => b.nameLower.length - a.nameLower.length || a.road.id.localeCompare(b.road.id));

  const openByRoad = new Map<string, Complaint[]>();
  for (const c of prep.openUnlinked) {
    let matchedRoad: Road | null = null;
    if (c.lat != null && c.lng != null) {
      let bestDist = Infinity;
      for (const r of roads) {
        const distance = distToSegment(c.lat, c.lng, r.start, r.end);
        if (distance <= 300 && distance < bestDist) {
          bestDist = distance;
          matchedRoad = r;
        }
      }
    } else if (c.ward === wardCode || (!c.ward && wardLocalitySet?.has(c.locality.toLowerCase()))) {
      const hay = `${c.locality} ${c.description}`.toLowerCase();
      matchedRoad = roadMatchers.find((m) => hay.includes(m.nameLower))?.road ?? null;
    }
    if (matchedRoad) pushBucket(openByRoad, matchedRoad.id, c);
  }
  const roadsWithFlood = roads.map((r) => ({
    r,
    flood: ds.floodHotspots
      .filter((h) => distToSegment(h.lat, h.lng, r.start, r.end) <= 400)
      .sort((a, b) =>
        distToSegment(a.lat, a.lng, r.start, r.end) - distToSegment(b.lat, b.lng, r.start, r.end),
      ),
  }));

  const maxOpen = Math.max(...roads.map((r) => openByRoad.get(r.id)?.length ?? 0));
  const maxReopened = Math.max(...roads.map((r) => reopenedByRoad.get(r.id) ?? 0));
  const maxAccidents = Math.max(...roads.map((r) => accidentWeight(accidentsByRoad.get(r.id) ?? [])));
  const maxFlood = Math.max(...roadsWithFlood.map((x) => floodWeight(x.flood)));
  const maxFacilities = Math.max(...roads.map((r) => facilityWeight(facilitiesByRoad.get(r.id) ?? [])));

  const items: NextRupeeItem[] = roadsWithFlood.map(({ r, flood }) => {
    const open = openByRoad.get(r.id) ?? [];
    const reopened = reopenedByRoad.get(r.id) ?? 0;
    const accidents = accidentsByRoad.get(r.id) ?? [];
    const facilities = facilitiesByRoad.get(r.id) ?? [];
    const traffic = trafficByRoad.get(r.id);
    const accW = accidentWeight(accidents);
    const floodW = floodWeight(flood);
    const facilityW = facilityWeight(facilities);
    const trafficW = traffic
      ? 0.5 * (traffic.peakHourVehicles / maxPeak) +
        0.3 * (traffic.congestionIndex / 10) +
        0.2 * (traffic.busRoutesCount > 0 ? 1 : 0)
      : 0;

    const contributions = {
      open: WEIGHTS.open * norm(open.length, maxOpen),
      reopened: WEIGHTS.reopened * norm(reopened, maxReopened),
      accidents: WEIGHTS.accidents * norm(accW, maxAccidents),
      flood: WEIGHTS.flood * norm(floodW, maxFlood),
      traffic: WEIGHTS.traffic * trafficW,
      facilities: WEIGHTS.facilities * norm(facilityW, maxFacilities),
    };
    const score = Math.max(0, Math.min(100, Math.round(Object.values(contributions).reduce((a, b) => a + b, 0))));

    const candidates: Candidate[] = [];
    if (open.length) {
      candidates.push({ text: `${plural(open.length, "open complaint")} with no work order`, weight: contributions.open });
    }
    if (reopened) {
      candidates.push({
        text: `${reopened} ${reopened === 1 ? "fix" : "fixes"} re-opened within 30 days`,
        weight: contributions.reopened,
      });
    }
    if (accidents.length) {
      candidates.push({ text: `${plural(accidents.length, "accident")} reported on this road`, weight: contributions.accidents });
    }
    if (flood.length) {
      const top = flood[0];
      const tide = top.tideSensitive ? ", worsened by high tides" : "";
      candidates.push({
        text: `Floods at ${top.name} above ${top.floodThresholdMm} mm of rain${tide}`,
        weight: contributions.flood,
      });
    }
    const ambulance = facilities.find((f) => f.emergencyServices) ?? facilities[0];
    if (ambulance) {
      candidates.push({ text: `${ambulance.name} uses this road for ambulances`, weight: contributions.facilities });
    }
    if (traffic && trafficW > 0) {
      candidates.push({
        text: `Heavy traffic: ${traffic.congestionIndex}/10 congestion, ${traffic.busRoutesCount} bus routes`,
        weight: contributions.traffic,
      });
    }
    const roadFlags = flagsByRoad.get(r.id) ?? 0;
    if (roadFlags > 0) {
      candidates.push({
        text: `${plural(roadFlags, "prior audit flag")} on this road`,
        weight: Math.min(12, roadFlags * 4),
      });
    }

    const dominantType = prep.dominantWorkTypeByRoad.get(r.id) ?? "Pothole";
    const suggestion = prep.suggestionByWorkType.get(dominantType) ?? {
      method: "Cold mix patch",
      reopenRate: 0,
      estCostInr: 0,
    };
    return {
      rank: 0,
      roadId: r.id,
      roadName: r.name,
      ward: wardCode,
      score,
      reasons: candidates.sort((a, b) => b.weight - a.weight).slice(0, 4).map((c) => c.text),
      suggestedMethod: suggestion.method,
      methodReopenRate: suggestion.reopenRate,
      estCostInr: suggestion.estCostInr,
      openComplaints: open.length,
      accidents: accidents.length,
      floodHotspot: flood[0]?.name ?? null,
      facilities: facilities.map((f) => f.name),
      underDlp: r.underDlp,
    };
  });

  const safeLimit = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : 0;
  return items
    .sort((a, b) => b.score - a.score || a.roadId.localeCompare(b.roadId))
    .slice(0, safeLimit)
    .map((item, i) => ({ ...item, rank: i + 1 }));
}

function accidentWeight(accidents: Accident[]): number {
  return accidents.reduce((sum, a) => sum + (ROAD_CAUSE.test(a.probableCause) ? 2 : 1), 0);
}

function floodWeight(hotspots: FloodHotspot[]): number {
  return hotspots.reduce((sum, h) => sum + (h.tideSensitive ? 2 : 1), 0);
}

function facilityWeight(facilities: Facility[]): number {
  return facilities.reduce(
    (sum, f) => sum + (f.type === "Hospital" && f.emergencyServices ? 2 : 1),
    0,
  );
}
